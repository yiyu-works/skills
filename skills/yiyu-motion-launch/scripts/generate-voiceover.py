#!/usr/bin/env python3
"""Optional free zero-key voiceover synthesizer powered by edge-tts.

Usage:
  # Generate voiceover MP3 for a launch script
  uv run --with edge-tts python3 scripts/generate-voiceover.py \
    --text "做完 AI 网页第一版，不用重学设计，点一下去掉廉价模板感。" \
    --voice zh-CN-YunxiNeural \
    --out ./output/voiceover.mp3

  # Export 4 short audition MP3s to pick a voice style
  uv run --with edge-tts python3 scripts/generate-voiceover.py \
    --audition --out-dir ./output/voices
"""
from __future__ import annotations

import argparse
import asyncio
from pathlib import Path
import edge_tts

PRESET_VOICES = [
    ("zh-CN-YunxiNeural", "清朗阳光产品演示男声（推荐）", "+4%"),
    ("zh-CN-XiaoxiaoNeural", "干练亲切讲解女声", "+2%"),
    ("zh-CN-YunjianNeural", "稳重扎实叙事男声", "+0%"),
    ("en-US-AndrewNeural", "Crisp English SaaS narrator", "+4%"),
]


async def synth_one(text: str, voice: str, rate: str, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
    await comm.save(str(out_path))


async def main_async() -> None:
    ap = argparse.ArgumentParser(description="Free edge-tts product launch voiceover generator.")
    ap.add_argument("--text", help="Spoken voiceover text")
    ap.add_argument("--voice", default="zh-CN-YunxiNeural", help="edge-tts voice ID")
    ap.add_argument("--rate", default="+4%", help="Speaking rate adjustment, e.g. +4%")
    ap.add_argument("--out", help="Output MP3 path")
    ap.add_argument("--audition", action="store_true", help="Generate 4 preset audition MP3s")
    ap.add_argument("--out-dir", default="./voices", help="Directory for --audition outputs")
    args = ap.parse_args()

    if args.audition:
        out_dir = Path(args.out_dir)
        sample_cn = "同样的 AI 网页，只改四处设计细节，马上从草台原型变成能收费的产品。"
        sample_en = "Drop one URL, capture desktop and mobile, and ship a full launch pack in minutes."
        for voice, label, rate in PRESET_VOICES:
            txt = sample_en if voice.startswith("en-") else sample_cn
            dest = out_dir / f"{voice}.mp3"
            await synth_one(txt, voice, rate, dest)
            print(f"Saved {dest} ({label})")
        return

    if not args.text or not args.out:
        ap.error("Provide --text and --out (or pass --audition)")

    await synth_one(args.text, args.voice, args.rate, Path(args.out))
    print(f"Saved voiceover to {args.out}")


if __name__ == "__main__":
    asyncio.run(main_async())
