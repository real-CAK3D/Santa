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
2. Type her name and the family passcode. The phone remembers both, and Santa greets her by name.
   If he says the name wrong, spell it the way it sounds.
3. iPhone: Share, then Add to Home Screen. Android: menu, then Add to Home screen.
4. Press and hold the lock in the corner to add her age and a few things Santa should know.

## Places to play

Tap **Let's play** to open the map. Games earn gold stars, and every 3 stars is a new sticker for her book.

| Place | What she can do |
| --- | --- |
| My Christmas tree | Drag on ornaments, wind on lights, pick the topper. It stays the way she left it |
| Santa's room | Tap everything: the tree, train, cat, presents, clock and more |
| Reindeer | Give each one the snack in its bubble, and dress up a snowman |
| Presents | Put the toy in the picture into the box |
| Sleigh ride | Tap to drop presents down the chimneys |
| Kitchen | Ice cookies with Mrs. Claus |
| Workshop | Watch the elves make presents and load the sleigh |
| Snowballs | Throw snowballs at the elves when they pop up. Sometimes they throw one back |
| Snow slide | Steer the sled to catch treats and hit the jumps |
| Match up | Find the pairs. The pictures change and the rounds grow |
| Bells | Tap the glowing bell to play one of six carols |
| Dress up | Change Santa's hat, glasses, beard, coat and more |
| Draw | Color a picture or make her own. Santa looks at it and hangs it above his fireplace |

Pickle the elf hides in most places. Nobody can lose, and stars, stickers, the tree and her last drawing are saved only on that phone.
The music button turns the carols on or off. The app plays them itself from old songs that belong to everyone.

## Every visit is different

Santa has several versions of nearly everything he says. Her phone remembers which ones she has heard, so he doesn't
repeat himself until she has heard them all. Each visit he also makes a wish, such as feeding the reindeer or finding Pickle.
When she does it she gets 2 stars and a surprise. The North Pole news behind his AI answers changes too.

## Answers

Common questions have ready-made answers in `santa_answers.py`, so Santa replies at once. The AI writes the rest.
Short lines for things she taps are in `santa_lines.py`. After changing either file, restart Santa; he records new lines by himself.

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
