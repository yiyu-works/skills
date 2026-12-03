#!/usr/bin/env python3
"""Optional free zero-key voiceover synthesizer powered by edge-tts.

Usage:
  # 1. Single-clip voiceover MP3
  uv run --with edge-tts python3 scripts/generate-voiceover.py \
    --text "做完 AI 网页第一版，不用重学设计，点一下去掉廉价模板感。" \
    --voice zh-CN-YunxiNeural \
    --out ./output/voiceover.mp3

  # 2. Act-synced multi-segment timeline (recommended for Launch Studio)
  uv run --with edge-tts python3 scripts/generate-voiceover.py \
    --segments ./voice-segments.json \
    --duration 17.6 \
    --voice zh-CN-YunxiNeural \
    --rate +8% \
    --out ./output/voiceover-synced.wav

  # 3. Export 4 short audition MP3s to pick a voice style
  uv run --with edge-tts python3 scripts/generate-voiceover.py \
    --audition --out-dir ./output/voices
"""
from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
import edge_tts

PRESET_VOICES = [
    ("zh-CN-YunxiNeural", "清朗阳光产品演示男声（推荐）", "+8%"),
    ("zh-CN-XiaoxiaoNeural", "干练亲切讲解女声", "+6%"),
    ("zh-CN-YunjianNeural", "稳重扎实叙事男声", "+4%"),
    ("en-US-AndrewNeural", "Crisp English SaaS narrator", "+6%"),
]


def resolve_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    for candidate in (
        Path.home() / ".local" / "bin" / "ffmpeg",
        Path("/opt/homebrew/bin/ffmpeg"),
        Path("/usr/local/bin/ffmpeg"),
        Path("/usr/bin/ffmpeg"),
    ):
        if candidate.is_file():
            return str(candidate)
    raise RuntimeError("ffmpeg not found in PATH or standard locations")


def probe_duration(ffmpeg: str, media_path: Path) -> float:
    res = subprocess.run(
        [ffmpeg, "-hide_banner", "-i", str(media_path)],
        capture_output=True,
        text=True,
    )
    text = f"{res.stderr}\n{res.stdout}"
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", text)
    if not m:
        return 0.0
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


async def synth_one(text: str, voice: str, rate: str, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
    await comm.save(str(out_path))


def process_segment(
    ffmpeg: str,
    raw_mp3: Path,
    clean_wav: Path,
    max_dur: float | None,
) -> float:
    """Trim silence, convert to 48kHz stereo WAV, and gently atempo-fit within max_dur."""
    trimmed = raw_mp3.with_suffix(".trim.wav")
    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-i",
            str(raw_mp3),
            "-af",
            "silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,"
            "areverse,silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(trimmed),
        ],
        check=True,
        capture_output=True,
    )

    dur = probe_duration(ffmpeg, trimmed)
    if max_dur and dur > max_dur and dur > 0.1:
        tempo = min(1.45, max(1.01, (dur / max_dur) * 1.03))
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(trimmed),
                "-af",
                f"atempo={tempo:.4f}",
                "-ar",
                "48000",
                "-ac",
                "2",
                str(clean_wav),
            ],
            check=True,
            capture_output=True,
        )
        dur = probe_duration(ffmpeg, clean_wav)
    else:
        shutil.move(str(trimmed), str(clean_wav))

    return dur


async def build_synced_segments(args: argparse.Namespace) -> None:
    ffmpeg = resolve_ffmpeg()
    segments = json.loads(Path(args.segments).read_text(encoding="utf-8"))
    if not isinstance(segments, list) or not segments:
        raise ValueError("segments JSON must be a non-empty list")

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    total_dur = float(args.duration)

    with tempfile.TemporaryDirectory(prefix="yiyu-vo-") as tmp:
        tmp_dir = Path(tmp)
        results = []

        for idx, seg in enumerate(segments):
            text = str(seg["text"]).strip()
            at_sec = float(seg["at"])
            max_dur = float(seg["maxDur"]) if seg.get("maxDur") else None
            voice = str(seg.get("voice") or args.voice)
            rate = str(seg.get("rate") or args.rate)

            raw_mp3 = tmp_dir / f"seg-{idx:02d}.mp3"
            clean_wav = tmp_dir / f"seg-{idx:02d}.wav"
            await synth_one(text, voice, rate, raw_mp3)
            measured = process_segment(ffmpeg, raw_mp3, clean_wav, max_dur)
            results.append(
                {
                    "index": idx,
                    "at": at_sec,
                    "maxDur": max_dur,
                    "measuredDur": round(measured, 3),
                    "endSec": round(at_sec + measured, 3),
                    "text": text,
                    "wav": str(clean_wav),
                }
            )

        # Build silent base track + adelay each segment at exact timestamp
        cmd = [
            ffmpeg,
            "-y",
            "-f",
            "lavfi",
            "-t",
            f"{total_dur:.3f}",
            "-i",
            "anullsrc=r=48000:cl=stereo",
        ]
        filters = []
        mix_labels = ["[0:a]"]
        for idx, item in enumerate(results):
            cmd.extend(["-i", item["wav"]])
            delay_ms = max(0, int(round(item["at"] * 1000)))
            label = f"[s{idx}]"
            filters.append(f"[{idx + 1}:a]adelay={delay_ms}|{delay_ms}{label}")
            mix_labels.append(label)

        filters.append(
            f"{''.join(mix_labels)}amix=inputs={len(results) + 1}:duration=first:normalize=0,"
            f"loudnorm=I=-16:TP=-1.5:LRA=9[outa]"
        )
        cmd.extend(["-filter_complex", ";".join(filters), "-map", "[outa]", "-t", f"{total_dur:.3f}"])
        if out_path.suffix.lower() == ".mp3":
            cmd.extend(["-c:a", "libmp3lame", "-b:a", "192k"])
        else:
            cmd.extend(["-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2"])
        cmd.append(str(out_path))

        subprocess.run(cmd, check=True, capture_output=True)

        summary = {
            "out": str(out_path),
            "durationSec": total_dur,
            "voice": args.voice,
            "rate": args.rate,
            "segments": [{k: v for k, v in r.items() if k != "wav"} for r in results],
        }
        print(json.dumps(summary, ensure_ascii=False, indent=2))


async def main_async() -> None:
    ap = argparse.ArgumentParser(description="Free edge-tts product launch voiceover generator.")
    ap.add_argument("--text", help="Spoken voiceover text (single clip)")
    ap.add_argument("--segments", help="JSON file of act-synced voiceover segments [{at, maxDur, text}]")
    ap.add_argument("--duration", type=float, default=17.6, help="Total timeline duration in seconds (for --segments)")
    ap.add_argument("--voice", default="zh-CN-YunxiNeural", help="edge-tts voice ID")
    ap.add_argument("--rate", default="+8%", help="Speaking rate adjustment, e.g. +8%")
    ap.add_argument("--out", help="Output MP3 or WAV path")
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

    if args.segments:
        if not args.out:
            ap.error("Provide --out when using --segments")
        await build_synced_segments(args)
        return

    if not args.text or not args.out:
        ap.error("Provide --text and --out (or --segments, or --audition)")

    await synth_one(args.text, args.voice, args.rate, Path(args.out))
    print(f"Saved voiceover to {args.out}")


if __name__ == "__main__":
    asyncio.run(main_async())
