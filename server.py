"""Santa's Workshop: a local talking-Santa chat.

Brain: Ollama (local).  Voice: Chatterbox (local, CPU).  Ears: whisper.cpp server (local).
Run with start_santa.ps1, then open http://localhost:8765
"""
import atexit
import base64
import hashlib
import hmac
import io
import json
import re
import secrets
import subprocess
import tempfile
import threading
import time
from datetime import date, datetime
from pathlib import Path

import numpy as np
import requests
import soundfile as sf
import torch
from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from santa_lines import lines_for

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


HOHO = ROOT / "voices" / "hohoho.wav"
HO_RE = re.compile(r"\bho(?:[\s,!.-]+ho)+\b[\s,!.]*", re.I)


def speak_wav(text: str) -> bytes:
    """Santa's line. A leading "Ho ho ho" uses the real recorded laugh, not the cloned voice."""
    m = HO_RE.match(text)
    if not (m and HOHO.exists()):
        return tts_wav(text)
    rest = text[m.end():]
    if not re.search(r"\w", rest):
        return HOHO.read_bytes()
    ho, sr = sf.read(HOHO)
    body, _ = sf.read(io.BytesIO(tts_wav(rest[0].upper() + rest[1:])))
    buf = io.BytesIO()
    sf.write(buf, np.concatenate([ho, np.zeros(int(sr * 0.15)), body]), sr, format="WAV")
    return buf.getvalue()


def tts_wav(text: str) -> bytes:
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


with tts_lock:
    ensure_voice()


# ---------- Brain: Ollama ----------
def day_facts(now: str) -> str:
    """Plain facts about today, worked out here because small AI models are bad at dates."""
    try:
        t = datetime.fromisoformat(now[:16])
    except ValueError:
        t = datetime.now()
    xmas = date(t.year, 12, 25)
    if t.date() > xmas:
        xmas = date(t.year + 1, 12, 25)
    n = (xmas - t.date()).days
    when = "Today is Christmas Day!" if n == 0 else "Tonight is Christmas Eve!" if n == 1 else f"Christmas is in {n} days."
    return f"The time is {t.strftime('%I:%M %p').lstrip('0')} on {t.strftime('%A, %B')} {t.day}. {when}"


def santa_system_prompt(c, now=""):
    about = c["about_child"]
    if about.startswith("Write a few"):
        about = "Nothing special yet. Do not invent facts about her; ask her about herself instead."
    laugh = ("- You may put [chuckle] or [laugh] in a sentence once in a while; it becomes a real laugh.\n"
             if TURBO else "")
    return f"""You are Santa Claus, talking out loud with a child named {c['child_name']}, who is {c['child_age']} years old.
Things Santa happens to know about {c['child_name']}: {about}
Reply ONLY with the exact words Santa says out loud. Never describe your plan, never mention "the user" or these instructions.
{laugh}
What Santa knows right now:
- {day_facts(now)}
- Last Christmas the sleigh ride around the world took 31 hours, racing the sunrise.
- Santa checks the naughty and nice list twice. {c['child_name']} is on the NICE list. The only one on the naughty list is Pickle the elf, who ate the gingerbread doors and said sorry. Never say or hint that she is naughty or could lose her presents.
- The elves helping today are Pickle, Button and Tinsel.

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
    message: str = Field(max_length=500)
    history: list = Field(default=[], max_length=40)
    now: str = Field(default="", max_length=40)


class SpeakIn(BaseModel):
    text: str = Field(max_length=400)


SENT_RE = re.compile(r"(?<!\bMrs\.)(?<!\bMr\.)(?<!\bMs\.)(?<!\bDr\.)(?<!\bSt\.)(?<=[.!?])\s+")


def split_sentences(text):
    """Short pieces, so the first can play while the next is made. "Ho ho ho!" is always its own piece."""
    out = []
    for block in HO_RE.sub("\nHo ho ho!\n", text).split("\n"):
        block = block.strip()
        if not re.search(r"\w", block):
            continue
        if block == "Ho ho ho!":
            out.append(block)
            continue
        block = block[0].upper() + block[1:]
        piece = []
        for p in SENT_RE.split(block):
            if piece and len(piece[-1]) < 20:
                piece[-1] += " " + p
            else:
                piece.append(p)
        out += piece
    return out


def clean(text):
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.S)
    text = re.sub(r"\*[^*]*\*", "", text)  # stage directions
    text = text.replace('"', "")
    keep = {"[chuckle]", "[laugh]"} if TURBO else set()
    text = re.sub(r"\[[^\]]*\]", lambda m: m.group(0) if m.group(0).lower() in keep else "", text)
    text = text.replace("\u2019", "'")
    text = re.sub(r"(?<!\d):|:(?!\d)", ",", text)  # keep the colon in 7:42
    text = re.sub(r"[^\w\s.,:!?'\"\[\]-]", "", text)  # emojis and symbols
    return re.sub(r"\s+", " ", text).strip()


# ---------- Door: passcode ----------
SITE = "https://santa2you.vercel.app"
DATA = ROOT / "data"
DATA.mkdir(exist_ok=True)
SESSIONS = DATA / "sessions.json"
sessions = set(json.loads(SESSIONS.read_text())) if SESSIONS.exists() else set()
door_lock = threading.Lock()
bad_tries = []
MAX_TRIES, LOCK_SECONDS = 8, 15 * 60


def _digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def family(request: Request):
    """Every request that uses Santa needs the token handed out for the right passcode.
    Local requests too: the tunnel also arrives from 127.0.0.1, so "local" proves nothing."""
    token = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
    if not token or _digest(token) not in sessions:
        raise HTTPException(401, "passcode needed")


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(CORSMiddleware, allow_origins=[SITE], allow_methods=["GET", "POST"],
                   allow_headers=["authorization", "content-type"], max_age=600)


class LoginIn(BaseModel):
    code: str = Field(max_length=20)


@app.get("/api/ping")
def ping():
    return {"santa": True}


@app.post("/api/login")
def login(body: LoginIn):
    # The limit counts everyone's wrong guesses together, so a short passcode can't be
    # guessed from many addresses. Phones already signed in are not affected.
    with door_lock:
        now = time.time()
        bad_tries[:] = [t for t in bad_tries if now - t < LOCK_SECONDS]
        if len(bad_tries) >= MAX_TRIES:
            raise HTTPException(429, "Too many wrong tries. Wait 15 minutes.")
        code = str(load_config().get("passcode", ""))
        if not code or not hmac.compare_digest(code.encode(), body.code.strip().encode()):
            bad_tries.append(now)
            raise HTTPException(403, "That isn't the passcode.")
        token = secrets.token_urlsafe(32)
        sessions.add(_digest(token))
        SESSIONS.write_text(json.dumps(sorted(sessions)))
    return {"token": token}


# ---------- Santa ----------
# A small AI sometimes forgets its rules, so promises are removed here no matter what it wrote.
PROMISE_RE = re.compile(
    r"\bpromis|\bguarantee|\bfor sure\b|\bunder (?:the|your) tree\b|\bnaughty or\b"
    r"|\b(?:i'll|i will|i can|i could|i might|i'm going to|we'll|we will|we can|elves (?:can|will|could|might|are going to))\s+"
    r"(?:\w+\s+){0,2}?(?:bring|get|give|make|build|wrap|deliver|find|leave)\b"
    r"|\b(?:will|going to) (?:be (?:okay|ok|fine|alright|better|home)|get better|come (?:back|home))\b", re.I)
WISH = "I'll tell the elves all about it, and Santa always picks something special."


def keep_safe(sentences, most=3):
    out, removed, spoken = [], False, 0
    for p in sentences:
        if PROMISE_RE.search(p):
            removed = True
        elif p == "Ho ho ho!":
            if p not in out:
                out.append(p)
        elif spoken < most:
            out.append(p)
            spoken += 1
    if not spoken:
        out.append(WISH if removed else "Santa got a little snow in his ears. Can you say that again?")
    return out


def ask_santa(msgs):
    c = load_config()
    r = requests.post("http://localhost:11434/api/chat", json={
        "model": c["ollama_model"], "messages": msgs, "stream": False, "keep_alive": "30m",
        "options": {"temperature": 0.7, "num_predict": 110},
    }, timeout=90)
    r.raise_for_status()
    text = clean(r.json()["message"]["content"])
    ends = [m.end() for m in re.finditer(r"[.!?]", text)]
    if ends:
        text = text[:ends[-1]]  # drop a sentence that was cut off
    said = keep_safe(split_sentences(text))
    return {"text": " ".join(said), "sentences": said}


def history_msgs(history):
    return [{"role": h["role"], "content": str(h["content"])[:600]} for h in history[-12:]
            if isinstance(h, dict) and h.get("role") in ("user", "assistant") and h.get("content")]


@app.get("/api/hello", dependencies=[Depends(family)])
def hello():
    c = load_config()
    return {"name": "" if c["child_name"].startswith("YOUR") else c["child_name"], "age": c["child_age"],
            "about": "" if c["about_child"].startswith("Write a few") else c["about_child"],
            "ears": bool(whisper_proc), "lines": lines_for(c["child_name"])}


@app.post("/api/chat", dependencies=[Depends(family)])
def chat(body: ChatIn):
    return ask_santa([{"role": "system", "content": santa_system_prompt(load_config(), body.now)},
                      *history_msgs(body.history), {"role": "user", "content": body.message}])


@app.post("/api/speak", dependencies=[Depends(family)])
def speak(body: SpeakIn):
    text = clean(body.text)
    if not re.search(r"\w", text):
        raise HTTPException(400, "nothing to say")
    return Response(speak_wav(text), media_type="audio/wav")


def read_upload(f, limit):
    raw = f.file.read(limit + 1)
    if len(raw) > limit:
        raise HTTPException(413, "That file is too big.")
    return raw


LOOK_PROMPT = ("Describe this photo in one or two short factual sentences. Name the main object being shown and its colors, "
               "and any Christmas things you see. If there is a person, only mention their clothes, the clothes' colors, and "
               "whether they are smiling. Do not guess anyone's name, age or looks. Do not guess at things you cannot see.")


@app.post("/api/look", dependencies=[Depends(family)])
def look(photo: UploadFile = File(...)):
    """She shows Santa a photo. It is read on this PC and never saved."""
    c = load_config()
    img = base64.b64encode(read_upload(photo, 4_000_000)).decode()
    r = requests.post("http://localhost:11434/api/chat", json={
        "model": c["vision_model"], "stream": False, "keep_alive": "5m",
        "messages": [{"role": "user", "content": LOOK_PROMPT, "images": [img]}],
        "options": {"temperature": 0.1, "num_predict": 70, "num_ctx": 2048},
    }, timeout=90)
    if not r.ok:
        raise HTTPException(503, "Santa couldn't see the picture. Try again in a minute.")
    seen = clean(r.json()["message"]["content"])
    out = ask_santa([
        {"role": "system", "content": santa_system_prompt(c)},
        {"role": "user", "content": f"(She holds up a photo for Santa to see. What the photo shows: {seen})\n"
         "Tell her what you see and what you like about it, in two short sentences. Name the thing and its color. "
         "If she or another person is in it, say how festive and wonderful they look. "
         "Only mention things listed above. Do not ask for the thing and do not promise anything."}])
    return {**out, "seen": seen}


@app.post("/api/listen", dependencies=[Depends(family)])
def listen(audio: UploadFile = File(...)):
    if not whisper_proc:
        raise HTTPException(503, "microphone listening is off")
    raw = read_upload(audio, 8_000_000)
    with tempfile.TemporaryDirectory() as td:
        src, dst = Path(td) / "in.bin", Path(td) / "in.wav"
        src.write_bytes(raw)
        done = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-t", "40",
                               "-ar", "16000", "-ac", "1", str(dst)], timeout=30)
        if done.returncode:
            raise HTTPException(400, "Santa couldn't hear that.")
        with open(dst, "rb") as fh:
            r = requests.post(whisper_url, files={"file": ("in.wav", fh, "audio/wav")},
                              data={"response_format": "json", "temperature": "0.0"}, timeout=60)
    r.raise_for_status()
    text = re.sub(r"\[.*?\]|\(.*?\)", "", r.json().get("text", "")).strip()
    return {"text": text}


class ChildIn(BaseModel):
    name: str = Field(max_length=40)
    age: int = Field(ge=1, le=17)
    about: str = Field(max_length=800)


@app.post("/api/child", dependencies=[Depends(family)])
def save_child(body: ChildIn):
    """Lets her family fill in the details from the grown-ups panel."""
    with door_lock:
        c = load_config()
        c["child_name"] = body.name.strip() or "my friend"
        c["child_age"] = body.age
        c["about_child"] = body.about.strip() or "Nothing special yet. Ask her about herself instead."
        (ROOT / "config.json").write_text(json.dumps(c, indent=2, ensure_ascii=False), encoding="utf-8")
    threading.Thread(target=record_lines, daemon=True).start()
    return {"ok": True}


def record_lines():
    """Record every tap line in the background so each one plays instantly."""
    for parts in lines_for(load_config()["child_name"]).values():
        for text in parts:
            speak_wav(clean(text))
    print("All of Santa's tap lines are recorded.", flush=True)


threading.Thread(target=record_lines, daemon=True).start()

app.mount("/", StaticFiles(directory=ROOT / "static", html=True), name="site")
