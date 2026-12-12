"""Exports for the app (app/web):
  models.js        window.NCA_MODELS: weights of each emoji + data about its training (loss, iterations)
                   window.NCA_GROWING: the gecko's "growth only" model (for the comparison in the lesson)
  train/<id>.png   training timelapse: grid of 72x72 frames (result after 96 steps from the seed)
  train/<id>_target.png  il target
Includes only the emojis whose model already exists, in the order of the picker."""
import json
from pathlib import Path
import numpy as np
import torch
from PIL import Image
from nca import NCA

MODELS = [  # id, emoji, name, model folder, target
    ("gecko", "🦎", "Gecko", "runs/regenerating", "targets/gecko.png"),
    ("fish", "🐠", "Fish", "runs/emoji/fish", "targets/fish.png"),
]
COLS = 16
web = Path("app/web"); (web / "train").mkdir(parents=True, exist_ok=True)
r = lambda t: [float(f"{v:.6g}") for v in t.flatten().tolist()]


def weights(run):
    m = NCA(); m.load_state_dict(torch.load(Path(run) / "model.pt", map_location="cpu"))
    return {"w1": r(m.fc1.weight), "b1": r(m.fc1.bias), "w2": r(m.fc2.weight)}


def smooth_loss(l, n=300):
    k = min(50, len(l))
    s = np.convolve(l, np.ones(k) / k, "valid")              # moving average
    idx = np.linspace(0, len(s) - 1, n).astype(int)
    return [[int(i + k), float(f"{s[i]:.4g}")] for i in idx]  # [iteration, loss]


out = []
for mid, emoji, name, run, tgt in MODELS:
    if not (Path(run) / "model.pt").exists() or (mid != "gecko" and not (Path(run) / "done").exists()):
        continue
    d = np.load(Path(run) / "snapshots.npz")
    fr, its = d["frames"], d["iters"]
    rows = -(-len(fr) // COLS)
    sheet = Image.new("RGB", (COLS * 72, rows * 72), "white")
    for i, f in enumerate(fr):
        sheet.paste(Image.fromarray(f), ((i % COLS) * 72, (i // COLS) * 72))
    sheet.save(web / "train" / f"{mid}.png", optimize=True)
    Image.open(tgt).save(web / "train" / f"{mid}_target.png")
    out.append({"id": mid, "emoji": emoji, "name": name, "w": weights(run),
                "train": {"iters": its.tolist(), "cols": COLS, "loss": smooth_loss(np.load(Path(run) / "losses.npy")),
                          "total": int(its[-1])}})

js = "window.NCA_MODELS=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
js += "window.NCA_GROWING=" + json.dumps(weights("runs/growing"), separators=(",", ":")) + ";\n"
(web / "models.js").write_text(js)
print("models exported:", ", ".join(m["id"] for m in out), "+ growth-only gecko")
