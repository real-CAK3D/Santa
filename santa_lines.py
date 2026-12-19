"""Things Santa says when she taps something. Recorded once, then instant.

Each key has many versions, and each version is a list of sentences. Her phone picks one she
hasn't heard yet. Add as many as you like; {name} becomes her name.
"""
from santa_answers import FILLERS

HO = "Ho ho ho!"

LINES = {
    # ---------- the front door ----------
    "hello": [
        [HO, "Hello! Let me see, who do I have here?"],
        [HO, "Is somebody at my door? Let me see, who could it be?"],
        ["Oh! I hear little footsteps in the snow.", "Now, who do I have here?"],
        [HO, "Come in, come in! Let me find my glasses, so I can see who it is."],
        ["Well, well, well! A visitor!", "Let me take a good look. Who do I have here?"],
        ["Shh, I think I hear someone.", "Who is that at my door?"],
        [HO, "The elves said a special friend was coming. Let me see, who is it?"],
    ],
    "found": [
        ["Ahh, it's {name}!", "Welcome to my workshop! I am so happy you came."],
        ["Ahh, {name}! I was hoping it was you!", "Come and warm up by the fire."],
        ["Oh my, it's {name}!", "You just made my whole day."],
        ["Ahh, I know that face! It's {name}!", "Come in out of the cold, my dear."],
        ["Why, hello there, {name}!", "The elves have been asking about you."],
        ["Ahh, {name}, my good friend!", "We have so much to do today!"],
        ["It's {name}! Hooray!", "Even Rudolph is wiggling his tail."],
    ],
    # ---------- Santa's wish: one little job each visit ----------
    "wish_stable": [
        ["Can you help me today? My reindeer are extra hungry!", "Tap the map, and go feed them."],
        ["Rudolph's tummy is rumbling!", "Will you visit the reindeer and give them a snack?"],
        ["The reindeer need lots of energy to fly.", "Tap the map, and bring them something yummy!"],
    ],
    "wish_pack": [
        ["Can you help me today? We have so many presents to pack!", "Tap the map, and find the presents."],
        ["Oh dear, the elves are falling behind!", "Will you help them pack the toys?"],
        ["Tinsel the elf needs a helper today.", "Tap the map, and help him fill the boxes!"],
    ],
    "wish_ride": [
        ["I need a helper for my sleigh today!", "Tap the map, and come for a sleigh ride."],
        ["It is time to practice for the big night!", "Will you help me drop the presents down the chimneys?"],
        ["The wind is just right for flying!", "Tap the map, and hop in my sleigh."],
    ],
    "wish_kitchen": [
        ["Mrs. Claus could use some help today!", "Tap the map, and go decorate all of her cookies."],
        ["Do you smell that? Fresh cookies!", "Will you put the icing on them for me?"],
        ["Our cookies look so plain today.", "Tap the map, and make them pretty!"],
    ],
    "wish_bigtree": [
        ["Your Christmas tree is waiting for you!", "Tap the map, and hang some ornaments on it."],
        ["I have a little job for you today.", "Will you make your Christmas tree sparkle?"],
        ["The village needs a beautiful tree.", "Tap the map, and decorate it any way you like!"],
    ],
    "wish_pickle": [
        ["Oh no! Pickle the elf is hiding again!", "Can you find him for me?"],
        ["Have you seen Pickle? He is wearing a purple coat.", "Look all around, and tap him when you find him!"],
        ["Pickle wants to play hide and seek today!", "I bet you can find him."],
    ],
    "wish_snow": [
        ["The elves want to have a snowball fight!", "Tap the map, and show them how it is done."],
        ["Pickle says nobody can beat him at snowballs.", "Will you prove him wrong?"],
        ["There is fresh snow outside today!", "Tap the map, and throw some snowballs for me."],
    ],
    "wish_match": [
        ["All my picture cards are mixed up!", "Tap the map, and help me match them."],
        ["Do you have a good memory?", "Come and play my matching game!"],
        ["I keep forgetting where my cards are.", "Will you find all the pairs for me?"],
    ],
    "wish_bells": [
        ["I would love to hear some music today!", "Tap the map, and play my Christmas bells."],
        ["The elf choir needs somebody to play the bells.", "Will you help them?"],
        ["It is much too quiet in here!", "Can you play a song for me?"],
    ],
    "wish_slide": [
        ["The snowy hill is perfect today!", "Tap the map, and take my sled for a ride."],
        ["A little penguin is waiting for you on my sled.", "Will you take him down the hill?"],
        ["Somebody dropped treats all over the hill!", "Tap the map, and slide down to catch them."],
    ],
    "wish_dress": [
        ["I have a party today, and nothing to wear!", "Tap the map, and dress me up."],
        ["I am tired of wearing red every day.", "Will you pick a new outfit for me?"],
        ["Mrs. Claus says I need a new look.", "Can you help me choose?"],
    ],
    "wish_draw": [
        ["The wall above my fireplace looks so empty.", "Will you draw a picture for me?"],
        ["Do you like to color?", "Tap the map, and make me a picture!"],
        ["I have a gold frame, but nothing to put in it.", "Can you draw something for me?"],
    ],
    "granted": [
        [HO, "You did it! That is just what I was wishing for."],
        ["You are the best helper in the whole North Pole!", "Look up, here comes a surprise!"],
        ["Hooray! You made my wish come true!", "Thank you, my dear."],
        ["I knew I could count on you!", "All the elves are cheering!"],
        [HO, "What a wonderful job! This calls for a celebration."],
        ["Well done! Mrs. Claus is clapping her hands.", "You helped Christmas so much today."],
    ],
    # ---------- pictures, the clock and the list ----------
    "look": [
        ["Ooh, a picture! Let me put on my glasses.", "Hold it up nice and high, so I can see every little bit of it."],
        ["A picture for me? How exciting!", "Give me a moment, my glasses are a little bit foggy from the snow."],
        ["Oh, I love pictures! Let me have a good look.", "My old eyes need a moment to see all the colors."],
        ["What do we have here? Let me come closer.", "Hold very still, while I wipe the cookie crumbs off my glasses."],
    ],
    "clock": [
        ["Let me look at my big clock."], ["Listen to my big old clock go tick tock!"], ["Time flies when you are having fun!"],
        ["Is it cookie time yet? Let me check."], ["The elves polished my clock this morning."],
    ],
    "trip": [
        ["Last Christmas, my sleigh ride took thirty one hours.",
         "We race the sunrise all the way around the world, so every boy and girl gets a present!"],
        ["There goes my sleigh! The elves are taking it for a test flight."],
        ["Did you see that? Dasher loves to show off!"],
        ["Up, up and away! They fly right past the moon."],
        ["Quick, make a wish! A flying sleigh is very good luck."],
    ],
    "nice": [
        ["Let me check my list. I always check it twice!", "There you are, {name}!", "Right at the top of the nice list!"],
        ["Now where did I write it down?", "Here it is! {name}, on the nice list!", "With a big gold star beside it."],
        ["Let me unroll my long, long list.", "I see {name}, and I see the word nice!", "I am so proud of you."],
    ],
    "naughty": [
        ["Now, the naughty list. Oh my! It is only Pickle the elf.", "He ate all the gingerbread doors. But he said sorry!"],
        ["Let me see. Pickle again!", "He put jingle bells in my boots. I jingled all day long!"],
        ["Well, it is only Pickle the elf again.", "He painted a snowman green. It was pretty funny!"],
        ["Oh, Pickle! He tied all my mittens together.", "Don't worry, he is helping me untie them."],
    ],
    # ---------- Santa's room ----------
    "cookie": [
        ["Mmm! Mrs. Claus makes the best cookies in the whole North Pole."], ["Yum! Just one more. Don't tell Mrs. Claus!"],
        ["Crunchy, chewy and chocolatey! My favorite."], ["Oops, I have crumbs in my beard again!"],
        ["One for me, and one for Rudolph!"], ["A cookie a day keeps me jolly!"],
    ],
    "reindeer": [
        ["Rudolph likes you! See how bright his nose is?"], ["He is wiggling his ears. That means he is happy!"],
        ["Rudolph can see through the thickest snow!"], ["He has been practicing his landings all week."],
        ["Give him a little scratch behind the antlers. He loves that!"], ["Look at that nose glow! He is so proud of it."],
    ],
    "tree": [
        ["What a beautiful tree! You are a wonderful decorator."], ["Ooh, that one is perfect right there!"],
        ["My tree has never looked so pretty!"], ["So sparkly! I can see my nose in that one."],
        ["Keep going! A tree can never have too many ornaments."], ["I love that color! What a good choice."],
    ],
    "present": [
        ["Surprises are the very best part of Christmas!"], ["Ooh, what is inside? I love to peek!"],
        ["The elves wrapped that one with extra ribbon."], ["Pop! Out comes a toy!"],
        ["I wonder who that one is for!"], ["I never get tired of opening presents."],
    ],
    "fire": [
        ["So warm and cozy. That is how I dry my boots!"], ["Crackle, crackle! What a lovely sound."],
        ["I like to toast marshmallows right here."], ["My toes are nice and warm now."], ["Nothing feels better after a long day in the snow."],
    ],
    "elf": [
        ["My elves are very busy, and a little bit silly."], ["Elves love to dance when they think nobody is looking!"],
        ["That elf can wrap a present in three seconds!"], ["Careful, elves are very ticklish!"],
        ["They have been jumping around all morning."], ["Did you know elves wear bells on their shoes?"],
    ],
    "train": [
        ["All aboard the North Pole express!"], ["Choo choo! Here it comes around the tree!"], ["Next stop, Candy Cane Lane!"],
        ["I drive that train when nobody is watching."], ["It goes around and around all day long!"],
    ],
    "cat": [
        ["That is Mittens. She loves to nap by the fire."], ["Mittens once fell asleep inside my hat!"],
        ["She is purring! That means she likes you."], ["Mittens chases the snowflakes on the window."], ["Shh! She is dreaming about fish."],
    ],
    "nutcracker": [
        ["Left, right, left, right! He guards all the walnuts."], ["What a brave little soldier!"],
        ["He stands up straight all day long."], ["He can crack a walnut with one big bite!"], ["March, march, march! Can you march too?"],
    ],
    "jack": [
        ["Oh! That one gets me every time!"], ["Boing! You made me jump!"], ["He pops up when I least expect it!"],
        ["Surprise! I almost dropped my cookie."], ["Pickle put him there to tickle my funny bone."],
    ],
    "ginger": [
        ["Run, run, as fast as you can! I can't catch him either."], ["Come back here, you silly cookie!"],
        ["He is the fastest cookie in the world!"], ["Mrs. Claus gave him very quick little feet."], ["There he goes again!"],
    ],
    # ---------- the workshop ----------
    "shop": [
        ["Look through the window! My elves are making all the presents."], ["Welcome to my toy factory! Isn't it busy today?"],
        ["Press your nose to the glass, and watch my elves work!"], ["Tap the elves, the machine and the sleigh. See what happens!"],
        ["Hammer, paint and wrap! They never stop."],
    ],
    "machine": [
        ["That is my wrapping machine. In goes a toy, and out comes a present!"], ["Whirr, clank, pop! I love that machine."],
        ["One time, it wrapped my hat by mistake!"], ["The elves built it out of gears and candy canes."],
    ],
    "launch": [
        ["There it goes! My sleigh is ready for Christmas!"], ["Up and away! Hold on to your hats!"],
        ["Look how full it is! The reindeer are so strong."], ["Safe travels, Rudolph!"],
    ],
    "board": [
        ["So many presents! The elves count every single one."], ["Look how high that number is!"],
        ["We need one for every boy and girl."], ["Button does the counting. He never misses one."],
    ],
    "sleeper": [
        ["Wake up, Pickle! There is work to do!"], ["Pickle is sleeping on the job again!"], ["He must be dreaming about gingerbread."],
        ["Shh, he is sleeping. No, wait, wake him up!"], ["That elf can sleep anywhere!"],
    ],
    # ---------- the kitchen ----------
    "kitchen": [
        ["Mmm, smell that! Mrs. Claus is baking cookies. Tap one to decorate it!"],
        ["Welcome to the kitchen! Those cookies need some icing."],
        ["This is the warmest room in the North Pole. Tap a cookie to make it pretty!"],
        ["Mrs. Claus has been baking all morning. Will you help her decorate?"],
    ],
    "mrsclaus": [
        ["That is my dear Mrs. Claus! She is the best baker in the whole North Pole."], ["She is waving at you! Wave back!"],
        ["Mrs. Claus knitted my red mittens."], ["She sings while she bakes. Isn't that lovely?"],
        ["Mrs. Claus says you can come and bake any time."],
    ],
    "oven": [
        ["Careful, it's hot! Look at those golden cookies."], ["Ding! Another batch is ready!"],
        ["Mmm, they smell just like Christmas."], ["They need just one more minute."],
    ],
    "icing": [
        ["What a beautiful cookie! I hope you save that one for me."], ["Sprinkles! I love sprinkles!"],
        ["That one is almost too pretty to eat. Almost!"], ["You could be a baker at the North Pole!"],
        ["Pink, green, blue! What color comes next?"], ["Yum! Can I lick the spoon?"],
    ],
    "kettle": [
        ["The hot cocoa is almost ready!"], ["With extra marshmallows, please!"], ["Listen to it whistle!"], ["Nothing beats cocoa on a snowy day."],
    ],
    "flour": [
        ["Oh my! Now there is flour in my beard."], ["Achoo! It looks like it is snowing in here!"],
        ["Poof! Good thing my beard is already white."], ["Button, did you sneeze in the flour again?"],
    ],
    # ---------- the reindeer ----------
    "stable": [
        ["My reindeer are hungry! Look in the bubble, and drag them the snack they want."],
        ["Welcome to the stable! Each bubble shows you what they would like to eat."],
        ["It is snack time! Can you find the right food for each reindeer?"],
        ["Look who came to see you! Dasher, Rudolph and Dancer are ready for lunch."],
    ],
    "fed": [
        ["Yum yum! They love it when you feed them."], ["Munch, munch, munch! What a hungry reindeer!"],
        ["That was just what he wanted!"], ["Crunchy! Now he can fly even higher."],
        ["You are so good with animals."], ["Look, you got a happy wiggle!"],
    ],
    "deer": [
        ["They love it when you pet them."], ["So soft and fluffy!"], ["I think you made a new friend."], ["That tickles! Look at those ears."],
    ],
    "snowman": [
        ["Let's build a snowman! Keep tapping, and dress him up."], ["He needs a nose! And maybe a hat."],
        ["My, what a handsome snowman!"], ["Brr! I hope he is not cold."], ["Look at him! He looks just like my cousin."],
    ],
    # ---------- packing presents ----------
    "pack": [
        ["Can you help my elves? Look at the picture, and put that toy in the box!"],
        ["Tinsel has a long list today. Find the toy he is thinking of!"],
        ["Look in the bubble! Which toy goes in the box?"],
        ["Every present needs the right toy. I know you can do it!"],
    ],
    "packed": [
        ["Perfect! Someone will be so happy on Christmas morning."], ["All wrapped up with a bow!"], ["That is the one! Well done."],
        ["You are faster than an elf!"], ["What a neat and tidy present!"], ["Into the sleigh it goes!"],
    ],
    # ---------- the sleigh ride ----------
    "ride": [
        ["Hold on tight! Tap to drop the presents down the chimneys!"], ["Up, up and away! Look for the golden arrows, and tap!"],
        ["Here we go! Let's give every house a present."], ["Can you feel the wind? Tap when you see a chimney!"],
    ],
    "delivered": [
        ["Right down the chimney! You are a wonderful helper."], ["Wow, what a great shot!"], ["Look, the lights came on!"],
        ["Another happy house!"], ["Swoosh! Straight down the chimney!"], ["Merry Christmas, everyone!"],
    ],
    # ---------- her tree ----------
    "bigtree": [
        ["This Christmas tree is all yours! Drag the ornaments on, and tap the lights."],
        ["Here is your very own tree! What will you put on it today?"],
        ["The whole village came to see your tree! Let's make it shine."],
        ["Ornaments, lights, and something for the top. It is all up to you!"],
    ],
    "reel": [
        ["Ooh, look at those lights sparkle!"], ["Around and around the tree they go!"], ["So bright! They can see it from the moon."],
        ["Twinkle, twinkle! How pretty."], ["More lights! I love more lights."],
    ],
    "topper": [
        ["Perfect! Every tree needs something special on top."], ["Ooh, I like that one!"], ["Way up high! How did you reach it?"],
        ["That looks so beautiful up there!"], ["Hmm, very fancy! What a good choice."],
    ],
    "treedone": [
        [HO, "That is the prettiest Christmas tree I have ever seen!"],
        ["Oh my goodness! Look at it glow!", "You should be so proud."],
        ["Everybody, come and see!", "What a magical Christmas tree!"],
    ],
    # ---------- her drawings ----------
    "draw": [
        ["Will you draw a picture for me?", "I will hang it above my fireplace!"],
        ["Here is some paper and paint! What will you make?"],
        ["I love pictures made by my friends.", "Color it any way you like!"],
        ["The elves sharpened all the crayons for you!", "Show me when you are done."],
    ],
    "hung": [
        ["There! It looks perfect above my fireplace.", "And here is a gold star for you!"],
        ["I hung it up where everyone can see it!", "You earned a gold star."],
        ["What a wonderful artist you are!", "A gold star, just for you!"],
        ["Mrs. Claus says it is her favorite picture!", "That is worth a gold star."],
    ],
    "art": [
        ["I look at your picture every single day!"], ["That is the best picture in my whole house."],
        ["All the elves stop to look at it."], ["Did you really make that? It is wonderful!"],
    ],
    # ---------- the snowball fight ----------
    "snow": [
        ["Snowball fight! Tap the elves when they pop up!"], ["Watch out, the elves are hiding behind the snow!", "Can you get them with a snowball?"],
        ["Quick, grab a snowball! Here they come!"], ["The elves think they can win. Let's show them!"],
    ],
    "snowhit": [
        ["Right on the hat! What a throw!"], ["Splash! That one was full of snow."], ["They never saw it coming!"],
        ["Good one! Listen to them giggle."], ["You throw like a champion!"], ["That little elf looks like a snowman now!"],
    ],
    "splat": [
        ["Oh no, they got you back!"], ["Those sneaky elves! Wipe the snow off."], ["Right on your nose! Are you cold?"], ["Who threw that? I think it was Pickle!"],
    ],
    # ---------- matching pictures ----------
    "match": [
        ["Let's play a matching game! Look closely, then find two that are the same."],
        ["Every picture has a twin. Can you find them all?"], ["Peek at the cards, and remember where they are!"],
        ["Button mixed up all my cards!", "Will you help me find the pairs?"],
    ],
    "matched": [
        ["You found a pair! What a good memory."], ["They match! Well done."], ["Those two belong together!"],
        ["You remembered! I always forget."], ["Another pair! You are so clever."],
    ],
    # ---------- the bells ----------
    "bells": [
        ["Let's make some music! Tap the bell that is glowing."], ["Follow the shiny bell, and you will play a Christmas song!"],
        ["My elf choir is ready! Will you play the bells for them?"], ["Can you ring my bells? Look for the golden arrow."],
    ],
    "song": [
        ["Bravo! You played the whole song!"], ["That was beautiful! The elves want to hear another one."],
        ["My toes were tapping the whole time!"], ["What lovely music! You should join my band."], ["I could listen to that all night long."],
    ],
    # ---------- the snowy slide ----------
    "slide": [
        ["Hold on tight! Slide your finger to steer the sled."], ["Down the hill we go! Catch all the treats you can."],
        ["This is the fastest hill at the North Pole!", "Move left and right to catch the candy."], ["Ready, set, slide! Watch out for the snow piles."],
    ],
    "candy": [
        ["Yum! You caught another one!"], ["Keep going, you are doing great!"], ["Look at you steer! You could drive my sleigh."],
        ["So many treats! Save one for me."], ["Faster, faster! This is so much fun."],
    ],
    "poof": [
        ["Poof! Right into the snow!"], ["Whoops! That was a soft landing."], ["Round and round you go!"], ["A little snow never hurt anybody!"],
    ],
    "whee": [
        ["Wheee! You are flying!"], ["What a big jump!"], ["Up you go, just like a reindeer!"], ["Hold on to your hat!"],
    ],
    # ---------- dressing up Santa ----------
    "dress": [
        ["I need a new outfit! Tap the table, and dress me up."], ["What should I wear today? You choose!"],
        ["Mrs. Claus says my clothes are boring.", "Can you make me look fancy?"], ["Will you help me get ready for the Christmas party?"],
    ],
    "dressed": [
        ["Ooh, how do I look?"], ["I feel so fancy now!"], ["Ha! The elves will never know it is me."], ["This is my new favorite!"],
        ["Oh my! What did you do to me?"], ["I should wear this on Christmas Eve!"], ["Wait until Mrs. Claus sees this!"],
    ],
    # ---------- stars and surprises ----------
    "pickle": [
        ["You found Pickle! He is always hiding."], ["There he is! You have very sharp eyes."],
        ["Pickle! Come out of there, you silly elf!"], ["Ha! You can't hide from my best helper, Pickle."],
        ["You found him again! He will need a better spot."],
    ],
    "star": [
        ["Hooray! You earned a gold star!"], [HO, "Another gold star, just for you!"], ["Wonderful job! That is worth a gold star."],
        ["Ding ding ding! A shiny star for you!"], ["You are on a roll! Here is a gold star."],
        ["The elves are clapping! You won a star."], ["Look at it shine! You earned that star."], ["Amazing! One more star for your book."],
    ],
    "sticker": [
        [HO, "You got a new sticker! Tap your stars to see it."], ["A brand new sticker! Go and look in your book."],
        ["Three more stars! That means a new sticker for you."], ["Surprise! There is something new in your sticker book."],
    ],
    "santa": [
        [HO], ["Hee hee! That tickles!"], [HO, "You found my ticklish spot!"], ["Boop! You got my nose."], ["Is there a cookie in my beard? Can you see it?"],
        [HO, "My belly shakes like a bowl full of jelly!"], ["Do you like my hat? Mrs. Claus made it."],
        ["Hold the red button, and tell me about your day!"], ["Press the red button, and ask me anything you like."],
    ],
    **FILLERS,
}


def lines_for(name: str) -> dict:
    return {k: [[s.replace("{name}", name or "my friend") for s in v] for v in versions] for k, versions in LINES.items()}


# What is happening at the North Pole this time. One is picked each visit, so the AI's own answers change too.
NEWS = [
    "It snowed all night and the elves built a giant snowman.",
    "Pickle the elf got stuck in a stocking this morning, and everyone laughed.",
    "Mrs. Claus is trying a new cinnamon cookie recipe.",
    "The reindeer had a race today and Dancer won by a nose.",
    "Santa lost his left boot and Mittens the cat was sleeping in it.",
    "The elves are practicing Christmas carols, and Button sings very loudly.",
    "Rudolph's nose is extra bright today because he is excited.",
    "Tinsel the elf painted a hundred toy trains before lunch.",
    "A family of penguins came to visit and slid down the workshop roof.",
    "The elves had a snowball fight, and Santa got one right on his hat.",
    "The northern lights were green and purple last night.",
    "Santa is testing a new jingle bell for the sleigh.",
    "Mittens the cat climbed the Christmas tree and wore the star like a hat.",
    "The elves made hot cocoa with a mountain of marshmallows.",
    "Dasher learned to do a loop in the air.",
]
