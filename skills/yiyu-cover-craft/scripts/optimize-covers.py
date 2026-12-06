#!/usr/bin/env python3
"""Batch-optimize cover images for web publishing (resize <=1200px, <120KB, chmod 644)."""
import argparse
import json
import os
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    print("Pillow is required: pip install pillow", file=sys.stderr)
    sys.exit(1)

SUPPORTED = {".png", ".jpg", ".jpeg", ".webp"}


def optimize_image(src: Path, dest: Path, max_width: int, max_kb: int, fmt: str) -> dict:
    with Image.open(src) as img:
        if fmt == "jpg" and img.mode in ("RGBA", "P"):
            img = img.convert("RGB")
        elif fmt == "webp" and img.mode == "P":
            img = img.convert("RGBA")

        if img.width > max_width:
            ratio = max_width / float(img.width)
            new_height = max(1, int(round(img.height * ratio)))
            img = img.resize((max_width, new_height), Image.Resampling.LANCZOS)

        dest.parent.mkdir(parents=True, exist_ok=True)
        target_bytes = max_kb * 1024
        quality = 86

        while quality >= 40:
            save_kwargs = {"quality": quality}
            if fmt == "jpg":
                save_kwargs["optimize"] = True
                img.save(dest, format="JPEG", **save_kwargs)
            else:
                save_kwargs["method"] = 6
                img.save(dest, format="WEBP", **save_kwargs)

            if dest.stat().st_size <= target_bytes:
                break
            quality -= 8

        os.chmod(dest, 0o644)
        return {
            "source": str(src),
            "output": str(dest),
            "width": img.width,
            "height": img.height,
            "bytes": dest.stat().st_size,
            "quality": max(40, quality),
            "mode": "0644",
        }


def main() -> int:
    parser = argparse.ArgumentParser(description="Optimize cover images for web delivery.")
    parser.add_argument("--input", required=True, help="Input file or directory")
    parser.add_argument("--out", required=True, help="Output directory")
    parser.add_argument("--max-width", type=int, default=1200)
    parser.add_argument("--max-kb", type=int, default=120)
    parser.add_argument("--format", choices=["webp", "jpg"], default="webp")
    args = parser.parse_args()

    src_path = Path(args.input).resolve()
    out_dir = Path(args.out).resolve()
    files = [src_path] if src_path.is_file() else sorted(
        p for p in src_path.iterdir() if p.is_file() and p.suffix.lower() in SUPPORTED
    )

    if not files:
        print("No supported images found.", file=sys.stderr)
        return 1

    ext = ".jpg" if args.format == "jpg" else ".webp"
    results = [
        optimize_image(f, out_dir / f"{f.stem}{ext}", args.max_width, args.max_kb, args.format)
        for f in files
    ]
    print(json.dumps({"count": len(results), "files": results}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
