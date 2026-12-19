"""Turn the Santa clips in voices/clips/ into one clean reference file: voices/santa.wav.

Usage:  .venv\\Scripts\\python.exe prep_voice.py
Put WAV/MP3/M4A/MP4 clips of Santa talking (no music, no other voices) in voices/clips/.
Chatterbox only needs about 10-20 seconds of clean speech; more is trimmed off.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).parent
CLIPS = ROOT / "voices" / "clips"
OUT = ROOT / "voices" / "santa.wav"
MAX_SECONDS = 20

exts = {".wav", ".mp3", ".m4a", ".mp4", ".ogg", ".flac", ".webm", ".mov", ".aac"}
clips = sorted(p for p in CLIPS.glob("*") if p.suffix.lower() in exts)
if not clips:
    sys.exit(f"No clips found. Put Santa audio files in {CLIPS}")

print("Using clips:")
for c in clips:
    print("  ", c.name)

# Join clips, make mono 24 kHz, cut silence at start/end of each, normalise loudness, cap length.
inputs = []
for c in clips:
    inputs += ["-i", str(c)]
parts = "".join(
    f"[{i}:a]aformat=channel_layouts=mono,aresample=24000,"
    f"silenceremove=start_periods=1:start_threshold=-45dB,"
    f"areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse[a{i}];"
    for i in range(len(clips))
)
concat = "".join(f"[a{i}]" for i in range(len(clips)))
filt = f"{parts}{concat}concat=n={len(clips)}:v=0:a=1,loudnorm=I=-18:TP=-2[out]"

cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *inputs,
       "-filter_complex", filt, "-map", "[out]", "-t", str(MAX_SECONDS),
       "-ar", "24000", "-ac", "1", str(OUT)]
subprocess.run(cmd, check=True)
print(f"\nSaved {OUT}  (delete the files in cache/ so old voice lines get redone)")
