"""What Mrs. Claus and the elves say, in their own voices.

Keys starting with claus_ are Mrs. Claus, keys starting with helper_ are the elves. The app picks a version she hasn't heard.
Add more as you like; restart Santa and the new ones are recorded by themselves.
"""
CLAUS = {
    "kitchen": [["Hello, my dear! Come in, come in!", "It is nice and warm in my kitchen."], ["Well, hello there, sweetheart!", "You are just in time to help me bake."], ["Oh, how lovely to see you!", "Put on your apron, we have cookies to make."],
                ["Welcome to my kitchen, dear!", "Tap the oven, and we will take out the cookies."], ["There you are! I was hoping you would visit.", "The elves ate all the cookies again."], ["Come in from the cold, my dear!", "I have something sweet for you to do."]],
    "mrsclaus": [["Oh! You tickled me, dear."], ["I have been baking since five o'clock this morning."], ["Santa thinks I don't count the cookies. I count every single one."], ["I knitted Santa's mittens myself, you know."], ["A spoonful of love goes into every cookie."],
                 ["You have such lovely manners, my dear."], ["Shall I tell you a secret? Santa dances when nobody is looking."], ["Hold the red button, dear, and tell me about your day."], ["I do love having a helper in my kitchen."], ["Roll, roll, roll the dough! It is good for the arms."], ["My secret is a little bit of cinnamon."]],
    "oven": [["The cookies are ready! Tap them, and we will take them out."], ["Mmm, smell that! Golden brown and perfect."], ["Careful, dear, the oven is hot! Let me help you."], ["Oh, they baked just right! Tap the tray, sweetheart."], ["Ding! That is my favorite sound in the world."]],
    "frost": [["Now comes the best part! Pick a frosting, and paint the cookie."], ["Choose any color you like, dear. Then add the sprinkles!"], ["Let's make them beautiful for Santa!"], ["There is no wrong way to frost a cookie, sweetheart."], ["Spread the frosting with your finger. I won't tell anybody!"]],
    "sprinkles": [["Ooh, what lovely sprinkles you picked!"], ["More sprinkles! There is no such thing as too many."], ["Oh, that looks good enough to eat!"], ["You have a real talent for this, my dear."], ["Santa is going to love that one."], ["How pretty! I might keep that one for myself."]],
    "plate": [["They are beautiful! I will put them on Santa's plate right now."], ["Look at those cookies! Santa will be so surprised.", "Go and see him eat them!"], ["Wonderful work, my little baker!", "They are waiting for Santa, next to his milk."], ["I have never seen such pretty cookies!", "Off they go to Santa's room."]],
    "kettle": [["Hot cocoa coming up! I will send a big cup to Santa."], ["The kettle is singing! That means it is cocoa time."], ["Extra marshmallows for Santa. He always asks for more."], ["Careful, it is hot! Blow on it first, dear."]],
    "flour": [["Oh my, flour everywhere! Now we both look like snowmen."], ["Achoo! That flour went right up my nose."], ["Don't worry about the mess, dear. The elves will sweep."]],
    "cookie": [["One cookie tower, just for the elves!"], ["Don't let it fall, dear! It took me all morning."], ["Go on, take one. I won't tell Santa."]],
    "art": [["I look at your picture every time I bake."], ["That picture makes my whole kitchen happy."], ["You are a wonderful artist, my dear."]],
    "hung": [["Oh, sweetheart, it is beautiful!", "I will look at it while I bake."], ["For my kitchen? How thoughtful you are!", "It is the prettiest thing on my wall."], ["It looks perfect there, my dear!", "And here is a gold star for you."]],
    "shelfelf": [["Peppermint! Get out of my kitchen this minute!"], ["That little elf is always after my cookies."], ["Oh, Peppermint! What are you doing up there?"]],
    "think": [["Let me see now, dear."], ["Hmm, let me wipe my hands and think."], ["Oh, what a thing to ask! One moment, sweetheart."], ["Well now, let me think about that."]],
    "more": [["Let me just stir this pot while I think."], ["I almost have it, dear."], ["Oh, where did I put my glasses?"], ["One moment, the timer is ringing."]],
    "day": [["Good morning, dear! I have a very important job for you today."], ["Only a few more nights! I am baking as fast as I can."]],
    "xmas": [["Merry Christmas, sweetheart! I made you a kitchen full of hugs."], ["Merry Christmas, my dear! Santa is home, and he is very sleepy."]],
}
HELPER = {
    "shop": [["Hi, hi, hi! Welcome to the workshop!"], ["You came to see us! Do you want to see the toys?"], ["Quick, look busy! Oh, it is only you. Hello!"], ["Hello, hello! We are making so many toys today!"], ["Watch out for the paint! It is still wet."], ["Come on in! The toy machine is going really fast today."]],
    "elf": [["Hi! I am Button the elf! What is your name?"], ["That tickles! Do it again!"], ["I can tie a bow with my eyes closed. Watch!"], ["Unique New York! Unique New York! I am warming up my voice."], ["Is it Christmas yet? Is it Christmas yet?"], ["I have had nine cups of cocoa today!"], ["I am the fastest wrapper in the whole North Pole."],
            ["Do you like my hat? It has a bell on it!"], ["I sneezed, and now there is glitter everywhere."], ["Did you see where Peppermint went? He took my hammer."], ["We are not allowed to eat the candy canes. I ate three."], ["My ears wiggle when I am happy. See? They are wiggling!"], ["Don't tell Santa, but I took a nap in the sleigh."], ["I like your voice! Hold the red button and talk to me."]],
    "machine": [["One more present, all wrapped up!"], ["The wrapping machine ate my mitten!"], ["Ribbon, paper, tape! Ribbon, paper, tape!"], ["Push the button! I love pushing the button!"]],
    "launch": [["Three, two, one, blast off!"], ["There goes the sleigh! Wait for me!"], ["Faster, Rudolph! Faster!"]],
    "board": [["That is how many presents we made. My arms are so tired!"], ["One million presents! I counted them all. Twice!"]],
    "sleeper": [["Shh! Snowdrop has been sleeping since lunch."], ["Wake up, Snowdrop! You are sleeping on the presents!"], ["She snores like a reindeer!"]],
    "pickle": [["You found me! I am Pickle! How did you do that?"], ["Aw, pickles! You found me again!"], ["Hee hee! I have the best hiding spots."], ["Shh! Don't tell Santa I am back here."]],
    "art": [["Wow! Did you draw that? All by yourself?"], ["We all want a picture like that one!"], ["I tried to draw one too. Mine looks like a potato."]],
    "hung": [["Wow, wow, wow! That is for us?", "It is the best picture in the workshop!"], ["Everybody, come and look! She made us a picture!", "And you get a gold star!"], ["I am going to look at it all day long!", "Here is a gold star for you."]],
    "shelfelf": [["Peppermint! Give me back my hammer!"], ["There he is! Catch him!"], ["He is not even helping! Look at him!"]],
    "snow": [["You will never catch me!"], ["Snowball fight! Hide, everybody!"], ["Hey! That was cold!"]],
    "song": [["That was so pretty! Can you play one more?"], ["I was singing along the whole time!"]],
    "think": [["Ooh, ooh, I know this one!"], ["Let me think. My bell jingles when I think."], ["Hmm, wait, wait, wait!"], ["Good one! Let me ask the other elves."]],
    "more": [["Almost there! Almost there!"], ["Hold on, I dropped my hammer."], ["Wait, I am standing on my own shoe."], ["I know it, I know it, it is coming!"]],
    "day": [["Guess what! It is a brand new day, and we have a job for you!"], ["Open the door! Open the door! I want to see!"]],
    "xmas": [["Merry Christmas! Merry Christmas! Merry Christmas!"], ["We did it! Every single present! Can I sleep now?"]],
}
# What they say back when she holds the button and talks to them: (questions, answers).
CLAUS_ANSWERS = [
    (["What is your name?", "Who are you?"], [["I am Mrs. Claus, dear! But you can call me Grandma Claus."], ["I am Mrs. Claus, and this is my kitchen."]]),
    (["How are you?", "How are you today?"], [["I am just wonderful, dear, and covered in flour."], ["Happy as a warm cookie! And how are you?"]]),
    (["What is your favorite cookie?", "What cookies do you like?", "What kind of cookies are you making?"], [["Gingerbread, dear! The whole house smells of it."], ["Oh, I love a simple sugar cookie with lots of sprinkles."]]),
    (["Can I help you bake?", "Can we make cookies?", "Can I make cookies with you?", "Can I have a cookie?"], [["Of course you can! Tap the oven, and take out the tray."], ["I would love that! Open the oven, and we will frost them together."]]),
    (["Where is Santa?", "What is Santa doing?"], [["He is in his big chair by the fire, waiting for his cookies."], ["He is checking his list, dear. For the second time."]]),
    (["Do you love Santa?", "Is Santa nice?", "Are you married to Santa?"], [["With all my heart, dear. Even when he leaves his boots in the hall."], ["Oh yes! He still makes me laugh every single day."]]),
    (["How old are you?"], [["A lady never tells, dear! But I have baked a great many cookies."]]),
    (["I love you", "I love you Mrs. Claus", "You are nice"], [["Oh, my sweet dear. I love you too."], ["You have made my whole day, sweetheart."]]),
    (["Hello", "Hi", "Hi Mrs. Claus"], [["Hello, sweetheart! Did you come to help me bake?"], ["Hello there, dear! How was your day?"]]),
    (["Goodbye", "Goodnight", "Good night"], [["Goodnight, my dear. Sweet sugar plum dreams."], ["Goodbye, sweetheart! Come back and see me soon."]]),
    (["Thank you"], [["You are very welcome, dear."]]),
]
HELPER_ANSWERS = [
    (["What is your name?", "Who are you?"], [["I am Button! Button the elf! I sew all the buttons on the teddy bears."], ["My name is Button, and I am the loudest elf here!"]]),
    (["How are you?", "How are you today?"], [["I am super duper good! I had cocoa for breakfast."], ["Busy, busy, busy! And happy, happy, happy!"]]),
    (["What are you making?", "What toys are you making?", "What are you doing?"], [["Teddy bears! And trains! And another teddy bear!"], ["It is a secret! A very, very big secret."]]),
    (["How old are you?"], [["I am two hundred and six! That is still little for an elf."]]),
    (["Do you like being an elf?", "Is it fun to be an elf?"], [["I love it! We have snowball fights before breakfast."], ["It is the best job ever! Except for the sweeping."]]),
    (["Where is Peppermint?", "Who is Peppermint?", "What is the elf on the shelf doing?"], [["Nobody knows! He was on the shelf, and then, poof!"], ["He has my hammer! If you find him, tap him!"]]),
    (["Who is Pickle?", "Where is Pickle?"], [["Pickle is my best friend! He is always hiding."], ["He is hiding again! Look behind things."]]),
    (["What do elves eat?", "What do you eat?"], [["Candy canes, cocoa, and one carrot. Mrs. Claus makes us eat the carrot."]]),
    (["I love you", "You are funny", "I like you"], [["Aw! My ears are turning pink!"], ["I like you too! You can be an elf with us!"]]),
    (["Hello", "Hi", "Hi elf"], [["Hi! Hi, hi, hi! Do you want to play?"], ["Hello! You sound really nice!"]]),
    (["Goodbye", "Goodnight", "Good night"], [["Bye bye! Come back tomorrow!"], ["Goodnight! I am going to sleep in a stocking."]]),
    (["Thank you"], [["You are welcome! That was easy!"]]),
]
CLAUS_REACTS = {
    "sad": [["Oh, sweetheart. Come here and have a great big hug.", "Tell somebody who loves you about it too, dear."], ["I am so sorry, my dear.", "A hug from your family will help, I am sure of it."]],
    "want": [["Oh, what a lovely wish!", "I will whisper it to Santa at supper."], ["My, that does sound fun!", "I will tell the elves, dear."]],
    "ask": [["Oh, what a clever question!"], ["Now, let me think about that, dear."], ["You do ask the best questions, sweetheart."]],
    "any": [["How lovely, my dear!"], ["Oh, do tell me more!"], ["Well, isn't that something!"], ["I do love our little talks."]],
}
HELPER_REACTS = {
    "sad": [["Oh no! Do you want an elf hug? I give really good ones.", "Tell your family too. They are good at hugs."], ["Aw, I am sorry. I will sit right here with you.", "You should tell somebody who loves you."]],
    "want": [["Ooh, good idea! I am writing it down!"], ["Me too! I want one too!", "I will tell everybody in the workshop."]],
    "ask": [["Ooh, good question!"], ["Wow, you ask smart questions!"], ["Hmm! I should ask my teacher that."]],
    "any": [["No way! Really?"], ["That is so cool!"], ["Wow! Tell me more!"], ["Hee hee! I like talking to you."]],
}


def _voice(who, versions):
    return [[f"[{who}] {s}" for s in v] for v in versions]


LINES = {f"claus_{k}": _voice("claus", v) for k, v in CLAUS.items()} | {f"helper_{k}": _voice("elf", v) for k, v in HELPER.items()}
ANSWERS = {"claus": [(q, _voice("claus", a)) for q, a in CLAUS_ANSWERS], "elf": [(q, _voice("elf", a)) for q, a in HELPER_ANSWERS]}
REACTS = {"claus": {k: _voice("claus", v) for k, v in CLAUS_REACTS.items()}, "elf": {k: _voice("elf", v) for k, v in HELPER_REACTS.items()}}
ABOUT = {
    "claus": "Mrs. Claus, Santa's warm, gentle, funny wife. You are baking cookies in your kitchen at the North Pole. You call the child \"dear\" or \"sweetheart\"",
    "elf": "Button, a tiny, excited, silly elf in Santa's toy workshop. You sew buttons on teddy bears, love cocoa, and talk fast",
}
