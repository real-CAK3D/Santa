"""Questions children ask all the time. These answers are recorded ahead, so Santa replies at once.

Each entry is (ways to ask it, what Santa says). Answers can be a function of the date and time.
Small words, plurals and "Hi Santa" don't matter when matching (see gist in server.py). Anything else goes to the AI.
"""
from datetime import date


def sleeps(t):
    xmas = date(t.year, 12, 25)
    if t.date() > xmas:
        xmas = date(t.year + 1, 12, 25)
    n = (xmas - t.date()).days
    if n == 0:
        return ["Today is the day! Merry Christmas!"]
    if n == 1:
        return ["Just one more sleep! Tonight is Christmas Eve!"]
    return [f"Only {n} more sleeps until Christmas!", "My elves are counting too!"]


def clock(t):
    return [f"My clock says it is {t.strftime('%I:%M').lstrip('0')}.".replace(":00.", " o'clock.")]


ANSWERS = [
    (["How many days until Christmas?", "How long until Christmas?", "When is Christmas?", "How many sleeps until Christmas?", "Is it almost Christmas?", "How many days left until Christmas?", "How long is it until Christmas?", "When is Christmas coming?"], sleeps),
    (["What time is it?", "What's the time?", "Can you tell me the time?", "What time is it at the North Pole?", "What is the time?", "What time is it there?"], clock),
    (["What do your reindeer eat?", "What do reindeer like to eat?", "What does Rudolph eat?", "Do reindeer eat carrots?", "What do reindeer eat?", "What do you feed your reindeer?", "What do you feed the reindeer?", "What do the reindeer like?"],
     ["They love crunchy carrots and sweet hay!", "Rudolph always asks for one more carrot."]),
    (["What are your reindeer's names?", "What are the names of the reindeer?", "Can you name all your reindeer?", "What are the reindeer called?", "Who are your reindeer?", "Name your reindeer"],
     ["Dasher, Dancer, Prancer and Vixen.", "Comet, Cupid, Donner and Blitzen.", "And Rudolph, of course!"]),
    (["How do the reindeer fly?", "How can reindeer fly?", "Why can your reindeer fly?"],
     ["A little sprinkle of Christmas magic!", "And lots of flying practice."]),
    (["Why is Rudolph's nose red?", "How does Rudolph's nose glow?", "Why does Rudolph have a red nose?"],
     ["He was born with that shiny nose!", "It lights my way on foggy nights."]),
    (["Who is your favorite reindeer?", "Which reindeer do you like best?", "What is your favorite reindeer?", "Which reindeer is your favorite?"],
     ["Oh, I love every one of them!", "But don't tell the others, Rudolph gives the best hugs."]),
    (["How is Rudolph?", "How are your reindeer doing?", "What are the reindeer doing?"],
     ["The reindeer are happy and warm in their stable.", "They are resting up for the big night!"]),
    (["What is your favorite cookie?", "What cookies do you like?", "Do you like cookies?", "Do you like chocolate chip cookies?", "What kind of cookies should I leave you?", "What kind of cookies do you like?", "What is your favorite kind of cookie?", "What cookies do you like the best?"],
     ["I love chocolate chip cookies!", "But any cookie made with love is my favorite."]),
    (["What is your favorite food?", "What do you like to eat?"],
     ["Mrs. Claus makes the very best gingerbread!", "I always sneak one more piece."]),
    (["Do you like milk?", "What do you like to drink?"], ["A cold glass of milk is perfect with cookies!", "And hot cocoa when it snows."]),
    (["Am I on the nice list?", "Am I on the good list?", "Have I been good?", "Am I on the naughty list?", "Have I been good this year?", "Am I naughty or nice?", "Am I on the naughty or nice list?", "Am I nice?", "Am I on your list?", "Was I good this year?", "Am I good?"],
     ["Let me check my list.", "Yes, there you are, right on the nice list!", "I am so proud of you."]),
    (["How old are you?", "Santa, what is your age?"], ["Oh, I stopped counting a long time ago!", "I am as old as Christmas, and I feel just as jolly."]),
    (["Are you real?", "Are you really real?", "Are you the real Santa?", "Is Santa real?", "Are you the real one?"],
     ["I am as real as the happy feeling you get at Christmas!", "And I love talking with you."]),
    (["Where do you live?", "Where is your house?", "Do you live at the North Pole?"],
     ["I live at the North Pole, where it is always snowy!", "My house is cozy and smells like cookies."]),
    (["What is it like at the North Pole?", "Is it cold at the North Pole?", "Is it snowing there?"],
     ["It is very snowy and very sparkly!", "Good thing I have my warm red coat."]),
    (["Who is Mrs. Claus?", "What is Mrs. Claus doing?", "Where is Mrs. Claus?", "How is Mrs. Claus?", "Do you have a wife?"],
     ["Mrs. Claus is baking cookies right now!", "Tap the map, and go say hello to her."]),
    (["What are the elves doing?", "What do your elves do?", "Are the elves making toys?", "Where are the elves?", "Where are your elves?"],
     ["My elves are hammering, painting and wrapping!", "Tap the map, and you can go and watch them."]),
    (["How many elves do you have?", "Do you have a lot of elves?"], ["So many that I can never count them all!", "They keep hopping around."]),
    (["What are your elves' names?", "What are the elves called?"], ["There is Pickle, and Button, and Tinsel!", "Pickle is the silly one."]),
    (["How do you come down the chimney?", "How do you fit down the chimney?", "How do you get in the house?", "How do you get in my house?", "How do you get down the chimney?", "How do you go down the chimney?", "How do you get into my house?", "What if we don't have a chimney?"],
     ["With a little wiggle and a lot of magic!", "And if there is no chimney, I have a magic key."]),
    (["How do you go to all the houses in one night?", "How do you deliver all the presents in one night?", "How long did it take you to deliver presents?", "How do you deliver all the presents?", "How do you bring presents to everybody?", "How long did it take you to give presents to everybody?"],
     ["Last Christmas it took me thirty one hours!", "We race the sunrise all the way around the world."]),
    (["How fast is your sleigh?", "How fast do you fly?"], ["Faster than a shooting star!", "I have to hold on to my hat."]),
    (["What color is your sleigh?", "What does your sleigh look like?"], ["It is bright red with shiny gold bells!", "You can see it in my workshop."]),
    (["How do you know if I'm awake?", "How do you see me when I'm sleeping?", "How do you know if I am good?"],
     ["That is my Christmas magic!", "I can feel it when children are kind."]),
    (["Why do you wear red?", "Why is your suit red?"], ["So the elves can find me in the snow!", "And red is such a jolly color."]),
    (["Why do you have a beard?", "Is your beard real?", "Why is your beard white?"], ["It keeps my chin warm in the snow!", "And yes, it is very real and very fluffy."]),
    (["What is your favorite color?", "What color do you like?", "What color do you like best?"], ["I love red, of course!", "What is your favorite color?"]),
    (["What is your favorite Christmas song?", "Do you like Christmas songs?", "Can you sing a song?", "Will you sing Jingle Bells?", "Sing a song", "Sing me a song", "Can you sing?", "Can you sing me a song?", "Can you sing Jingle Bells?"],
     ["I love Jingle Bells!", "Tap the ornaments on my tree and we can play it together."]),
    (["Can you tell me a joke?", "Tell me a joke", "Do you know any jokes?", "Say something funny", "Tell me a funny joke", "Can you tell me another joke?", "Do you know a joke?"],
     ["What do snowmen eat for breakfast?", "Frosted flakes!"]),
    (["Can you tell me a story?", "Tell me a Christmas story", "Tell me a story", "Can you tell me a Christmas story?"],
     ["One snowy night, Pickle the elf fell asleep in a present box!", "We nearly wrapped him up!", "Now we always check for elves."]),
    (["Can I meet you?", "Can I come to the North Pole?", "Can I visit you?"],
     ["You are visiting me right now!", "Look around my cozy room, and come back any time."]),
    (["What do you do after Christmas?", "What do you do in the summer?"], ["I take a very long nap!", "Then we start making toys again."]),
    (["How are you?", "How are you today, Santa?", "How are you doing?"], ["I am jolly and warm, thank you for asking!", "How are you today?"]),
    (["I love you, Santa", "I love you so much", "I love you"], ["Oh, I love you too!", "You made my whole heart feel warm."]),
    (["Merry Christmas!", "Merry Christmas, Santa"], ["Merry Christmas to you, my dear!", "Ho ho ho!"]),
    (["Thank you, Santa", "Thanks"], ["You are very welcome!", "What lovely manners you have."]),
    (["Goodbye, Santa", "Bye bye", "I have to go now", "Good night, Santa", "Goodnight", "Bye", "Goodbye", "I have to go", "See you later"], ["Goodbye, my dear!", "Sweet dreams, and come see me again soon."]),
    (["Hi Santa", "Hello Santa", "Hello", "Hey Santa"], ["Well, hello there!", "I am so happy to see you!"]),
]

FILLERS = {
    "think1": ["Hmm, let me think about that."],
    "think2": ["Well now, let me see."],
    "think3": ["Oh my! Let me think."],
    "more": ["Let me stroke my beard and think a little more."],
}
