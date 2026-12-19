"""Resize existing public images for responsive homepage delivery; no visual redesign."""
import hashlib
import io
import re
from pathlib import Path
from PIL import Image

PUBLIC = Path(__file__).resolve().parents[1] / "public"
home = PUBLIC / "index.html"
markup = home.read_text()
for name, widths in {
    "portrait": (320, 480),
    "urbantwin": (640, 1200),
    "stockpredict": (640, 1200),
    "haqbol": (640, 1200),
}.items():
    with Image.open(PUBLIC / f"{name}.webp") as source:
        image = source.convert("RGB")
    entries = []
    for width in widths:
        assert width < image.width
        preview = image.resize(
            (width, round(image.height * width / image.width)), Image.Resampling.LANCZOS
        )
        buffer = io.BytesIO()
        preview.save(buffer, format="WEBP", quality=86, method=6)
        data = buffer.getvalue()
        filename = f"{name}-{width}.{hashlib.sha256(data).hexdigest()[:12]}.webp"
        (PUBLIC / filename).write_bytes(data)
        entries.append(f"{filename} {width}w")
    entries.append(f"{name}.webp {image.width}w")
    prefix = f'src="{name}.webp" srcset="'
    markup, matches = re.subn(
        re.escape(prefix) + '[^"]+"', lambda _: prefix + ", ".join(entries) + '"',
        markup,
    )
    if matches != 1:
        raise ValueError(f"Expected one responsive image for {name}, got {matches}")
home.write_text(markup)
