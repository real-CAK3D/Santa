"""Things Santa says when she taps something. Recorded once, then instant."""

LINES = {
    "hello": ["Ho ho ho!", "Hello {name}! Welcome to my workshop!"],
    "think": ["Hmm, let me think about that."],
    "look": ["Ooh, a picture! Let me put on my glasses."],
    "clock": ["Let me look at my big clock."],
    "trip": ["Last Christmas, my sleigh ride took thirty one hours.",
             "We race the sunrise all the way around the world, so every boy and girl gets a present!"],
    "nice": ["Let me check my list. I always check it twice!",
             "There you are, {name}! Right at the top of the nice list!"],
    "naughty": ["Now, the naughty list. Oh my! It is only Pickle the elf.",
                "He ate all the gingerbread doors. But he said sorry!"],
    "cookie": ["Mmm! Mrs. Claus makes the best cookies in the whole North Pole."],
    "reindeer": ["Rudolph likes you! See how bright his nose is?"],
    "tree": ["What a beautiful tree! You are a wonderful decorator."],
    "present": ["Surprises are the very best part of Christmas!"],
    "fire": ["So warm and cozy. That is how I dry my boots!"],
    "elf": ["My elves are very busy, and a little bit silly."],
    "bye": ["Merry Christmas, {name}! Santa loves talking with you."],
}


def lines_for(name: str) -> dict:
    name = "my friend" if not name or name.startswith("YOUR") else name
    return {k: [s.replace("{name}", name) for s in v] for k, v in LINES.items()}
