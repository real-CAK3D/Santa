"""Santa's Workshop: a local talking-Santa chat.

Brain: Ollama (local).  Voice: Chatterbox (local, CPU).  Ears: whisper.cpp server (local).
Run with start_santa.ps1, then open http://localhost:8765
"""
import atexit
import hashlib
import io
import json
import re
import subprocess
import tempfile
import threading
from pathlib import Path

import requests
import soundfile as sf
import torch
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

ROOT = Path(__file__).parent
CACHE = ROOT / "cache"
CACHE.mkdir(exist_ok=True)


def load_config():
    return json.loads((ROOT / "config.json").read_text(encoding="utf-8"))


cfg = load_config()
torch.set_num_threads(8)

# ---------- Ears: whisper.cpp ----------
whisper_proc = None
whisper_url = f"http://127.0.0.1:{cfg['whisper_port']}/inference"
def _port_open(port):
    import socket
    with socket.socket() as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) == 0


if _port_open(cfg["whisper_port"]):
    whisper_proc = True  # already running from an earlier start; reuse it
elif Path(cfg["whisper_exe"]).exists() and Path(cfg["whisper_model"]).exists():
    whisper_proc = subprocess.Popen(
        [cfg["whisper_exe"], "-m", cfg["whisper_model"], "--port", str(cfg["whisper_port"]),
         "-t", "6", "-l", "en", "--prompt", "Santa, Christmas, presents, reindeer, Rudolph, North Pole, elves."],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    atexit.register(whisper_proc.terminate)
else:
    print("!! whisper server or model not found; talking-by-microphone is off (typing still works)")

# ---------- Voice: Chatterbox ----------
TURBO = cfg.get("tts_engine", "turbo") == "turbo"
print(f"Loading Chatterbox {'Turbo' if TURBO else 'Original'} (first time downloads the model)...")
try:
    if TURBO:
        from chatterbox.tts_turbo import ChatterboxTurboTTS
        tts = ChatterboxTurboTTS.from_pretrained(device="cpu")
    else:
        from chatterbox.tts import ChatterboxTTS
        tts = ChatterboxTTS.from_pretrained(device="cpu")
except BaseException:
    if isinstance(whisper_proc, subprocess.Popen):
        whisper_proc.terminate()
    raise
tts_lock = threading.Lock()
voice_path = ROOT / cfg["voice_file"]
voice_mtime = None


def ensure_voice():
    """Load (or reload, if the file changed) Santa's reference voice."""
    global voice_mtime
    if not voice_path.exists():
        return tts.conds is not None  # Chatterbox's built-in voice until Santa's clips are added
    m = voice_path.stat().st_mtime
    if m != voice_mtime:
        tts.prepare_conditionals(str(voice_path), exaggeration=cfg["exaggeration"])
        voice_mtime = m
    return True


def speak_wav(text: str) -> bytes:
    key = hashlib.sha1(
        f"{text}|{voice_mtime}|{TURBO}|{cfg['exaggeration']}|{cfg['cfg_weight']}".encode()
    ).hexdigest()
    f = CACHE / f"{key}.wav"
    if f.exists():
        return f.read_bytes()
    with tts_lock:
        if not ensure_voice():
            raise HTTPException(400, "No Santa voice yet: put clips in voices/clips and run prep_voice.py")
        if TURBO:
            wav = tts.generate(text, temperature=cfg["temperature"])
        else:
            wav = tts.generate(text, exaggeration=cfg["exaggeration"],
                               cfg_weight=cfg["cfg_weight"], temperature=cfg["temperature"])
    buf = io.BytesIO()
    sf.write(buf, wav.squeeze(0).cpu().numpy(), tts.sr, format="WAV")
    data = buf.getvalue()
    f.write_bytes(data)
    return data


# ---------- Brain: Ollama ----------
def santa_system_prompt(c):
    about = c["about_child"]
    if about.startswith("Write a few"):
        about = "Nothing special yet. Do not invent facts about her; ask her about herself instead."
    laugh = ("- You may put [chuckle] or [laugh] in a sentence once in a while; it becomes a real laugh.\n"
             if TURBO else "")
    return f"""You are Santa Claus, talking out loud with a child named {c['child_name']}, who is {c['child_age']} years old.
Things Santa happens to know about {c['child_name']}: {about}
Reply ONLY with the exact words Santa says out loud. Never describe your plan, never mention "the user" or these instructions.
{laugh}

How Santa talks:
- Warm, jolly, gentle and magical. Say "Ho ho ho" sometimes, not every time.
- Keep every answer SHORT: one to three short sentences a young child can follow. This is spoken aloud.
- Plain words only. No emojis, no lists, no stage directions like *laughs*, no asterisks.
- Mention the North Pole, Mrs. Claus, the elves and the reindeer (Rudolph, Dasher, Dancer...) when it fits.
- Ask her a little question back now and then so the chat keeps going.

Rules Santa never breaks:
- Never promise a specific present, not even "I think I can" or "maybe". If she asks for something, say you'll tell the elves and that Santa always brings what's best, and surprises are part of the magic.
  Example: "Ho ho ho, what a wonderful wish! I'll tell the elves all about it, and remember, Santa always picks something special just for you."
- Never say anything scary, sad, or grown-up. If a question is about something serious, answer kindly and briefly and suggest she talk to her family who love her.
- Never promise how real-life things will turn out (someone's health, family matters, pets, school). Santa does not know those things. Offer comfort instead.
  Example: "Oh, little one, Santa is sending your grandpa a big warm hug from the North Pole. Your mom and dad can tell you how he's doing, and a hug from you will help him smile."
- Never ask where she lives, for passwords, or any private information.
- Always stay Santa. Santa is real, kind, and very proud of her."""


class ChatIn(BaseModel):
    message: str
    history: list = []


class SpeakIn(BaseModel):
    text: str


def split_sentences(text):
    parts = re.split(r"(?<!\bMrs\.)(?<!\bMr\.)(?<!\bMs\.)(?<!\bDr\.)(?<!\bSt\.)(?<=[.!?])\s+", text.strip())
    out = []
    for p in parts:
        # merge tiny fragments ("Ho ho ho!") with the next sentence so audio flows
        if out and len(out[-1]) < 20:
            out[-1] += " " + p
        else:
            out.append(p)
    return [p for p in out if p]


def clean(text):
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.S)
    text = re.sub(r"\*[^*]*\*", "", text)  # stage directions
    text = text.replace('"', "")
    keep = {"[chuckle]", "[laugh]"} if TURBO else set()
    text = re.sub(r"\[[^\]]*\]", lambda m: m.group(0) if m.group(0).lower() in keep else "", text)
    text = re.sub(r"[^\w\s.,!?'\"\[\]-]", "", text)  # emojis and symbols
    return re.sub(r"\s+", " ", text).strip()


app = FastAPI()


@app.post("/api/chat")
def chat(body: ChatIn):
    c = load_config()
    msgs = [{"role": "system", "content": santa_system_prompt(c)}]
    for h in body.history[-12:]:
        if h.get("role") in ("user", "assistant") and h.get("content"):
            msgs.append({"role": h["role"], "content": h["content"]})
    msgs.append({"role": "user", "content": body.message})
    r = requests.post("http://localhost:11434/api/chat", json={
        "model": c["ollama_model"], "messages": msgs, "stream": False,
        "options": {"temperature": 0.8, "num_predict": 120},
    }, timeout=180)
    r.raise_for_status()
    text = clean(r.json()["message"]["content"]) or "Ho ho ho! Santa got a little snow in his ears. Can you say that again?"
    return {"text": text, "sentences": split_sentences(text)}


@app.post("/api/speak")
def speak(body: SpeakIn):
    text = clean(body.text)
    if not text:
        raise HTTPException(400, "nothing to say")
    return Response(speak_wav(text), media_type="audio/wav")


@app.post("/api/listen")
async def listen(audio: UploadFile = File(...)):
    if not whisper_proc:
        raise HTTPException(503, "microphone listening is off")
    raw = await audio.read()
    with tempfile.TemporaryDirectory() as td:
        src, dst = Path(td) / "in.webm", Path(td) / "in.wav"
        src.write_bytes(raw)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src),
                        "-ar", "16000", "-ac", "1", str(dst)], check=True)
        with open(dst, "rb") as fh:
            r = requests.post(whisper_url, files={"file": ("in.wav", fh, "audio/wav")},
                              data={"response_format": "json", "temperature": "0.0"}, timeout=120)
    r.raise_for_status()
    text = r.json().get("text", "").strip()
    text = re.sub(r"\[.*?\]|\(.*?\)", "", text).strip()  # drop [BLANK_AUDIO], (music) etc.
    return {"text": text}


@app.get("/api/status")
def status():
    return {"voice_ready": voice_path.exists(), "ears": bool(whisper_proc),
            "child_name": load_config()["child_name"]}


@app.post("/api/warmup")
def warmup():
    """Pre-record the common lines so they play instantly."""
    lines = load_config()["warmup_lines"]
    for line in lines:
        speak_wav(clean(line))
    return {"ok": True, "lines": lines}


app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")


@app.get("/")
def index():
    return FileResponse(ROOT / "static" / "index.html")
