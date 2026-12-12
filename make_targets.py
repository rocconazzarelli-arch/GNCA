"""Renders the target emojis (40x40 RGBA) from the Apple Color Emoji font, as for the gecko."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

EMOJI = {"gecko": "🦎", "dinosaur": "🦖", "butterfly": "🦋", "fish": "🐠", "mushroom": "🍄", "octopus": "🐙"}
out = Path("targets"); out.mkdir(exist_ok=True)
font = ImageFont.truetype("/System/Library/Fonts/Apple Color Emoji.ttc", 160)
for name, ch in EMOJI.items():
    im = Image.new("RGBA", (220, 220), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((20, 20), ch, font=font, embedded_color=True)
    im = im.crop(im.getbbox())
    im.thumbnail((40, 40), Image.LANCZOS)
    t = Image.new("RGBA", (40, 40), (0, 0, 0, 0))
    t.paste(im, ((40 - im.width) // 2, (40 - im.height) // 2))
    t.save(out / f"{name}.png")
    t.resize((160, 160), Image.NEAREST).save(out / f"{name}_big.png")
print("ok")
