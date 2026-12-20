# Santa 2 You

A 3D room where a child can talk with Santa, show him pictures, decorate his tree and play.
The website is only the room. Santa's ears, brain, eyes and voice all run on your own PC, for free.

| Part | What does it |
| --- | --- |
| Ears | whisper.cpp turns her voice into text |
| Brain | Ollama `llama3.2:3b` writes what Santa says |
| Eyes | Ollama `moondream` describes the photo she shows him, on the PC's graphics chip |
| Voice | Chatterbox Turbo speaks in Santa's voice, plus a recorded "Ho ho ho" |
| Room | three.js, in `static/` |
| Friends | Mrs. Claus and the elves have voices of their own: `voices\mrsclaus.wav` and `voices\elf.wav` |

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
3. A card offers to add Santa to the home screen. On Android tap its button. On iPhone it shows what to tap in the Share menu.
   The new app opens already signed in. The card is also behind the lock in the corner.
4. Press and hold the lock in the corner to add her age and a few things Santa should know.

## Places to play

Tap **Let's play** to open the map. Games earn gold stars, and every 3 stars is a new sticker for her book.

| Place | What she can do |
| --- | --- |
| My Christmas tree | Drag on ornaments, wind on lights, pick the topper. It stays the way she left it, until she taps Start over |
| Santa's room | Santa sits in his big chair. Tap the cookies, milk or cocoa and he has some. Her tree stands here, and he keeps on whatever she dressed him in until the app is closed |
| Reindeer | Give each one the snack in its bubble, and dress up a snowman |
| Presents | Put the toy in the picture into the box |
| Sleigh ride | Tap to drop presents down the chimneys |
| Kitchen | Talk with Mrs. Claus. Tap the oven to open it, and again to take the cookies out. The kettle fills Santa's cocoa |
| Frost cookies | Pick a frosting and sprinkles and rub them on. The finished cookies go on Santa's plate |
| Workshop | Talk with the elves while they make presents and load the sleigh |
| Snowballs | Throw snowballs at the elves when they pop up. Sometimes they throw one back |
| Snow slide | Steer the sled to catch treats and hit the jumps |
| Match up | Find the pairs. The pictures change and the rounds grow |
| Bells | Tap the glowing bell to play one of six carols |
| Dress up | Change Santa's hat, glasses, beard, coat and more |
| Draw | Color a picture or make her own. Three can hang at once: by Santa's fireplace, in the kitchen and in the workshop |
| Story time | Santa reads "The Night Before Christmas" (1823). She can keep playing while he reads |

Pickle the elf hides in most places. Peppermint, the elf on the shelf, turns up in 88 spots he shouldn't be (`static/shelf.js`), and the
sticker book remembers where she found him. Nobody can lose, and stars, stickers, the tree and her drawings are saved only on that phone.
The music button turns the carols on or off. The app plays them itself from old songs that belong to everyone.

## The last five days

The green button counts the nights. From December 20 a new door opens each day, with one job behind it: decorate the tree,
frost cookies, feed the reindeer, pack presents, and the Christmas Eve story. Each finished job lights a candle over the fireplace.
On Christmas morning there is a present on Santa's lap, with a bell and a letter from the family that Santa reads aloud.
The letter is `data\letter.txt`: the first line is the greeting, the last is who it is from, and `{name}` becomes her name. Change it any time.
If Santa says a word wrong, add it to `say_as` in `config.json` with a spelling that sounds right. The screen still shows the real word.
Then delete its old recording from `cache\` and restart Santa. A missed door can still be opened later.

## Every visit is different

Santa has several versions of nearly everything he says. Her phone remembers which ones she has heard, so he doesn't
repeat himself until she has heard them all. Each visit he also makes a wish, such as feeding the reindeer or finding Pickle.
When she does it she gets 2 stars and a surprise. The North Pole news behind his AI answers changes too.

## Answers

Common questions have ready-made answers in `santa_answers.py`, so Santa replies at once.
For anything else he first says a recorded line that fits the topic (`santa_reacts.py`), and the AI adds a sentence while he speaks.
Sad news always gets a recorded hug and never an AI answer.
Short lines for things she taps are in `santa_lines.py`. Everything Mrs. Claus and the elves say is in `friends.py`. After changing any of them, restart Santa; he records new lines by himself.

## First-time setup on a new PC

1. `uv venv --python 3.11 .venv`, then `uv pip install --python .venv\Scripts\python.exe chatterbox-tts "setuptools<81" fastapi "uvicorn[standard]" python-multipart requests soundfile`
2. `ollama pull llama3.2:3b`, `ollama pull moondream` and `ollama pull all-minilm`. Install ffmpeg. Get whisper.cpp's server and a model.
3. Copy `config.example.json` to `config.json`; set the passcode and the whisper paths.
4. Put 10 to 20 seconds of clean speech in `voices\clips\` and run `prep_voice.py`. Only use a voice you have permission to use, or keep it private at home. `voices\mrsclaus.wav` and `voices\elf.wav` (24 kHz mono, over 5 seconds) are the other two voices. An optional `voices\hohoho.wav` (24 kHz mono) replaces the generated laugh.
5. Put Cloudflare's `cloudflared.exe` in `tools\`, create a secret gist containing `santa-link.txt`, and put its id in `static\link.js`.

## Safety

- Every request to the PC needs the passcode's token. After 8 wrong guesses, new sign-ins pause for 15 minutes.
- Photos and recordings are used once and not saved. The app does not keep the conversation.
- Santa never promises presents: promises are filtered out after the AI writes its answer.
- `config.json`, `voices/`, `cache/` and `data/` never go on GitHub.
- To sign every phone out, stop Santa, delete `data\sessions.json` and change the passcode.

three.js is MIT licensed; see `static/vendor/three-LICENSE.txt`.
