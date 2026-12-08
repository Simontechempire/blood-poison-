const axios = require('axios')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const getTargetName = (m, args, text) => {
  const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
  if (mentioned) return '@' + mentioned.split('@')[0]
  const quoted = m.message?.extendedTextMessage?.contextInfo?.participant
  if (quoted) return '@' + quoted.split('@')[0]
  if (args[0]) return args[0]
  if (text) return text
  return 'You'
}

// ── BIG LISTS ──
const TRUTHS = [
  "What is your biggest secret that nobody knows?",
  "What is the most embarrassing thing you have ever done?",
  "Who is your current crush?",
  "What is one lie you told your parents?",
  "What is your biggest fear?",
  "Have you ever cheated in an exam?",
  "What is the worst thing you have said about someone?",
  "What is your most expensive mistake?",
  "Who was your first love?",
  "What do you pretend to like but actually hate?",
  "Have you ever stalked your ex on social media?",
  "What is the most childish thing you still do?",
  "Have you ever lied to get out of trouble? What was it?",
  "What is your biggest insecurity?",
  "Have you ever cried over a movie? Which one?",
  "Who in this group do you secretly admire?",
  "What is the worst gift you have ever received?",
  "Have you ever pretended to be sick to skip school or work?",
  "What is your guilty pleasure song?",
  "Have you ever broken something and blamed someone else?",
  "What is the longest you have gone without showering?",
  "Have you ever had a dream about someone in this group?",
  "What is the most awkward date you have ever been on?",
  "Have you ever cheated in a game and won?",
  "What is one thing you wish you could change about yourself?",
  "Who was the last person you searched on Instagram?",
  "Have you ever sent a message to the wrong person? What was it?",
  "What is your biggest regret?",
  "Have you ever eaten food that fell on the floor?",
  "What is your weirdest habit?",
  "Have you ever laughed at the wrong moment?",
  "What is the most money you have ever spent in one day?",
  "Have you ever been caught lying?",
  "What is your most embarrassing nickname?",
  "Have you ever had a crush on a teacher?",
  "What is the strangest thing you have Googled?",
  "Have you ever faked being asleep to avoid talking?",
  "What is your biggest turn-off?",
  "Have you ever been jealous of a friend?",
  "What is the last lie you told?",
  "Have you ever kept a secret for more than a year?",
  "What is your worst habit?",
  "Have you ever peed in a pool?",
  "What is the most trouble you have ever been in?",
  "Have you ever copied homework?",
  "What is your dream job that you are scared to say out loud?",
  "Have you ever had a crush on a celebrity? Who?",
  "What is the most embarrassing photo on your phone?",
  "Have you ever been in love with two people at once?",
  "What is something you are too shy to ask for?",
  "Have you ever talked to yourself in the mirror?",
  "What is your biggest fantasy?",
  "Have you ever pretended to like a gift you hated?",
  "What is the worst hairstyle you have ever had?",
  "Have you ever been blocked by someone? Why?",
  "What is your most used emoji and why?",
  "Have you ever slept with your phone under your pillow?",
  "What is the funniest thing you have done when drunk or tired?",
  "Who do you text the most?",
  "Have you ever been caught singing in the shower?"
]

const DARES = [
  "Send a voice note singing your favourite song.",
  "Change your profile picture to a funny face for 1 hour.",
  "Text your crush 'Hi' right now.",
  "Do 10 push-ups and send proof.",
  "Speak in a funny accent for the next 5 messages.",
  "Send your last photo in your gallery to the group.",
  "Dance to a song and send a video.",
  "Call someone and say 'I love you' then hang up.",
  "Eat a spoon of pepper and record it.",
  "Write 'BLOOD POISON' as your status for today.",
  "Send a voice note saying 'I am the king/queen of BLOOD POISON' in a baby voice.",
  "Take a selfie making your funniest face and send it.",
  "Text your best friend 'I have a secret to tell you' and then say 'Just kidding'.",
  "Do your best impression of a goat and send a voice note.",
  "Put an ice cube down your shirt for 10 seconds.",
  "Speak only in emojis for the next 3 messages.",
  "Send a video of you doing your best dance move.",
  "Call your mom and tell her you love her in a dramatic way.",
  "Wear your clothes backwards for the next photo.",
  "Send a message to the group using only capital letters for 5 minutes.",
  "Do 20 squats and send a video.",
  "Let someone in the group choose your next profile picture.",
  "Sing the national anthem in a voice note.",
  "Send a photo of your feet with a funny caption.",
  "Pretend to be a news reporter and report the group news in a voice note.",
  "Text your ex 'Hey, I miss you' and screenshot the reply (or fake it if blocked).",
  "Eat a raw onion slice and record your reaction.",
  "Do a handstand or try and send proof.",
  "Speak like a robot for the next 3 messages.",
  "Send your screen time screenshot to the group.",
  "Draw yourself with your eyes closed and send it.",
  "Say the alphabet backwards in a voice note.",
  "Do your best animal impression and send a video.",
  "Send a voice note whispering 'BLOOD POISON is watching'.",
  "Change your name to 'BLOOD POISON FAN' for 1 hour.",
  "Send a photo of what is inside your bag right now.",
  "Do 15 jumping jacks on camera.",
  "Text someone 'I need 10k urgently' and see their reply.",
  "Act like a baby for the next 2 messages.",
  "Send a video of you eating the spiciest thing in your house.",
  "Write a poem about BLOOD POISON and send it.",
  "Call a random contact and sing Happy Birthday even if it is not their birthday.",
  "Send your most embarrassing childhood photo.",
  "Do a TikTok dance and post it in the group.",
  "Speak in Yoruba / Igbo / Hausa for the next 3 messages even if you cannot speak it well.",
  "Send a voice note saying 'I am single and searching' dramatically.",
  "Put makeup or powder on your face funny and send a selfie.",
  "Send the 5th photo in your gallery, no cheating.",
  "Do a plank for 30 seconds and send proof.",
  "Text your crush a heart emoji and screenshot.",
  "Send a video of you trying to lick your elbow.",
  "Read the last message you sent out loud in a funny voice.",
  "Send a photo of your room right now, no cleaning.",
  "Do your best Wizkid / Burna Boy impression in a voice note.",
  "Send a voice note in a British accent saying 'Hello governor'.",
  "Let the group decide your next dare.",
  "Send a message to your group admin saying 'You are the best admin ever'.",
  "Do 10 sit-ups and send video proof.",
  "Send a selfie with your tongue out.",
  "Text 3 people 'Guess what?' and do not reply for 10 minutes."
]

const JOKES_FALLBACK = [
  "Why did the chicken cross the road? To get to the other side!",
  "Why did the scarecrow win an award? Because he was outstanding in his field!",
  "Why don't skeletons fight each other? They don't have the guts!",
  "Why did the math book look sad? It had too many problems.",
  "Why did the coffee file a police report? It got mugged!",
  "What do you call a fish without eyes? A fsh!",
  "Why did the bicycle fall over? It was two-tired!",
  "What do you call cheese that is not yours? Nacho cheese!",
  "Why did the student eat his homework? His teacher said it was a piece of cake!",
  "What do you call a bear with no teeth? A gummy bear!",
  "Why don't eggs tell jokes? They would crack each other up!",
  "What did one wall say to the other? I will meet you at the corner!",
  "Why did the golfer bring two pairs of pants? In case he got a hole in one!",
  "What do you call a sleeping bull? A bulldozer!",
  "Why did the tomato turn red? Because it saw the salad dressing!",
  "What did the ocean say to the beach? Nothing, it just waved!",
  "Why is the calendar so popular? It has a lot of dates!",
  "What do you call a fake noodle? An impasta!",
  "Why did the cookie go to the doctor? It felt crumby!",
  "What did the zero say to the eight? Nice belt!",
  "Why did the banana go to the doctor? It was not peeling well!",
  "What do you call a can opener that does not work? A can't opener!",
  "Why did the computer go to the doctor? It had a virus!",
  "What did the grape say when it got stepped on? Nothing, it just let out a little wine!",
  "Why did the man put his money in the freezer? He wanted cold hard cash!",
  "What do you call a dog that does magic? A labracadabrador!",
  "Why did the skeleton go to the party alone? He had no body to go with him!",
  "What do you call a snowman with a six-pack? An abdominal snowman!",
  "Why did the kid bring a ladder to school? He wanted to go to high school!",
  "What did the left eye say to the right eye? Between us, something smells!",
  "Why did the phone go to therapy? It had too many unresolved calls!",
  "What do you call a lazy kangaroo? A pouch potato!",
  "Why did the orange stop? It ran out of juice!",
  "What did the hat say to the scarf? You hang around, I will go on ahead!",
  "Why did the music teacher need a ladder? To reach the high notes!",
  "What do you call a pig that does karate? A pork chop!",
  "Why did the cow go to outer space? To see the Milky Way!",
  "What did the pencil say to the paper? You are looking sharp today!",
  "Why did the chicken join a band? It had the drumsticks!",
  "What do you call a boomerang that does not come back? A stick!"
]

const PICKUP_LINES = [
  "Are you WiFi? Because I'm really feeling the connection.",
  "Are you a magician? Because whenever I look at you, everyone else disappears.",
  "If beauty were time, you'd be eternity.",
  "Are you Google? Because you have everything I've been searching for.",
  "Do you have a map? I keep getting lost in your eyes.",
  "Are you a camera? Every time I look at you, I smile.",
  "Are you a star? Because you light up my night.",
  "Is your name Chapstick? Because you are da balm.",
  "Are you a parking ticket? Because you have FINE written all over you.",
  "Do you believe in love at first sight, or should I walk by again?",
  "Are you from heaven? Because you look like an angel.",
  "If you were a vegetable, you'd be a cute-cumber.",
  "Are you a loan? Because you have my interest.",
  "Do you have a Band-Aid? I just scraped my knee falling for you.",
  "Are you the sun? Because you brighten my whole day.",
  "Is your dad a boxer? Because you are a knockout.",
  "Are you a bank? Because I want to invest all my love in you.",
  "If I could rearrange the alphabet, I'd put U and I together.",
  "Are you my phone charger? Because without you, I die.",
  "Are you a time traveler? Because I see you in my future.",
  "Do you like raisins? How do you feel about a date?",
  "Are you a snowstorm? Because you make my heart race.",
  "Your hand looks heavy. Can I hold it for you?",
  "Are you a dictionary? Because you add meaning to my life.",
  "If kisses were snowflakes, I'd send you a blizzard.",
  "Are you a firework? Because you light up my sky.",
  "Do you have a pencil? Because I want to draw you into my life.",
  "Are you a chef? Because you just spiced up my life.",
  "Is your name Ariel? Because we mermaid for each other.",
  "Are you a light switch? Because you turn me on.",
  "You must be tired, because you've been running through my mind all day.",
  "Are you a cat? Because you are purr-fect.",
  "Do you like Star Wars? Because Yoda only one for me.",
  "Are you a soccer player? Because you are a keeper.",
  "If you were a song, you'd be my favorite playlist on repeat.",
  "Are you a vampire? Because you stole my heart and I don't want it back.",
  "Do you drink coffee? Because you are brewing up feelings in me.",
  "Are you a diamond? Because you are rare and priceless.",
  "If I were a cat, I'd spend all 9 lives with you.",
  "Are you a book? Because I cannot put you down."
]

const FLIRT_LINES = [
  "Are you WiFi? Because I'm really feeling the connection with you.",
  "Are you a magician? Because whenever I look at you, everyone else disappears.",
  "If beauty were time, you'd be eternity.",
  "Are you Google? Because you have everything I've been searching for.",
  "Do you have a map? I keep getting lost in your eyes.",
  "Are you a camera? Every time I look at you, I smile.",
  "You must be made of copper and tellurium, because you are Cu-Te.",
  "Are you a sunset? Because you make everything beautiful.",
  "Your smile should be illegal, it is too dangerous for my heart.",
  "I was going to say something sweet, but you already are the sweetest thing.",
  "Are you chocolate? Because you make life sweeter.",
  "If I had a star for every time you crossed my mind, the sky would be empty.",
  "You look like my next mistake I actually want to make.",
  "Are you a dream? Because I never want to wake up.",
  "Your voice is my favorite sound.",
  "I don't need a filter when I look at you, you are already perfect.",
  "Are you a rainbow? Because you colour my world.",
  "Can I be your phone? So you can hold me all day.",
  "You are the reason I check my phone smiling.",
  "Are you a pillow? Because I want to hold you all night.",
  "Your eyes are like two deep oceans I want to drown in.",
  "You + Me + Good music = Perfect night.",
  "Are you a star? Because your shine is blinding me.",
  "I think I lost my heart, did you steal it?",
  "You make my heart beat faster than Afrobeats.",
  "Are you jollof rice? Because you are hot and everybody wants you.",
  "You are sweeter than suya pepper.",
  "Are you Lagos traffic? Because I cannot get you out of my mind.",
  "Your laugh is my favorite song.",
  "If you were a flower, you'd be the only one in my garden."
]

const COMPLIMENTS = [
  "Your smile can light up the whole room.",
  "You have the best laugh. It is contagious.",
  "You are smarter than you think.",
  "Your style is on another level.",
  "You make everyone around you feel special.",
  "You have a heart of gold.",
  "Your energy is infectious.",
  "You are so kind, it is rare.",
  "Your eyes are beautiful.",
  "You are a great listener.",
  "Your confidence is inspiring.",
  "You have a beautiful soul.",
  "You make hard things look easy.",
  "You are one in a million.",
  "Your voice is so calming.",
  "You are more beautiful than you know.",
  "You have a great sense of humour.",
  "You are a loyal friend.",
  "Your hard work is paying off.",
  "You are a blessing to everyone around you.",
  "Your creativity is amazing.",
  "You are stronger than you think.",
  "You have a pure heart.",
  "Your presence makes everything better.",
  "You are so talented.",
  "You light up every room you enter.",
  "You are a natural leader.",
  "Your kindness is unmatched.",
  "You are beautiful inside and out.",
  "You are the best thing that happened to this group."
]

const INSULTS = [
  "You are so slow, even a snail overtakes you.",
  "Your brain is like a browser with 100 tabs open and no idea where the music is coming from.",
  "If laziness was a job, you would be CEO.",
  "You are the reason the gene pool needs a lifeguard.",
  "Your IQ is lower than your shoe size.",
  "You are like a cloud. When you disappear, it is a beautiful day.",
  "Your face could scare a ghost.",
  "You have the charm of a wet sock.",
  "You are as useful as a screen door on a submarine.",
  "Your jokes are so dry, the Sahara is jealous.",
  "You are so boring, paint dries faster watching you.",
  "Your phone has more friends than you.",
  "You are the human version of a loading screen.",
  "Your brain cells are on strike.",
  "You are so fake, Barbie is jealous.",
  "Your selfies need a filter and a prayer.",
  "You are like a broken pencil, pointless.",
  "Your breath could kill a plant.",
  "You are the reason aliens do not visit us.",
  "Your fashion sense was last seen in 1999.",
  "You are so slow, you make a turtle look like Usain Bolt.",
  "Your cooking could be used as a weapon.",
  "You are as sharp as a marble.",
  "Your memory is like a sieve.",
  "You are the extra in every movie.",
  "Your singing could break glass, and not in a good way.",
  "You are so dramatic, Nollywood wants you.",
  "Your excuses are longer than your achievements.",
  "You are a walking red flag.",
  "Your WiFi is faster than your brain."
]

const ROASTS = [
  "Your phone battery lasts longer than your relationships.",
  "You are like a cloud. When you disappear, it is a beautiful day.",
  "Your selfies need a filter and a prayer.",
  "You have the personality of a wet sock.",
  "Even Google cannot find someone like you... and it finds everything.",
  "You are the reason shampoo has instructions.",
  "Your birth certificate is an apology letter from the condom factory.",
  "You are so ugly, when you were born, the doctor slapped your mother.",
  "Your face is like a broken compass, nobody wants to follow it.",
  "You are proof that evolution can go in reverse.",
  "Your IQ test came back negative.",
  "You are as useless as the 'g' in lasagna.",
  "Your hairline is running away faster than your future.",
  "You are the human version of a software update nobody asked for.",
  "Your vibe is off, like a fake charger.",
  "You are so broke, your piggy bank is on diet.",
  "Your crush does not even know you exist, and that is your biggest achievement.",
  "You are like a Monday, nobody likes you.",
  "Your style is what happens when you let a 5-year-old dress you.",
  "You are the last person to finish a race and still think you won.",
  "Your brain is like a 1GB memory card, always full but nothing useful.",
  "You are so short, you need a ladder to reach your dreams.",
  "Your dance moves look like a WiFi router losing signal.",
  "You are the reason group chats go silent.",
  "Your cooking is the reason we have food delivery apps.",
  "You are like a cheap wig, everybody can see you are fake.",
  "Your love life is like a Nollywood movie, full of drama and no happy ending.",
  "You are so noisy, even your shadow is tired of you.",
  "Your face should be on a warning sign.",
  "You are the only person who can trip over a wireless connection."
]
const RIDDLES = [
  { q: "What has keys but cannot open a single lock?", a: "A piano" },
  { q: "What has a face and two hands but no arms or legs?", a: "A clock" },
  { q: "What gets wetter the more it dries?", a: "A towel" },
  { q: "What has many needles but never sews?", a: "A Christmas tree" },
  { q: "What runs but never walks, has a mouth but never talks?", a: "A river" },
  { q: "What has one eye but cannot see?", a: "A needle" },
  { q: "What comes once in a minute, twice in a moment, but never in a thousand years?", a: "The letter M" },
  { q: "What is always in front of you but cannot be seen?", a: "The future" },
  { q: "What can you catch but never throw?", a: "A cold" },
  { q: "What has a head and a tail but no body?", a: "A coin" },
  { q: "What goes up but never comes down?", a: "Your age" },
  { q: "What has many teeth but cannot bite?", a: "A comb" },
  { q: "What is full of holes but still holds water?", a: "A sponge" },
  { q: "What has a neck but no head?", a: "A bottle" },
  { q: "What is black when clean and white when dirty?", a: "A blackboard" },
  { q: "What can fill a room without taking up space?", a: "Light" },
  { q: "What has hands but cannot clap?", a: "A clock" },
  { q: "What gets bigger the more you take away?", a: "A hole" },
  { q: "What has legs but cannot walk?", a: "A table" },
  { q: "What is always coming but never arrives?", a: "Tomorrow" },
  { q: "What has a ring but no finger?", a: "A telephone" },
  { q: "What can you break without touching it?", a: "A promise" },
  { q: "What has words but never speaks?", a: "A book" },
  { q: "What is so fragile that saying its name breaks it?", a: "Silence" },
  { q: "What has a bed but never sleeps?", a: "A river" },
  { q: "What can run but never walks?", a: "Water" },
  { q: "What has a thumb and four fingers but is not alive?", a: "A glove" },
  { q: "What is yours but others use it more than you?", a: "Your name" },
  { q: "What has a bottom at the top?", a: "Your legs" },
  { q: "What can you hold without touching?", a: "Your breath" }
]

module.exports = [

  {
    name: "joke",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      try {
        const res = await axios.get('https://official-joke-api.appspot.com/random_joke', { timeout: 8000 })
        await reply(`😂 *JOKE*\n\n${res.data.setup}\n\n${res.data.punchline}\n\n🩸 BLOOD POISON`)
      } catch {
        await reply(`😂 *JOKE*\n\n${JOKES_FALLBACK[Math.floor(Math.random() * JOKES_FALLBACK.length)]}\n\n🩸 BLOOD POISON`)
      }
    }
  },

  {
    name: "meme",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      try {
        const res = await axios.get('https://meme-api.com/gimme', { timeout: 10000 })
        const url = res.data?.url
        if (!url) throw new Error('No meme')
        await sock.sendMessage(from, { image: { url }, caption: `😂 *MEME*\n\nTitle: ${res.data.title}\nAuthor: u/${res.data.author}\nSubreddit: r/${res.data.subreddit}\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Meme failed: ${e.message}`) }
    }
  },

  {
    name: "quote",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      try {
        const res = await axios.get('https://api.quotable.io/random', { timeout: 10000 })
        await reply(`💬 *QUOTE*\n\n"${res.data.content}"\n\n- ${res.data.author}\n\n🩸 BLOOD POISON`)
      } catch {
        await reply(`💬 *QUOTE*\n\n"Blood never forgets."\n\n- Faceless Tech\n🩸 BLOOD POISON`)
      }
    }
  },

  {
    name: "fact",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      try {
        const res = await axios.get('https://uselessfacts.jsph.pl/api/v2/facts/random', { timeout: 10000 })
        await reply(`🧠 *FACT*\n\n${res.data.text}\n\nSource: Useless Facts API\n🩸 BLOOD POISON`)
      } catch {
        await reply(`🧠 *FACT*\n\nHoney never spoils. Archaeologists have tasted 3,000-year-old honey and found it perfectly edible.\n🩸 BLOOD POISON`)
      }
    }
  },

  {
    name: "truth",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🎯 *TRUTH (${TRUTHS.length} total)*\n\n${TRUTHS[Math.floor(Math.random() * TRUTHS.length)]}\n\nAnswer honestly! 🩸 BLOOD POISON`)
    }
  },

  {
    name: "dare",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🔥 *DARE (${DARES.length} total)*\n\n${DARES[Math.floor(Math.random() * DARES.length)]}\n\nDo it or be called chicken! 🩸 BLOOD POISON`)
    }
  },

  {
    name: "truthordare",
    alias: ["tod"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const isTruth = Math.random() > 0.5
      if (isTruth) await reply(`🎯 *TRUTH OR DARE - TRUTH*\n\n${TRUTHS[Math.floor(Math.random() * TRUTHS.length)]}\n\n🩸 BLOOD POISON`)
      else await reply(`🔥 *TRUTH OR DARE - DARE*\n\n${DARES[Math.floor(Math.random() * DARES.length)]}\n\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "ship",
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid || []
      let name1 = '', name2 = ''
      if (mentioned.length >= 2) {
        name1 = '@' + mentioned[0].split('@')[0]
        name2 = '@' + mentioned[1].split('@')[0]
      } else if (mentioned.length === 1) {
        name1 = '@' + mentioned[0].split('@')[0]
        name2 = args[1] || 'Someone'
      } else {
        const parts = text.split('+').map(s => s.trim()).filter(Boolean)
        if (parts.length >= 2) { name1 = parts[0]; name2 = parts[1] }
        else return reply(`❌ Usage: .ship @user1 @user2\nExample: .ship @John @Mary\nOr: .ship John + Mary`)
      }
      const percent = Math.floor(Math.random() * 101)
      const bars = '❤️'.repeat(Math.ceil(percent / 20)) + '🤍'.repeat(5 - Math.ceil(percent / 20))
      let verdict = ''
      if (percent >= 90) verdict = 'Perfect match! Made in heaven!'
      else if (percent >= 70) verdict = 'Great match! Give it a try!'
      else if (percent >= 50) verdict = 'Good match, could work!'
      else if (percent >= 30) verdict = 'Hmm, maybe just friends.'
      else verdict = 'No match, run away!'
      await reply(`💘 *SHIP*\n\n${name1} + ${name2}\n\nCompatibility: ${percent}%\n${bars}\n\nVerdict: ${verdict}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "flirt",
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      const target = getTargetName(m, args, text)
      await reply(`😘 *FLIRT for ${target}*\n\n${FLIRT_LINES[Math.floor(Math.random() * FLIRT_LINES.length)].replace('you', target)}\n\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "pickup",
    alias: ["pickupline"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      try {
        const res = await axios.get('https://api.popcat.xyz/pickuplines', { timeout: 8000 })
        if (res.data?.pickupline) return reply(`💘 *PICKUP LINE*\n\n${res.data.pickupline}\n\n🩸 BLOOD POISON`)
        throw new Error('No data')
      } catch {
        await reply(`💘 *PICKUP LINE (${PICKUP_LINES.length} total)*\n\n${PICKUP_LINES[Math.floor(Math.random() * PICKUP_LINES.length)]}\n\n🩸 BLOOD POISON`)
      }
    }
  },

  {
    name: "compliment",
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      const target = getTargetName(m, args, text)
      await reply(`💖 *COMPLIMENT for ${target}*\n\n${COMPLIMENTS[Math.floor(Math.random() * COMPLIMENTS.length)]}\n\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "insult",
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      const target = getTargetName(m, args, text)
      await reply(`😈 *INSULT for ${target}*\n\n${INSULTS[Math.floor(Math.random() * INSULTS.length)].replace('You', target)}\n\nJust joking! 🩸 BLOOD POISON`)
    }
  },

  {
    name: "roast",
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      const target = getTargetName(m, args, text)
      await reply(`🔥 *ROAST for ${target}*\n\n${ROASTS[Math.floor(Math.random() * ROASTS.length)]}\n\nNo hard feelings! 🩸 BLOOD POISON`)
    }
  },

  {
    name: "rate",
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      const target = getTargetName(m, args, text)
      const percent = Math.floor(Math.random() * 101)
      await reply(`⭐ *RATE*\n\n${target} is rated:\n${percent}/100\n${'⭐'.repeat(Math.ceil(percent / 20))}\n\n${percent >= 80 ? 'Excellent!' : percent >= 50 ? 'Good!' : 'Needs improvement!'}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "character",
    alias: ["personality"],
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      const target = getTargetName(m, args, text)
      const traits = ['Brave', 'Funny', 'Kind', 'Smart', 'Loyal', 'Creative', 'Calm', 'Energetic', 'Honest', 'Mysterious', 'Confident', 'Caring', 'Bold', 'Gentle']
      const trait1 = traits[Math.floor(Math.random() * traits.length)]
      let trait2 = traits[Math.floor(Math.random() * traits.length)]
      if (trait2 === trait1) trait2 = 'Unique'
      const percent = Math.floor(Math.random() * 41) + 60
      await reply(`🎭 *CHARACTER of ${target}*\n\nMain Trait: ${trait1}\nSecond Trait: ${trait2}\nEnergy: ${percent}%\n\n${target} is ${trait1.toLowerCase()} and ${trait2.toLowerCase()}. A true BLOOD POISON character!\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "howgay",
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      const target = getTargetName(m, args, text)
      const percent = Math.floor(Math.random() * 101)
      await reply(`🌈 *HOW GAY - ${target}*\n\n${target} is ${percent}% gay!\n${'🌈'.repeat(Math.ceil(percent / 20))}\n\nJust for fun! 🩸 BLOOD POISON`)
    }
  },

  {
    name: "compatibility",
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid || []
      if (mentioned.length < 2 && !text.includes('+')) return reply(`❌ Usage: .compatibility @user1 @user2\nOr: .compatibility John + Mary`)
      let n1 = '', n2 = ''
      if (mentioned.length >= 2) { n1 = '@' + mentioned[0].split('@')[0]; n2 = '@' + mentioned[1].split('@')[0] }
      else { const p = text.split('+').map(s => s.trim()); n1 = p[0]; n2 = p[1] }
      const percent = Math.floor(Math.random() * 101)
      await reply(`💞 *COMPATIBILITY*\n\n${n1} + ${n2}\nCompatibility: ${percent}%\n\n${percent >= 80 ? 'Soulmates!' : percent >= 50 ? 'Good match!' : 'Just friends.'}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "choose",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .choose <option1> | <option2> | <option3>\nExample: .choose Rice | Beans | Yam`)
      const options = text.split('|').map(s => s.trim()).filter(Boolean)
      if (options.length < 2) return reply(`❌ Give at least 2 options separated by |\nExample: .choose Rice | Beans`)
      const picked = options[Math.floor(Math.random() * options.length)]
      await reply(`🎯 *CHOOSE*\n\nOptions: ${options.join(', ')}\n\nI choose: *${picked}*\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "riddle",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const r = RIDDLES[Math.floor(Math.random() * RIDDLES.length)]
      await reply(`🧩 *RIDDLE (${RIDDLES.length} total)*\n\n${r.q}\n\nThink... Answer: *${r.a}*\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "quiz",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      try {
        const res = await axios.get('https://opentdb.com/api.php?amount=1&type=multiple', { timeout: 10000 })
        const q = res.data?.results?.[0]
        if (!q) throw new Error('No quiz')
        const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        const options = [...q.incorrect_answers, q.correct_answer].sort(() => Math.random() - 0.5)
        let msg = `❓ *QUIZ - ${decode(q.category)}*\n\n${decode(q.question)}\n\n`
        options.forEach((o, i) => { msg += `${String.fromCharCode(65 + i)}. ${decode(o)}\n` })
        msg += `\nDifficulty: ${q.difficulty}\nAnswer: ${decode(q.correct_answer)}\n🩸 BLOOD POISON`
        await reply(msg)
      } catch {
        await reply(`❓ *QUIZ*\n\nWhat is the capital of Nigeria?\nA. Lagos\nB. Abuja\nC. Kano\nD. Ibadan\n\nAnswer: B. Abuja\n🩸 BLOOD POISON`)
      }
    }
  },
