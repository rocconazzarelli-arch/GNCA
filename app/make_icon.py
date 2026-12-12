"""Icona dell'app: il geco del target (pixel art 40x40) su un quadrato arrotondato chiaro."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

out = Path(sys.argv[1]); out.mkdir(exist_ok=True)
S = 1024
base = Image.new("RGBA", (S, S), (0, 0, 0, 0))
m = 100                                            # margine come le icone macOS
ImageDraw.Draw(base).rounded_rectangle([m, m, S - m, S - m], radius=185, fill=(244, 244, 241, 255))
g = Image.open(Path(__file__).parent.parent / "target.png").convert("RGBA").resize((560, 560), Image.NEAREST)
base.alpha_composite(g, ((S - 560) // 2, (S - 560) // 2))
for s in (16, 32, 128, 256, 512):
    base.resize((s, s), Image.LANCZOS).save(out / f"icon_{s}x{s}.png")
    base.resize((2 * s, 2 * s), Image.LANCZOS).save(out / f"icon_{s}x{s}@2x.png")
