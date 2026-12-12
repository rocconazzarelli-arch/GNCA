"""
Neural Cellular Automata — model (inspired by "Growing Neural Cellular Automata", Distill 2020).

KEY IDEA
-----------
Each pixel is a "cell" whose state is CHANNELS numbers:
    channels 0..2  -> RGB (premultiplied by alpha)
    channel 3      -> alpha: >0.1 means "living/mature cell"
    channels 4..15 -> hidden channels: the internal "chemistry" the cells use to communicate

At each step EVERY cell applies the SAME small rule (a shared neural network),
looking only at its own 3x3 neighbourhood. No cell sees the whole image:
the shape of the gecko has to *emerge* from purely local interactions.

A CNN is exactly this: a convolutional filter applies the same weights at every
position. Here it is not used to classify, but as a local "law of physics"
that is iterated over time.
"""
import torch
import torch.nn as nn
import torch.nn.functional as F

CHANNELS = 16


def get_device():
    if torch.backends.mps.is_available():
        return torch.device("mps")
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


class NCA(nn.Module):
    def __init__(self, channels=CHANNELS, hidden=128, fire_rate=0.5):
        super().__init__()
        self.channels = channels
        self.fire_rate = fire_rate

        # --- 1) PERCEPTION (fixed, not trained) -----------------------------------
        # Each cell "senses" its own state (identity) and the spatial gradient of
        # its neighbours' state (Sobel x and y): like a biological cell that
        # senses the chemical concentration gradients around it.
        identity = torch.tensor([[0, 0, 0], [0, 1, 0], [0, 0, 0]], dtype=torch.float32)
        sobel_x = torch.tensor([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=torch.float32) / 8.0
        sobel_y = sobel_x.T
        kernels = torch.stack([identity, sobel_x, sobel_y])          # (3, 3, 3)
        # Depthwise convolution: each channel is filtered separately with the 3 kernels
        kernels = kernels.repeat(channels, 1, 1).unsqueeze(1)          # (3*C, 1, 3, 3)
        self.register_buffer("perception_kernels", kernels)

        # --- 2) UPDATE RULE (trained) -------------------------------------------
        # Two 1x1 convs = a small MLP applied independently to each pixel.
        self.fc1 = nn.Conv2d(channels * 3, hidden, kernel_size=1)
        self.fc2 = nn.Conv2d(hidden, channels, kernel_size=1, bias=False)
        # The last layer starts at zero: at first the rule is "do nothing",
        # so the system starts out stable and gradually learns to grow.
        nn.init.zeros_(self.fc2.weight)

    def perceive(self, x):
        x = F.pad(x, (1, 1, 1, 1), mode="constant", value=0.0)
        return F.conv2d(x, self.perception_kernels, groups=self.channels)

    @staticmethod
    def alive_mask(x):
        # A cell is "alive" if it or one of its neighbours has alpha > 0.1.
        # Dead cells are set to zero: this keeps the background empty, and
        # growth happens only at the edges of the existing tissue.
        return F.max_pool2d(x[:, 3:4], kernel_size=3, stride=1, padding=1) > 0.1

    def forward(self, x, fire_rate=None):
        fire_rate = self.fire_rate if fire_rate is None else fire_rate
        pre_life = self.alive_mask(x)

        y = self.perceive(x)
        dx = self.fc2(F.relu(self.fc1(y)))       # residual update: x_{t+1} = x_t + dx

        # --- 3) STOCHASTIC UPDATE ---------------------------------------------
        # Each cell updates only with probability fire_rate. There is no global
        # clock: cells have to work asynchronously, as in real tissue.
        # It also makes the system much more robust.
        mask = (torch.rand(x.shape[0], 1, x.shape[2], x.shape[3], device=x.device) <= fire_rate)
        x = x + dx * mask.float()

        post_life = self.alive_mask(x)
        life = (pre_life & post_life).float()
        return x * life

    def rollout(self, x, steps):
        for _ in range(steps):
            x = self.forward(x)
        return x


def make_seed(size, channels=CHANNELS, n=1, device="cpu"):
    """Starting state: an empty grid with ONE 'living' pixel in the centre.
    In the seed all the channels except RGB are set to 1 (as in the paper)."""
    x = torch.zeros(n, channels, size, size, device=device)
    x[:, 3:, size // 2, size // 2] = 1.0
    return x


def to_rgba(x):
    return x[:, :4].clamp(0, 1)


def to_rgb(x):
    """Composites over a white background (RGB is premultiplied by alpha)."""
    rgba = to_rgba(x)
    rgb, a = rgba[:, :3], rgba[:, 3:4]
    return (1.0 - a + rgb).clamp(0, 1)
