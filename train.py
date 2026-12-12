"""
Training di un Neural Cellular Automaton.

Tre esperimenti (come nel paper Distill):
  growing      -> si parte SEMPRE dal seme; si allena a far crescere il geco in 64-96 step.
  persistent   -> "sample pool": si riparte anche da stati già cresciuti, così il modello
                  impara a MANTENERE la forma (diventa un attrattore stabile).
  regenerating -> come persistent, ma alcuni campioni vengono danneggiati (buchi circolari):
                  il modello impara a RIGENERARE le parti mancanti.

Uso:
  python train.py --mode growing --iters 2000
"""
import argparse
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

from nca import NCA, CHANNELS, get_device, make_seed, to_rgb

p = argparse.ArgumentParser()
p.add_argument("--mode", choices=["growing", "persistent", "regenerating"], default="growing")
p.add_argument("--target", default="target.png")
p.add_argument("--iters", type=int, default=4000)
p.add_argument("--batch", type=int, default=8)
p.add_argument("--pool", type=int, default=1024)
p.add_argument("--pad", type=int, default=16)
p.add_argument("--lr", type=float, default=2e-3)
p.add_argument("--damage", type=int, default=3, help="n. campioni danneggiati per batch (regenerating)")
p.add_argument("--out", default=None)
p.add_argument("--snap_every", type=int, default=25, help="ogni quante iterazioni salvare un fotogramma")
p.add_argument("--seed", type=int, default=0)
args = p.parse_args()

torch.manual_seed(args.seed)
np.random.seed(args.seed)
dev = get_device()
out = Path(args.out or f"runs/{args.mode}")
out.mkdir(parents=True, exist_ok=True)

# ---------------- Target -----------------------------------------------------
img = np.asarray(Image.open(args.target).convert("RGBA"), dtype=np.float32) / 255.0
img[..., :3] *= img[..., 3:4]                       # RGB premoltiplicato
target = torch.tensor(img).permute(2, 0, 1)[None]   # (1, 4, 40, 40)
target = F.pad(target, [args.pad] * 4).to(dev)      # spazio vuoto attorno per crescere
SIZE = target.shape[-1]
print(f"device={dev}  griglia={SIZE}x{SIZE}  mode={args.mode}")

# ---------------- Modello e ottimizzatore -----------------------------------
model = NCA().to(dev)
opt = torch.optim.Adam(model.parameters(), lr=args.lr)
sched = torch.optim.lr_scheduler.MultiStepLR(opt, milestones=[2000], gamma=0.1)

seed = make_seed(SIZE, device=dev)
use_pool = args.mode != "growing"
pool = seed.repeat(args.pool, 1, 1, 1) if use_pool else None


def per_sample_loss(x):
    return ((x[:, :4] - target) ** 2).mean(dim=(1, 2, 3))


def circle_damage(n):
    """Maschere con un buco circolare in posizione e raggio casuali (1 = tieni, 0 = cancella)."""
    yy, xx = torch.meshgrid(torch.linspace(-1, 1, SIZE, device=dev),
                            torch.linspace(-1, 1, SIZE, device=dev), indexing="ij")
    c = torch.rand(n, 2, 1, 1, device=dev) - 0.5
    r = torch.rand(n, 1, 1, device=dev) * 0.3 + 0.1
    d = ((xx - c[:, 0]) ** 2 + (yy - c[:, 1]) ** 2).sqrt()
    return (d > r).float()[:, None]


def save_batch_preview(x, path):
    rgb = to_rgb(x).detach().cpu().permute(0, 2, 3, 1).numpy()
    row = np.concatenate(list(rgb), axis=1)
    Image.fromarray((row * 255).astype(np.uint8)).resize(
        (row.shape[1] * 3, row.shape[0] * 3), Image.NEAREST).save(path)


losses, snaps, snap_iters = [], [], []
t0 = time.time()
for it in range(1, args.iters + 1):
    # --- 1) Prepara il batch di stati iniziali ---------------------------------
    if use_pool:
        idx = np.random.choice(args.pool, args.batch, replace=False)
        x0 = pool[idx].clone()
        with torch.no_grad():
            # Ordina per loss: il campione peggiore viene sostituito dal seme, così il
            # modello non "dimentica" come crescere da zero.
            order = per_sample_loss(x0).argsort(descending=True)
            x0 = x0[order]
            idx = idx[order.cpu().numpy()]
            x0[:1] = seed
            if args.mode == "regenerating":
                # I campioni migliori (già cresciuti bene) vengono danneggiati.
                x0[-args.damage:] *= circle_damage(args.damage)
    else:
        x0 = seed.repeat(args.batch, 1, 1, 1)

    # --- 2) Rollout ricorrente: BPTT su 64..96 step ----------------------------
    # Il grafo computazionale include TUTTI gli step: la loss alla fine retro-propaga
    # attraverso l'intera "storia" della crescita (Backpropagation Through Time),
    # esattamente come in una RNN con i pesi condivisi nel tempo.
    steps = np.random.randint(64, 97)
    x = model.rollout(x0, steps)
    loss = per_sample_loss(x).mean()

    opt.zero_grad()
    loss.backward()
    # Normalizzazione del gradiente per parametro: con decine di step ricorrenti
    # i gradienti possono esplodere; normalizzarli stabilizza molto il training.
    with torch.no_grad():
        for prm in model.parameters():
            if prm.grad is not None:
                prm.grad /= prm.grad.norm() + 1e-8
    opt.step()
    sched.step()

    if use_pool:
        pool[idx] = x.detach()

    # Fotogramma per il "timelapse" del training: cosa sa fare il modello ORA
    # partendo dal seme (96 step, senza gradiente).
    if it % args.snap_every == 0 or it == 1:
        with torch.no_grad():
            s = model.rollout(seed.clone(), 96)
        snaps.append((to_rgb(s)[0].permute(1, 2, 0).cpu().numpy() * 255).astype(np.uint8))
        snap_iters.append(it)

    losses.append(loss.item())
    if it % 100 == 0 or it == 1:
        el = time.time() - t0
        print(f"it {it:5d}  loss {loss.item():.5f}  log10 {np.log10(loss.item()):.2f}  "
              f"{el / it:.2f}s/it  eta {(args.iters - it) * el / it / 60:.1f} min", flush=True)
    if it % 500 == 0 or it == args.iters:
        save_batch_preview(x, out / f"batch_{it:05d}.png")
        torch.save(model.state_dict(), out / "model.pt")
        np.save(out / "losses.npy", np.array(losses))
        np.savez_compressed(out / "snapshots.npz", frames=np.stack(snaps), iters=np.array(snap_iters))

print("fatto:", out / "model.pt")
