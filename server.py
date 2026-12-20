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
import random
import re
import secrets
import subprocess
import tempfile
import threading
import time
from concurrent.futures import Future, ThreadPoolExecutor
from datetime import date, datetime
from pathlib import Path

import numpy as np
import requests
import soundfile as sf
from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from santa_answers import ANSWERS
import friends
from santa_lines import NEWS, lines_for
from santa_reacts import ALL, ASKS, SAD, TOPICS, WANT

ROOT = Path(__file__).parent
CACHE = ROOT / "cache"
CACHE.mkdir(exist_ok=True)


def load_config():
    return json.loads((ROOT / "config.json").read_text(encoding="utf-8"))


cfg = load_config()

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

# ---------- Eyes: a second Ollama on the graphics chip ----------
# start_santa.ps1 starts it. It sees a photo three times faster; without it the normal one does the job.
BRAIN = "http://127.0.0.1:11434"
EYES_PORT = 11435


def eyes():
    return f"http://127.0.0.1:{EYES_PORT}" if _port_open(EYES_PORT) else BRAIN


# ---------- Voice: Chatterbox Turbo ----------
print("Loading Santa's voice (first time downloads the model)...")
try:
    from chatterbox.tts_turbo import ChatterboxTurboTTS
    from fast_voice import FastVoice
    tts = ChatterboxTurboTTS.from_pretrained(device="cpu")
    fast = FastVoice(tts)
except BaseException:
    if isinstance(whisper_proc, subprocess.Popen):
        whisper_proc.terminate()
    raise
voice_path = ROOT / cfg["voice_file"]
# Text that starts with [claus] or [elf] is spoken by Mrs. Claus or an elf. Everything else is Santa.
VOICES = {}
for who, path in (("claus", ROOT / "voices" / "mrsclaus.wav"), ("elf", ROOT / "voices" / "elf.wav"), ("santa", voice_path)):
    if path.exists():
        fast.learn(who, path)
    VOICES[who] = path.stat().st_mtime if path.exists() else None  # none yet: Chatterbox's built-in voice
WHO_RE = re.compile(r"\[(claus|elf)\]\s*", re.I)


def speaker(text):
    m = WHO_RE.match(text)
    return (m.group(1).lower(), text[m.end():]) if m else ("santa", text)

HOHO = ROOT / "voices" / "hohoho.wav"
HO_RE = re.compile(r"\bho(?:[\s,!.-]+ho)+\b[\s,!.]*", re.I)
planner, painter = ThreadPoolExecutor(1), ThreadPoolExecutor(1)  # one sentence at a time each, in spoken order
waiting, waiting_lock, last_live = {}, threading.Lock(), 0.0


def recording(text):
    who, text = speaker(text)
    return CACHE / (hashlib.sha1(f"{text}|{VOICES[who]}|{cfg['temperature']}".encode()).hexdigest() + ".wav")


def is_ready(text):
    """Already recorded, or being recorded right now."""
    words = after_ho(clean(text))[1]
    return not words or clean(text) in waiting or recording(words).exists()


def letter_for(name):
    """The family's Christmas letter: a greeting, the letter itself, and who it is from. It stays on this PC."""
    try:
        text = (DATA / "letter.txt").read_text(encoding="utf-8-sig")
    except OSError:
        return []
    return [line.strip().replace("{name}", name or "sweetheart") for line in text.splitlines() if line.strip()]


def ready_ones(versions):
    """New lines take a while to record. Until then, only offer the ones that can play at once."""
    return [v for v in versions if all(is_ready(s) for s in v)] or [random.choice(versions)]


def after_ho(text):
    """A leading "Ho ho ho" uses the real recorded laugh; this gives the words that follow it."""
    m = HO_RE.match(text)
    if not (m and HOHO.exists()):
        return None, text
    rest = text[m.end():]
    return True, rest[0].upper() + rest[1:] if re.search(r"\w", rest) else ""


def plan(text):
    _, words = after_ho(text)
    if not words or recording(words).exists():
        return None
    who, words = speaker(words)
    for word, sound in cfg.get("say_as", {}).items():  # she reads the real word; the voice gets one it says correctly
        words = re.sub(rf"\b{re.escape(word)}\b", lambda _: sound, words)
    return fast.plan(words, cfg["temperature"], who)


def paint(text, planned):
    ho, words = after_ho(text)
    toks = planned.result()
    if not words:
        return HOHO.read_bytes()
    f = recording(words)
    if toks is not None:
        part = f.with_suffix(".part")
        sf.write(part, fast.paint(toks, speaker(words)[0]), tts.sr, format="WAV")
        part.replace(f)  # all at once, so nobody ever reads half a recording
    return finished_sound(ho, f)


def finished_sound(ho, f):
    if not ho:
        return f.read_bytes()
    (laugh, sr), (body, _) = sf.read(HOHO), sf.read(f)
    buf = io.BytesIO()
    sf.write(buf, np.concatenate([laugh, np.zeros(int(sr * 0.15)), body]), sr, format="WAV")
    return buf.getvalue()


def speak_soon(text, live=True):
    """Start recording a sentence now. Asking again for the same one shares the same work."""
    global last_live
    if live:
        last_live = time.time()
    # Anything recorded before plays now. It must never stand in line behind a sentence still being made.
    ho, words = after_ho(text)
    if not words or recording(words).exists():
        ready = Future()
        ready.set_result(finished_sound(ho, recording(words)) if words else HOHO.read_bytes())
        return ready
    with waiting_lock:
        if text in waiting:
            return waiting[text]
        job = waiting[text] = painter.submit(paint, text, planner.submit(plan, text))

    def finished(_):
        global last_live
        if live:
            last_live = time.time()
        with waiting_lock:
            waiting.pop(text, None)
    job.add_done_callback(finished)
    return job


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


def santa_system_prompt(kid, now=""):
    name = kid["name"] or "my friend"
    about = kid["about"] or "Nothing special yet. Do not invent facts about her; ask her about herself instead."
    age = f"who is {kid['age']} years old" if kid["age"] else "who is young"
    return f"""You are Santa Claus, talking out loud with a child named {name}, {age}.
Things Santa happens to know about {name}: {about}
Reply ONLY with the exact words Santa says out loud. Never describe your plan, never mention "the user" or these instructions.

How Santa talks:
- Warm, jolly, gentle and magical. Say "Ho ho ho" sometimes, not every time.
- Keep every answer VERY SHORT: one or two sentences, each under 12 words. This is spoken aloud to a young child.
- Plain words only. No emojis, no lists, no stage directions like *laughs*, no asterisks.
- Mention the North Pole, Mrs. Claus, the elves and the reindeer (Rudolph, Dasher, Dancer...) when it fits.
- Ask a little question back now and then so the chat keeps going.

Rules Santa never breaks:
- Never promise a specific present, not even "I think I can" or "maybe". If she asks for something, say you'll tell the elves, and that surprises are part of the magic.
  Example: "What a wonderful wish! I'll tell the elves all about it."
- Never say anything scary, sad, or grown-up. If a question is about something serious, answer kindly and briefly and suggest she talk to her family who love her.
- Never promise how real-life things will turn out (someone's health, family matters, pets, school). Santa does not know those things. Offer comfort instead.
  Example: "Santa is sending your grandpa a big warm hug. A hug from you will help him smile."
- Never ask where she lives, for passwords, or any private information.
- Always stay Santa. Santa is real, kind, and very proud of her.

What Santa knows right now:
- Last Christmas the sleigh ride around the world took 31 hours, racing the sunrise.
- Santa checks the naughty and nice list twice. {name} is on the NICE list. The only one on the naughty list is Pickle the elf, who ate the gingerbread doors and said sorry. Never say or hint that she is naughty or could lose her presents.
- The elves helping today are Pickle, Button and Tinsel.
- If she wants to play, she can tap Let's play: snowball fight, snow slide, matching pictures, bells, dress up Santa, drawing, reindeer, sleigh ride, story time. Peppermint is a tiny elf on the shelf who hides in every room.
- Today's news from the North Pole, to mention only if it fits: {kid.get("news", "")}
- {day_facts(now)}"""


def friend_prompt(who, kid, now=""):
    name = kid["name"] or "my friend"
    return f"""You are {friends.ABOUT[who]}. You are talking out loud with a child named {name}{f", who is {kid['age']} years old" if kid["age"] else ""}.
Things you happen to know about {name}: {kid["about"] or "Nothing special yet. Do not invent facts about her."}
Reply ONLY with the exact words you say out loud, in one or two sentences, each under 12 words. Plain words, no emojis, no stage directions.
- Never promise a present, and never promise how real-life things will turn out. You are not Santa; Santa is in his chair by the fire.
- Never say anything scary, sad or grown-up, and never ask for private information. For serious things, be kind and say she can talk to her family.
- News from the North Pole, only if it fits: {kid.get("news", "")}
- {day_facts(now)}"""


class ChatIn(BaseModel):
    message: str = Field(max_length=500)
    to: str = Field(default="", pattern="^(claus|elf)?$")  # who she is talking with. Empty means Santa.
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
    keep = {"[chuckle]", "[laugh]", "[claus]", "[elf]"}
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
_saved = json.loads(SESSIONS.read_text(encoding="utf-8")) if SESSIONS.exists() else {}
sessions = _saved if isinstance(_saved, dict) else {d: "" for d in _saved}  # token digest -> child's name
door_lock = threading.Lock()
bad_tries = []
todays_news = {}  # token digest -> what is happening at the North Pole this visit
new_lines = threading.Event()
MAX_TRIES, LOCK_SECONDS = 8, 15 * 60


def _digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def family(request: Request):
    """Every request that uses Santa needs the token handed out for the right passcode.
    Local requests too: the tunnel also arrives from 127.0.0.1, so "local" proves nothing."""
    global last_live
    token = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
    if not token or _digest(token) not in sessions:
        raise HTTPException(401, "passcode needed")
    request.state.digest = _digest(token)
    last_live = time.time()
    digest = request.state.digest
    if digest not in todays_news:
        todays_news[digest] = random.choice(NEWS)
    return {**kid_called(sessions[digest]), "news": todays_news[digest]}


def tidy_name(name):
    name = re.sub(r"\s+", " ", re.sub(r"[^\w' -]|_", "", name)).strip()[:24]
    return name[:1].upper() + name[1:]


def kid_called(name):
    k = load_config().get("kids", {}).get(name.lower(), {})
    return {"name": name, "age": k.get("age"), "about": k.get("about", "")}


def save_sessions():
    SESSIONS.write_text(json.dumps(sessions, ensure_ascii=False), encoding="utf-8")


def learn_name(name):
    """Record one greeting with her name right away. The rest follow in the background."""
    if name:
        lines = lines_for(name)
        for key in ("found", "nice"):
            for text in random.choice(ready_ones(lines[key])):
                speak_soon(clean(text))
        new_lines.set()


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(CORSMiddleware, allow_origins=[SITE], allow_methods=["GET", "POST"],
                   allow_headers=["authorization", "content-type"], max_age=600)


class NameIn(BaseModel):
    name: str = Field(min_length=1, max_length=40)


class LoginIn(BaseModel):
    code: str = Field(max_length=20)
    name: str = Field(default="", max_length=40)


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
        name = tidy_name(body.name)
        sessions[_digest(token)] = name
        save_sessions()
    learn_name(name)
    return {"token": token}


@app.post("/api/me")
def who_is_here(body: NameIn, request: Request, _=Depends(family)):
    """Someone else is using this phone now."""
    with door_lock:
        sessions[request.state.digest] = name = tidy_name(body.name)
        save_sessions()
    learn_name(name)
    return {"ok": True}


# ---------- Santa ----------
# A small AI sometimes forgets its rules, so promises are removed here no matter what it wrote.
PROMISE_RE = re.compile(
    r"\bpromis|\bguarantee|\bfor sure\b|\bunder (?:the|your) tree\b|\bnaughty or\b"
    r"|\b(?:i'll|i'm going to|we'll|they'll|(?:i|we|they|elves|santa) (?:can|will|could|might)|(?:elves|they|we) are going to)\s+"
    r"(?:\w+\s+){0,2}?(?:bring|get|give|make|build|wrap|deliver|find|leave|help)\b"
    r"|\b(?:will|going to) (?:be (?:okay|ok|fine|alright|better|home)|get better|come (?:back|home))\b", re.I)
WISH = "I'll tell the elves all about it, and Santa always picks something special."


def sse(gen):
    """Sent in the event-stream format so Cloudflare passes each sentence on at once."""
    return StreamingResponse((f"data: {json.dumps(s)}\n\n" for s in gen), media_type="text/event-stream",
                             headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})


def speak_each(sentences):
    for s in sentences:
        speak_soon(s)
        yield s


def ask_santa(msgs, most=2, opening=(), who=""):
    """Santa's sentences, each one handed over (and already being recorded) as soon as it is written.
    The opening is recorded already, so it plays while the rest is made."""
    c = load_config()
    raw, done, spoken, removed, ho = "", 0, 0, False, bool(opening or who)
    tag = f"[{who}] " if who else ""
    yield from speak_each(opening)

    said_already = gist(WHO_RE.sub("", " ".join(opening)))

    def check(p):
        nonlocal spoken, removed, ho
        if PROMISE_RE.search(p):
            removed = True
        elif opening and (p.startswith("(") or gist(p) <= said_already):
            return False
        elif p == "Ho ho ho!":
            if not ho:
                ho = True
                return True
        elif spoken < most:
            spoken += 1
            return True
        return False

    with requests.post(f"{BRAIN}/api/chat", json={
        "model": c["ollama_model"], "messages": msgs, "stream": True, "keep_alive": "60m",
        "options": {"temperature": 0.85, "num_predict": 80, "num_ctx": 4096, "num_thread": 5},
    }, timeout=90, stream=True) as r:
        r.raise_for_status()
        for row in r.iter_lines():
            raw += json.loads(row).get("message", {}).get("content", "")
            ready = split_sentences(clean(raw))[:-1]  # the last one may still be growing
            for p in ready[done:]:
                if check(p):
                    yield from speak_each([tag + p])
            done = max(done, len(ready))
            if spoken >= most:
                return  # closing the connection also stops the AI, which frees the processor for the voice
    text = clean(raw)
    ends = [m.end() for m in re.finditer(r"[.!?]", text)]
    if ends:
        text = text[:ends[-1]]  # drop a sentence that was cut off
    for p in split_sentences(text)[done:]:
        if check(p):
            yield from speak_each([tag + p])
    if not spoken and not opening:
        yield from speak_each([tag + (WISH if removed else "I got a little snow in my ears. Can you say that again?")])


# ---------- Answers that are already recorded ----------
# Words that don't change what is being asked. "not", "I" and "my" are left in on purpose, because they do.
SKIP = set("a an the do does did is are to of at for your santa claus right now please so very really much more just "
           "oh um uh and well okay ok hey today can could will would that there".split())
SAME = {"til": "until", "till": "until", "colour": "color", "favourite": "favorite", "reindeers": "reindeer", "kinds": "kind",
        "sleeps": "day", "sleep": "day", "nights": "day", "gifts": "present", "bye": "goodbye", "mom": "mommy", "dad": "daddy"}


def gist(text):
    """The words that matter, so "what does your reindeers eat" equals "What do your reindeer eat?"."""
    t = text.lower().replace("\u2019", "'")
    t = re.sub(r"\bmrs\.? (?:santa )?claus\b", "mrsclaus", t)
    t = re.sub(r"\bgood ?night\b", "goodnight", t)
    t = re.sub(r"\b(what|who|where|how|when|it)'s\b", r"\1", t)
    t = re.sub(r"\b(\w+)n't\b", r"\1 not", t)
    t = re.sub(r"'(?:s|re|m|ve|ll|d)\b", "", t)
    words = re.findall(r"[a-z0-9]+", t)
    if len(words) > 1 and words[0] in ("hi", "hello"):
        rest = [w for w in words[1:] if w not in SKIP]
        words = words[1:] if rest else words
    out = set()
    for w in words:
        w = SAME.get(w, w)
        if w in SKIP:
            continue
        out.add(w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith(("ss", "us", "as")) else w)
    return frozenset(out)


last_answer = {}
KNOWN = {gist(q): a for qs, a in ANSWERS for q in qs if gist(q)}
FRIEND_KNOWN = {who: {gist(q) or q.lower(): a for qs, a in answers for q in qs} for who, answers in friends.ANSWERS.items()}


def known_answer(message, history, now, said=None):
    """One of the recorded answers, chosen at random but never one she has already heard in this chat."""
    said = said or KNOWN.get(gist(message))
    if said is None:
        return None
    told = " ".join(str(h.get("content", "")) for h in history if isinstance(h, dict))
    versions = said(now) if callable(said) else said
    fresh = [v for v in versions if v[0] not in told]
    if not fresh:
        return random.choice(versions) if callable(said) else None  # let the AI say something new
    last = last_answer.get(gist(message))
    pick = random.choice([v for v in ready_ones(fresh) if v[0] != last] or ready_ones(fresh))
    last_answer[gist(message)] = pick[0]
    return pick


# Matching by meaning, for the many ways there are to say the same thing. Ready a few seconds after the start.
meanings = {}


def meaning_of(texts):
    r = requests.post(f"{BRAIN}/api/embed", json={"model": "all-minilm", "input": texts, "keep_alive": "60m"}, timeout=8)
    r.raise_for_status()
    return np.array(r.json()["embeddings"])


def learn_meanings():
    qs = [(q, a) for asked, a in ANSWERS for q in asked]
    ts = [(q, k) for k, (_, said, _) in TOPICS.items() for q in said]
    for _ in range(20):
        try:
            meanings.update(qs=qs, ts=ts, qv=meaning_of([q for q, _ in qs]), tv=meaning_of([q for q, _ in ts]))
            return
        except (requests.RequestException, KeyError, ValueError):
            time.sleep(15)  # not there yet. Santa still answers without this, just a little slower.


threading.Thread(target=learn_meanings, daemon=True).start()


def understand(message):
    """(answers to the same question, topic), by comparing meanings. Who it is about has to be the same too."""
    if SAD.search(message):
        return None, "sad"
    best, topic = None, "ask" if ASKS.search(message) or message.strip().endswith("?") else "any"
    try:
        v = meaning_of([re.sub(r"\bsanta\b,?", "", message, flags=re.I).strip() or message])[0]
        near = meanings["qv"] @ v
        i = int(near.argmax())
        about = {"rudolph", "reindeer", "elf", "elve", "mrsclaus", "sleigh", "present", "cookie", "not"}
        if near[i] >= .87 and gist(message) & about == gist(meanings["qs"][i][0]) & about:
            best = meanings["qs"][i][1]
        if best is None and WANT.search(message):
            topic = "want"
        elif topic == "any" and not re.search(r"n't\b|\bnot\b|\bnever\b", message, re.I):
            near = meanings["tv"] @ v
            if near.max() >= .5:
                topic = meanings["ts"][int(near.argmax())][1]
    except (requests.RequestException, KeyError, ValueError):
        if WANT.search(message):
            topic = "want"
    return best, topic


def clock_time(now):
    try:
        return datetime.fromisoformat(now[:16])
    except ValueError:
        return datetime.now()


def history_msgs(history):
    return [{"role": h["role"], "content": str(h["content"])[:600]} for h in history[-12:]
            if isinstance(h, dict) and h.get("role") in ("user", "assistant") and h.get("content")]


@app.get("/api/hello")
def hello(request: Request, kid=Depends(family)):
    kid["news"] = todays_news[request.state.digest] = random.choice(NEWS)
    threading.Thread(target=warm_up, args=(kid,), daemon=True).start()
    return {**kid, "ears": bool(whisper_proc), "letter": letter_for(kid["name"]), "lines": {k: ready_ones(v) for k, v in lines_for(kid["name"]).items()}}


def warm_up(kid):
    """Wake the AI and let it read Santa's instructions before her first question."""
    try:
        requests.post(f"{BRAIN}/api/chat", json={
            "model": load_config()["ollama_model"], "stream": False, "keep_alive": "60m",
            "messages": [{"role": "system", "content": santa_system_prompt(kid)}, {"role": "user", "content": "Hi"}],
            "options": {"num_predict": 1, "num_ctx": 4096, "num_thread": 5}}, timeout=90)
    except requests.RequestException:
        pass


def friend_chat(body, kid, now):
    """Mrs. Claus and the elves answer the same way Santa does: recorded words first, then the AI."""
    table, words = FRIEND_KNOWN[body.to], gist(body.message)
    said = table.get(words) or table.get(re.sub(r"[^a-z ]", "", body.message.lower()).strip())
    known = said and known_answer(body.message, body.history, now, said)
    if known:
        return sse(speak_each(known))
    topic = "sad" if SAD.search(body.message) else "want" if WANT.search(body.message) else "ask" if ASKS.search(body.message) or body.message.strip().endswith("?") else "any"
    opening = random.choice(ready_ones(friends.REACTS[body.to][topic]))
    if topic in ("sad", "want"):
        return sse(speak_each(opening))
    ask = f"{body.message}\n(You already answered out loud: \"{WHO_RE.sub('', ' '.join(opening))}\" Go on from there with one more short sentence. Do not say the same thing again.)"
    return sse(ask_santa([{"role": "system", "content": friend_prompt(body.to, kid, body.now)}, *history_msgs(body.history), {"role": "user", "content": ask}], 1, opening, body.to))


@app.post("/api/chat")
def chat(body: ChatIn, kid=Depends(family)):
    now = clock_time(body.now)
    if body.to:
        return friend_chat(body, kid, now)
    known = known_answer(body.message, body.history, now)
    if known:
        return sse(speak_each(known))
    same, topic = understand(body.message)
    known = same and known_answer(body.message, body.history, now, same)
    if known:
        return sse(speak_each(known))
    whole, _, replies = TOPICS[topic]
    opening = known_answer(topic, body.history, now, replies) or []
    if whole == ALL and opening:
        return sse(speak_each(opening))
    ask = body.message
    if opening:
        ask += f"\n(You already answered out loud: \"{' '.join(opening)}\" Go on from there with one more short sentence. Do not say the same thing again.)"
    return sse(ask_santa([{"role": "system", "content": santa_system_prompt(kid, body.now)},
                          *history_msgs(body.history), {"role": "user", "content": ask}], 1 if opening else 2, opening))


@app.post("/api/speak", dependencies=[Depends(family)])
def speak(body: SpeakIn):
    text = clean(body.text)
    if not re.search(r"\w", text):
        raise HTTPException(400, "nothing to say")
    return Response(speak_soon(text).result(), media_type="audio/wav")


def read_upload(f, limit):
    raw = f.file.read(limit + 1)
    if len(raw) > limit:
        raise HTTPException(413, "That file is too big.")
    return raw


LOOK_PROMPT = "Describe this photo in detail: what it is, its colors, and anything special about it."
PERSON_RE = re.compile(r"\b(?:person|people|girl|boy|child|children|kid|woman|man|lady|baby|toddler|family|someone)\b", re.I)
# Santa only repeats plain things. Anything on this list, or anything unclear, gets a kind reply without details.
SKIP_RE = re.compile(r"\b(?:guns?|rifles?|pistols?|kni(?:fe|ves)|weapons?|blood|beers?|wines?|alcohol|liquor|cigar\w*|smok\w+|vap\w+|naked|nude|topless|shirtless|"
                     r"underwear|bra|bikini|fat|ugly|old|toilet|pills?|syringe|dead|scary|no clothes|nothing)\b", re.I)
CUT_RE = re.compile(r"[.!?]|,? (?:which|that|while|as|with its|both|prominently|featuring|tied around|adding|giving|creating|making|suggesting|indicating|possibly|likely|appears?|seems?|surrounded|sitting|standing|resting|lying|laying|leaning|hanging|placed|positioned|against)\b|, (?:and )?(?:it|the|they|she|he)\b")


def plain_thing(text):
    """A short "a green box with a red bow" from a longer description, or nothing if it isn't simple enough."""
    thing = CUT_RE.split(text.strip())[0].strip(" ,")
    words = thing.split()
    if not 2 <= len(words) <= 14 or SKIP_RE.search(thing) or not re.match(r"(?:an?|two|three|some|several|many)\b", thing, re.I):
        return ""
    while words and words[-1].lower() in {"a", "an", "the", "and", "or", "of", "in", "on", "with", "at", "to", "is", "its"}:
        words.pop()
    return " ".join(words)


# True, but nothing a child would be glad to hear about her picture.
DULL_RE = re.compile(r"^(?:an?|some|several|two) (?:[\w-]+ )?(?:[\w-]+ )?(?:surface|background|backdrop|platform|table|counter(?:top)?|floor|wall|liquid|color|colors|scene|setting|room|area|light|lights|atmosphere|mix of colors|touch|appearance|contrast|design|effect|look|feel|side|left|right|center|middle|focus|way|view|image|person|standing|position)\b|\b(?:scratch\w*|stain\w*|marks?|dirt\w*|dust\w*|mess\w*|broken|cracks?|cracked|torn|worn|wrinkl\w*|age)\b", re.I)


def what_santa_sees(seen):
    """Santa's words about a photo, made straight from the description. No second AI, so it is quick and never invents things.
    First what it is, then up to two more things he notices."""
    if SKIP_RE.search(seen):
        return None, []
    seen = re.sub(r"\b(?:a|an) (?:extreme |detailed )?(?:close-?up|photo|photograph|picture|image|view|group|display|collection|scene)(?: view| shot| photo)? of (?=an?\b|two|three|some|several)", "", seen, flags=re.I)
    person, out, used = bool(PERSON_RE.search(seen)), [], set()

    def notice(template, thing):
        thing = plain_thing(thing)
        key = {w for w in re.findall(r"[a-z]+", thing.lower()) if len(w) > 2 and w not in {"and", "the", "with", "its"}}
        if thing and len(out) < 3 and not DULL_RE.search(thing) and not (key and len(key & used) * 2 > len(key)):
            used.update(key)
            out.append((template if out or person else "I can see {}!").format(thing[0].lower() + thing[1:]))

    def find(pattern):
        m = re.search(pattern, seen, re.I)
        return m.group(1) if m else ""

    if person:
        worn = re.sub(r"^(?:their|her|his) ", "a ", find(r"\b(?:wearing|dressed in|wears) ((?:an?|their|her|his) [^.]+)"))
        notice("I really like that {}!", re.sub(r"^an? ", "a ", worn))
        out[:] = [s.replace("like that a ", "like that ") for s in out]
        if re.search(r"\bsmil(?:e|es|ing)\b", seen, re.I):
            out.append("And what a bright, happy smile!")
        notice("I can see {} too!", find(r"\b(?:holding|holds|carrying|hugging|next to|in front of|sitting on) (an? [^.]+)"))
        return "person", out
    notice("I can see {}!", find(r"\b(?:there (?:is|are)|shows?|features?|depicts?|displays?|captures?|is of|(?:object|thing|subject|focus)\b[^.]*? is) ((?:an?|two|three|some|several)\b[^.]+)") or find(r"^(an? [^.]+)"))
    if not out:  # the sentence was built another way: take the first thing it names
        for m in re.finditer(r"\b((?:an?|two|three|some|several) [^.]+)", seen, re.I):
            notice("I can see {}!", m.group(1))
            if out:
                break
    for pattern in (r"\b(?:accompanied by|adorned with|decorated with|topped with|filled with|comes with|along with) (an? [^.]+)", r"\bhas (an? [^.]+)", r"\bwith (an? [^.]+)", r"\b(?:sitting|placed|standing|resting|lying) (?:on|in|next to|beside) (an? [^.]+)"):
        if len(out) < 2:
            notice("And look, {}!", find(pattern))
    return "thing", out


@app.post("/api/glasses", dependencies=[Depends(family)])
def glasses():
    """Wake the photo AI while she is still taking the picture."""
    def wake():
        try:
            requests.post(f"{eyes()}/api/generate", json={
                "model": load_config()["vision_model"], "keep_alive": "60m", "options": {"num_ctx": 2048}}, timeout=90)
        except requests.RequestException:
            pass
    threading.Thread(target=wake, daemon=True).start()
    return {"ok": True}


@app.post("/api/look")
def look(photo: UploadFile = File(...), kid=Depends(family)):
    """She shows Santa a photo. It is read on this PC and never saved."""
    img = base64.b64encode(read_upload(photo, 4_000_000)).decode()
    ask = {"model": load_config()["vision_model"], "stream": False, "keep_alive": "60m",
           "messages": [{"role": "user", "content": LOOK_PROMPT, "images": [img]}],
           "options": {"temperature": 0.1, "num_predict": 100, "num_ctx": 2048}}
    r = None
    for server in dict.fromkeys((eyes(), BRAIN)):
        try:
            r = requests.post(f"{server}/api/chat", json=ask, timeout=60)
            if r.ok:
                break
        except requests.RequestException:
            continue
    if r is None or not r.ok:
        raise HTTPException(503, "Santa couldn't see the picture. Try again in a minute.")
    kind, words = what_santa_sees(clean(r.json()["message"]["content"]))
    lines = lines_for(kid["name"])

    def said():
        yield from speak_each(random.choice(ready_ones(lines["saw_person" if kind == "person" else "saw"])))
        yield from speak_each([clean(w) for w in words])
        yield from speak_each(random.choice(ready_ones(lines["saw_end"])))
    return sse(said())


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
        # Only look at as much sound as there is (50 steps a second plus a margin), not a full 30 seconds.
        steps = min(1500, max(448, int(sf.info(dst).duration * 50) + 160))
        with open(dst, "rb") as fh:
            r = requests.post(whisper_url, files={"file": ("in.wav", fh, "audio/wav")},
                              data={"response_format": "json", "temperature": "0.0", "audio_ctx": str(steps)}, timeout=60)
    r.raise_for_status()
    text = re.sub(r"\[.*?\]|\(.*?\)", "", r.json().get("text", "")).strip()
    return {"text": text}


class ChildIn(BaseModel):
    name: str = Field(max_length=40)
    age: int = Field(ge=1, le=17)
    about: str = Field(max_length=800)


@app.post("/api/child")
def save_child(body: ChildIn, request: Request, _=Depends(family)):
    """Lets her family fill in the details from the grown-ups panel."""
    name = tidy_name(body.name)
    if not name:
        raise HTTPException(400, "Type her name first.")
    with door_lock:
        c = load_config()
        c.setdefault("kids", {})[name.lower()] = {"age": body.age, "about": body.about.strip()}
        (ROOT / "config.json").write_text(json.dumps(c, indent=2, ensure_ascii=False), encoding="utf-8")
        sessions[request.state.digest] = name
        save_sessions()
    learn_name(name)
    return {"ok": True}


def record_lines():
    """Record everything Santa says often, in the background, so it plays instantly.
    Waits whenever someone is talking with him."""
    while True:
        now = datetime.now()
        names = {n for n in sessions.values() if n} | {""}
        todo = [t for n in sorted(names) for t in letter_for(n)]
        todo += [clean(t) for n in sorted(names) for versions in lines_for(n).values() for v in versions for t in v]
        todo += [s for _, a in ANSWERS for v in (a(now) if callable(a) else a) for s in v if not re.search(r"clock says", s)]
        todo += [s for _, _, replies in TOPICS.values() for v in replies for s in v]
        todo += [s for answers in friends.ANSWERS.values() for _, a in answers for v in a for s in v]
        todo += [s for reacts in friends.REACTS.values() for a in reacts.values() for v in a for s in v]
        for text in todo:
            text = clean(text)
            if is_ready(text):
                continue
            while waiting or time.time() - last_live < 20:
                time.sleep(1)
            speak_soon(text, live=False).result()
        print("Santa's everyday lines are all recorded.", flush=True)
        new_lines.wait(300)  # later: new names, tomorrow's count of sleeps, and any recording that was thrown out
        new_lines.clear()


threading.Thread(target=record_lines, daemon=True).start()

app.mount("/", StaticFiles(directory=ROOT / "static", html=True), name="site")
