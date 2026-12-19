# Santa 2 You

A 3D room where a child can talk with Santa, show him pictures, decorate his tree and play.
The website is only the room. Santa's ears, brain, eyes and voice all run on your own PC, for free.

| Part | What does it |
| --- | --- |
| Ears | whisper.cpp turns her voice into text |
| Brain | Ollama `llama3.2:3b` writes what Santa says |
| Eyes | Ollama `moondream` describes the photo she shows him |
| Voice | Chatterbox Turbo speaks in Santa's voice, plus a recorded "Ho ho ho" |
| Room | three.js, in `static/` |

## Start Santa

Double-click `Start Santa.cmd`, or run:

```powershell
powershell -ExecutionPolicy Bypass -File G:\santa-workshop\start_santa.ps1
```

Leave that window open and the PC awake. It prints two addresses: one for this PC and one for the family.
Add `-LocalOnly` to keep Santa off the internet. Press Ctrl+C to stop him.

## Put it on a phone

1. Open https://santa2you.vercel.app (Safari on iPhone, Chrome on Android).
2. Type the family passcode once. The phone remembers it.
3. iPhone: Share, then Add to Home Screen. Android: menu, then Add to Home screen.
4. Press and hold the lock in the corner to fill in her name, age and a few things Santa should know.

## Things to tap

Santa, the elves, Rudolph, the fire, the clock, the window (the sleigh flies by), presents, cookies, and the tree.
Tapping the tree hangs an ornament; tapping ornaments plays Jingle Bells. Swipe to look around the room.

## First-time setup on a new PC

1. `uv venv --python 3.11 .venv`, then `uv pip install --python .venv\Scripts\python.exe chatterbox-tts "setuptools<81" fastapi "uvicorn[standard]" python-multipart requests soundfile`
2. `ollama pull llama3.2:3b` and `ollama pull moondream`. Install ffmpeg. Get whisper.cpp's server and a model.
3. Copy `config.example.json` to `config.json`; set the passcode and the whisper paths.
4. Put 10 to 20 seconds of clean speech in `voices\clips\` and run `prep_voice.py`. Only use a voice you have permission to use, or keep it private at home. An optional `voices\hohoho.wav` (24 kHz mono) replaces the generated laugh.
5. Put Cloudflare's `cloudflared.exe` in `tools\`, create a secret gist containing `santa-link.txt`, and put its id in `static\link.js`.

## Safety

- Every request to the PC needs the passcode's token. After 8 wrong guesses, new sign-ins pause for 15 minutes.
- Photos and recordings are used once and not saved. The app does not keep the conversation.
- Santa never promises presents: promises are filtered out after the AI writes its answer.
- `config.json`, `voices/`, `cache/` and `data/` never go on GitHub.
- To sign every phone out, stop Santa, delete `data\sessions.json` and change the passcode.

three.js is MIT licensed; see `static/vendor/three-LICENSE.txt`.
