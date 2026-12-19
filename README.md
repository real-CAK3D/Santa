# Santa's Workshop 🎅

A talking Santa that runs entirely on this PC, free:
- **Ears:** whisper.cpp (`G:\Releases\Larder\nukebox\whisper`) turns her voice into text.
- **Brain:** Ollama `llama3.2:3b` writes Santa's reply (kind, short, never promises a present).
- **Voice:** Chatterbox Turbo speaks it in the cloned Santa voice.

## 1. Give Santa his voice (once)
1. Put Santa clips in `voices\clips\` (WAV/MP3/MP4 etc.). Aim for **10-20 seconds of only Santa talking**: no music, no other people. Longer than 5 seconds is required.
2. Run:
   ```powershell
   G:\santa-workshop\.venv\Scripts\python.exe G:\santa-workshop\prep_voice.py
   ```
   It creates `voices\santa.wav`. Change clips? Run it again and empty `cache\`.

## 2. Tell Santa about her
Copy `config.example.json` to `config.json` (it stays off GitHub) and edit: `child_name`, `child_age`, and `about_child` (favorite toy, pet, best friend, something she's proud of).
Changes take effect on her next question; no restart needed.

## 3. Start it
```powershell
G:\santa-workshop\start_santa.ps1
```
Wait about 30 seconds for "Uvicorn running", then open **http://localhost:8765** in Chrome or Edge. Allow the microphone.

## Using it
- She **holds the big red button** (or the space bar), talks, and lets go.
- **⚙ Grown-up controls** (bottom right):
  - *Ask Santa*: you type, the AI answers in Santa's voice.
  - *Santa says exactly this*: Santa speaks your exact words (great for a personal message).
  - *Pre-record greetings*: run this once before she arrives, so "Ho ho ho" lines play instantly and fill the pause while Santa thinks.
- Typed lines can include `[chuckle]` or `[laugh]` for a real Santa laugh.

## Good to know
- On this PC each Santa sentence takes ~5-10 s to voice. The first sentence plays as soon as it's ready while the next ones are made.
- Lines Santa has said before are saved in `cache\` and replay instantly.
- Full-screen the browser (F11) and hide the ⚙ panel for the magic effect.
