"""
Neural Cellular Automata — modello (ispirato a "Growing Neural Cellular Automata", Distill 2020).

IDEA CHIAVE
-----------
Ogni pixel è una "cellula" con uno stato di CHANNELS numeri:
    canali 0..2  -> RGB (premoltiplicato per alpha)
    canale 3     -> alpha: >0.1 significa "cellula viva/matura"
    canali 4..15 -> canali nascosti: la "chimica" interna che le cellule usano per comunicare

Ad ogni step OGNI cellula applica la STESSA piccola regola (rete neurale condivisa),
guardando solo il proprio vicinato 3x3. Nessuna cellula vede l'immagine globale:
la forma del geco deve *emergere* da interazioni puramente locali.

Una CNN è esattamente questo: un filtro convolutivo applica gli stessi pesi in ogni
posizione. Qui la usiamo non per classificare, ma come "legge fisica" locale
che viene iterata nel tempo.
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

        # --- 1) PERCEZIONE (fissa, non allenata) ---------------------------------
        # Ogni cellula "sente" il proprio stato (identità) e il gradiente spaziale
        # dello stato dei vicini (Sobel x e y): è come una cellula biologica che
        # percepisce i gradienti di concentrazione chimica attorno a sé.
        identity = torch.tensor([[0, 0, 0], [0, 1, 0], [0, 0, 0]], dtype=torch.float32)
        sobel_x = torch.tensor([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=torch.float32) / 8.0
        sobel_y = sobel_x.T
        kernels = torch.stack([identity, sobel_x, sobel_y])          # (3, 3, 3)
        # Convoluzione depthwise: ogni canale viene filtrato separatamente con i 3 kernel
        kernels = kernels.repeat(channels, 1, 1).unsqueeze(1)          # (3*C, 1, 3, 3)
        self.register_buffer("perception_kernels", kernels)

        # --- 2) REGOLA DI AGGIORNAMENTO (allenata) ------------------------------
        # Due conv 1x1 = un piccolo MLP applicato indipendentemente a ogni pixel.
        self.fc1 = nn.Conv2d(channels * 3, hidden, kernel_size=1)
        self.fc2 = nn.Conv2d(hidden, channels, kernel_size=1, bias=False)
        # Inizializzazione a zero dell'ultimo layer: all'inizio la regola è "non fare
        # nulla", quindi il sistema parte stabile e impara gradualmente a crescere.
        nn.init.zeros_(self.fc2.weight)

    def perceive(self, x):
        x = F.pad(x, (1, 1, 1, 1), mode="constant", value=0.0)
        return F.conv2d(x, self.perception_kernels, groups=self.channels)

    @staticmethod
    def alive_mask(x):
        # Una cellula è "viva" se lei o un suo vicino ha alpha > 0.1.
        # Le cellule morte vengono azzerate: così lo sfondo resta vuoto e la
        # crescita avviene solo ai bordi del tessuto esistente.
        return F.max_pool2d(x[:, 3:4], kernel_size=3, stride=1, padding=1) > 0.1

    def forward(self, x, fire_rate=None):
        fire_rate = self.fire_rate if fire_rate is None else fire_rate
        pre_life = self.alive_mask(x)

        y = self.perceive(x)
        dx = self.fc2(F.relu(self.fc1(y)))       # aggiornamento residuo: x_{t+1} = x_t + dx

        # --- 3) AGGIORNAMENTO STOCASTICO --------------------------------------
        # Ogni cellula si aggiorna solo con probabilità fire_rate. Non c'è un clock
        # globale: le cellule devono funzionare in modo asincrono, come nei tessuti reali.
        # Rende anche il sistema molto più robusto.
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
    """Stato iniziale: griglia vuota con UN solo pixel 'vivo' al centro.
    Tutti i canali tranne RGB vengono messi a 1 nel seme (come nel paper)."""
    x = torch.zeros(n, channels, size, size, device=device)
    x[:, 3:, size // 2, size // 2] = 1.0
    return x


def to_rgba(x):
    return x[:, :4].clamp(0, 1)


def to_rgb(x):
    """Composita su sfondo bianco (RGB è premoltiplicato per alpha)."""
    rgba = to_rgba(x)
    rgb, a = rgba[:, :3], rgba[:, 3:4]
    return (1.0 - a + rgb).clamp(0, 1)
