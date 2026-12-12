"""
Visualizzazione di un NCA allenato.

  python visualize.py runs/growing            -> growth.gif (crescita dal seme, poi lungo periodo)
                                                 damage.gif (taglio a metà e ricrescita)
                                                 loss.png
Le GIF mostrano anche cosa succede DOPO l'orizzonte di training (oltre ~96 step):
qui si vede la differenza fra "growing" (spesso esplode o svanisce) e
"persistent/regenerating" (la forma è un attrattore stabile).
"""
import sys
from pathlib import Path

import imageio.v2 as imageio
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import torch
from PIL import Image, ImageDraw

from nca import NCA, get_device, make_seed, to_rgb

run = Path(sys.argv[1] if len(sys.argv) > 1 else "runs/growing")
SIZE, SCALE = 72, 5
dev = get_device()
torch.manual_seed(42)

model = NCA().to(dev)
model.load_state_dict(torch.load(run / "model.pt", map_location=dev))
model.eval()


def frame(x, label):
    rgb = (to_rgb(x)[0].permute(1, 2, 0).cpu().numpy() * 255).astype(np.uint8)
    im = Image.fromarray(rgb).resize((SIZE * SCALE, SIZE * SCALE), Image.NEAREST)
    ImageDraw.Draw(im).text((6, 4), label, fill=(80, 80, 80))
    return np.asarray(im)


@torch.no_grad()
def growth_gif(total=1000):
    x = make_seed(SIZE, device=dev)
    frames = [frame(x, "step 0")]
    for t in range(1, total + 1):
        x = model(x)
        # campionamento denso all'inizio, rado dopo: si vede bene la crescita
        if t <= 200 and t % 2 == 0 or t % 10 == 0:
            frames.append(frame(x, f"step {t}"))
    imageio.mimsave(run / "growth.gif", frames, duration=0.04, loop=0)
    return x


@torch.no_grad()
def damage_gif(x):
    yy, xx = torch.meshgrid(torch.arange(SIZE, device=dev), torch.arange(SIZE, device=dev), indexing="ij")
    cuts = [
        ("taglio a metà", (xx >= SIZE // 2)),
        ("buco al centro", ((xx - 36) ** 2 + (yy - 34) ** 2) < 11 ** 2),
        ("via la testa", (yy < 32) & (xx > 36)),
    ]
    frames = []
    for name, m in cuts:
        for t in range(25):
            x = model(x); frames.append(frame(x, "stabile"))
        x[:, :, m] = 0
        for _ in range(6):
            frames.append(frame(x, name))
        for t in range(1, 251):
            x = model(x)
            if t <= 120 or t % 3 == 0:
                frames.append(frame(x, f"{name}: step {t}"))
    imageio.mimsave(run / "damage.gif", frames, duration=0.04, loop=0)


def training_gif():
    """Timelapse del training: per ogni fotogramma, cosa produce il modello dal seme
    in quel momento dell'addestramento, affiancato al target."""
    f = run / "snapshots.npz"
    if not f.exists():
        return
    d = np.load(f)
    tgt = np.asarray(Image.open("target.png").convert("RGBA"), dtype=np.float32) / 255
    tgt = (tgt[..., :3] * tgt[..., 3:] + (1 - tgt[..., 3:])) * 255
    tgt = np.pad(tgt, ((16, 16), (16, 16), (0, 0)), constant_values=255).astype(np.uint8)
    frames = []
    for fr, it in zip(d["frames"], d["iters"]):
        a = Image.fromarray(fr).resize((SIZE * SCALE, SIZE * SCALE), Image.NEAREST)
        b = Image.fromarray(tgt).resize((SIZE * SCALE // 2, SIZE * SCALE // 2), Image.NEAREST)
        canvas = Image.new("RGB", (SIZE * SCALE + SIZE * SCALE // 2 + 20, SIZE * SCALE), "white")
        canvas.paste(a, (0, 0)); canvas.paste(b, (SIZE * SCALE + 20, 0))
        dr = ImageDraw.Draw(canvas)
        dr.text((6, 4), f"iterazione di training {it}  (risultato dopo 96 step dal seme)", fill=(60, 60, 60))
        dr.text((SIZE * SCALE + 24, SIZE * SCALE // 2 + 6), "target", fill=(60, 60, 60))
        frames.append(np.asarray(canvas))
    frames += [frames[-1]] * 25
    imageio.mimsave(run / "training.gif", frames, duration=0.08, loop=0)


def loss_plot():
    f = run / "losses.npy"
    if not f.exists():
        return
    l = np.load(f)
    plt.figure(figsize=(6, 3))
    plt.plot(np.log10(l), lw=0.4, alpha=0.5)
    k = min(50, len(l))
    plt.plot(np.arange(k - 1, len(l)), np.log10(np.convolve(l, np.ones(k) / k, "valid")), lw=1.5)
    plt.xlabel("iterazione"); plt.ylabel("log10 loss"); plt.title(run.name)
    plt.tight_layout(); plt.savefig(run / "loss.png", dpi=120)


x = growth_gif()
# per il test di danno riparto da uno stato cresciuto "giovane" (step 150)
with torch.no_grad():
    x = model.rollout(make_seed(SIZE, device=dev), 150)
damage_gif(x)
loss_plot()
training_gif()
print("salvati in", run)
