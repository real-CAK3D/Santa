"""What Santa says the moment she finishes talking, while the PC works out the rest.

Each topic has things a child might say, and recorded replies that fit anything on that topic.
server.py compares her words with the examples and picks the closest topic. Replies marked ALL are
the whole answer: the AI adds nothing. Add more replies as you like, but keep them true for any story.
"""
import re

ALL = "all"

# Sad or worrying words always get a hug, and never a cheerful reply by mistake.
SAD = re.compile(r"\b(die[ds]?|dead|dying|sick|ill|hurts?|hurting|cry|cried|crying|sad|scared|afraid|hospital|lonely|alone|mean to|"
                 r"hits? me|hate[sd]?|divorced?|angry|mad at|yell(?:s|ed|ing)?|fight(?:s|ing)?|fought|passed away|heaven|bully|bullied|bullies|"
                 r"nightmares?|worried|miss(?:es)? (?:my|him|her|them)|broke my|cancer|no friends)\b", re.I)
# "I want a ..." and "can I have a ...", but not "I want my daddy" or "I need help".
WANT = re.compile(r"\b(?:i|we) (?:really |just )?(?:want|wish for|would like|would love|need)\b(?! to\b| (?:my |our )?(?:mom|mum|mama|dad|papa|grand|brother|sister|family|parents|help|you\b|him\b|her\b|them\b))|\b(?:can|could|may) (?:i|we|you) (?:please )?(?:have|get|bring|give)\b"
                  r"|\bfor christmas\b|\bbring me\b", re.I)
ASKS = re.compile(r"^(?:(?:hey|hi|santa|um|so|and|but|well|ok|okay)[ ,]+)*(?:what|who|where|when|why|how|which|do|does|did|is|are|was|can|could|will|would|have|has)\b", re.I)

TOPICS = {
    "sad": (ALL, [], [
        ["Oh, my dear. I am sending you a great big hug.", "Will you tell somebody who loves you about it, too?"],
        ["I am so glad you told me.", "When my heart feels heavy, a warm hug always helps. Go and get one from your family."],
        ["Oh, sweetheart. It is okay to feel that way.", "All of us here at the North Pole care about you very much."]]),
    "want": (ALL, [], [
        ["What a wonderful wish!", "I will tell the elves all about it."],
        ["Ooh, I can see why you would like that!", "Santa loves surprises, so let's keep it our secret."],
        ["Let me write that down in my big book.", "Wishing is half the fun of Christmas!"],
        ["Now that is a good one!", "The elves are always listening for wishes like that."]]),
    "tooth": ("", ["I lost my tooth", "my tooth is loose", "my tooth fell out", "the tooth fairy came"], [
        ["A tooth? Oh, how exciting!", "The Tooth Fairy is a very good friend of mine."],
        ["My goodness, you are growing up so fast!", "Let me see that big smile."]]),
    "school": ("", ["I went to school today", "my teacher is nice", "I am in first grade", "I learned to read at school", "I like math class", "I go to kindergarten"], [
        ["School! My elves go to school too, you know.", "They learn how to tie the perfect bow."],
        ["Oh, I love hearing about school!", "You must be learning so many new things."]]),
    "dog": ("", ["I have a dog", "my puppy is funny", "my dog ate my shoe", "we got a new puppy", "my dog's name is Max"], [
        ["A dog! I do love a wagging tail.", "The reindeer like to play chase with dogs."],
        ["Oh, dogs give the very best kisses!", "Please give yours a pat from me."]]),
    "cat": ("", ["I have a cat", "my kitten is fluffy", "my cat sleeps on my bed"], [
        ["A cat! Mittens will be so happy to hear that.", "She is purring by my fire right now."],
        ["Oh, cats are such clever little friends!", "Mittens likes to sleep in my hat."]]),
    "animal": ("", ["I have a hamster", "I have a fish", "I like horses", "I saw a bunny", "I love unicorns", "my favorite animal is a tiger", "I went to the zoo", "I like dinosaurs", "penguins are cute"], [
        ["Oh, I love animals, big ones and little ones!", "Rudolph makes friends with all of them."],
        ["What a fine animal to love!", "We have penguins visiting the workshop this week."]]),
    "family": ("", ["I love my mommy", "my daddy is funny", "I have a brother", "I have a little sister", "we have a new baby", "my grandma is coming", "my grandpa tells stories", "my cousins are here"], [
        ["Oh, family is the best present of all!", "You must make them smile every day."],
        ["How lovely! I do like hearing about your family.", "Please tell them Santa says hello."]]),
    "friend": ("", ["I have a best friend", "my friend came over", "I played with my friends today", "we had a playdate"], [
        ["A good friend is a real treasure!", "I think you must be a good friend too."],
        ["Oh, how fun! Friends make everything better.", "My best friend is Mrs. Claus."]]),
    "birthday": ("", ["it is my birthday", "my birthday is soon", "I am turning six", "I had a birthday party"], [
        ["A birthday! Hip hip hooray!", "The elves love to sing the birthday song."],
        ["Oh my, how special!", "I think birthdays are almost as fun as Christmas."]]),
    "food": ("", ["I ate pizza for dinner", "we baked cookies", "I like ice cream", "I had pancakes for breakfast", "I love chocolate", "we are making a cake"], [
        ["Mmm, now my tummy is rumbling!", "I hope you saved a bite for me."],
        ["Yum! That sounds delicious.", "Mrs. Claus would love to hear about that."]]),
    "snow": ("", ["it is snowing outside", "we built a snowman", "I went sledding", "there is no snow here", "I made a snow angel"], [
        ["Oh, I do love snowy days!", "The elves throw snowballs before breakfast."],
        ["Snow, snow, beautiful snow!", "We have it piled up to the windows here."]]),
    "play": ("", ["I played with my toys", "I like dolls", "I was playing outside", "I went to the playground", "I like playing games", "I have a teddy bear", "I like building blocks"], [
        ["Playing is a very important job!", "My elves do it every single day."],
        ["Oh, that sounds like so much fun!", "Now I want to play too."]]),
    "dance": ("", ["I can dance", "I do ballet", "I play soccer", "I can do a cartwheel", "I learned to swim", "I can ride my bike", "I do gymnastics", "I ran really fast"], [
        ["My goodness! You can do that?", "I would love to see it. I get dizzy just thinking about it."],
        ["How wonderful! You must practice a lot.", "The elves are clapping for you."]]),
    "art": ("", ["I drew a picture", "I like to color", "I made a craft", "I painted today", "I made you a card", "I wrote you a letter"], [
        ["Oh, you are an artist! How marvelous.", "I love things that are made by hand."],
        ["You made something? That is wonderful!", "You can draw a picture for my wall, too."]]),
    "music": ("", ["I can sing", "I like music", "I play the piano", "I sang in the concert", "we had a Christmas show"], [
        ["Music! That makes my boots start tapping.", "The elf choir would love to have you."],
        ["How lovely! Christmas is full of songs.", "Button the elf sings all day long."]]),
    "bed": ("", ["I am tired", "it is bedtime", "I have my pajamas on", "I had a dream", "I don't want to go to sleep"], [
        ["Ahh, cozy pajamas and a warm bed!", "Even the reindeer are yawning."],
        ["Oh, a good sleep makes Christmas come faster!", "I like to count reindeer."]]),
    "clothes": ("", ["I have new shoes", "I am wearing a dress", "I have a princess costume", "look at my sweater", "I got a haircut"], [
        ["Ooh, how fancy! You must look wonderful.", "Mrs. Claus loves to dress up too."],
        ["Oh my, I wish my closet was that exciting!", "Mine is just red, red, and more red."]]),
    "tree": ("", ["we put up our Christmas tree", "we decorated the house", "we have Christmas lights", "there is a star on our tree", "I hung up my stocking"], [
        ["Oh, how beautiful that must look!", "Christmas is getting very close now."],
        ["Decorating is one of my favorite things!", "The elves hang lights on everything, even the reindeer."]]),
    "good": ("", ["I helped my mom", "I cleaned my room", "I shared my toys", "I was good today", "I did my homework", "I ate my vegetables"], [
        ["Good for you! That makes me so proud.", "Kindness is the best kind of magic."],
        ["What a wonderful helper you are!", "I am putting a gold star next to your name."]]),
    "sorry": ("", ["I was bad today", "I got in trouble", "I said sorry to my sister", "I broke the vase", "I had a time out"], [
        ["Thank you for telling me the truth.", "Everybody makes mistakes, even Santa."],
        ["Saying sorry is very brave.", "Tomorrow is a brand new day."]]),
    "trip": ("", ["we are going on vacation", "I went to the beach", "we went to Disney", "we are driving to grandma's house", "I went on an airplane"], [
        ["An adventure! How exciting.", "I do love to travel, especially by sleigh."],
        ["Oh, I love hearing about trips!", "I have seen the whole world, one roof at a time."]]),
    "story": ("", ["I watched a movie", "I like Frozen", "my favorite show is on", "mommy read me a book", "I like books about dragons"], [
        ["Oh, I love a good story!", "Mrs. Claus reads to me by the fire."],
        ["That sounds exciting!", "The elves make popcorn and watch with me."]]),
    "ask": ("", [], [
        ["Ooh, what a good question!"], ["Now, that is a very clever question."], ["Let me think. I have to ask my beard."],
        ["Hmm! Nobody has asked me that in a hundred years."], ["I am so glad you asked me that!"]]),
    "any": ("", [], [
        ["Thank you for telling me that, my dear."], ["Is that so? I do love talking with you."], ["My, my! You always have something to tell me."],
        ["Oh, I am listening with both ears."], ["Well, how about that!"]]),
}
