const getTargetName = (m, args, text) => {
  const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
  if (mentioned) return '@' + mentioned.split('@')[0]
  const quoted = m.message?.extendedTextMessage?.contextInfo?.participant
  if (quoted) return '@' + quoted.split('@')[0]
  if (args[0]) return args[0]
  if (text) return text
  return 'You'
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

const TRUTHS = [
  "What is your biggest secret that nobody knows?",
  "What is the most embarrassing thing you have ever done?",
  "Who is your current crush?",
  "What is one lie you told your parents?",
  "What is your biggest fear?",
  "Have you ever cheated in an exam?",
  "What is the worst thing you have said about someone?",
  "Who was your first love?",
  "Have you ever stalked your ex on social media?",
  "What is your biggest insecurity?",
  "Have you ever cried over a movie? Which one?",
  "What is the worst gift you have ever received?",
  "What is your guilty pleasure song?",
  "Have you ever broken something and blamed someone else?",
  "What is the longest you have gone without showering?",
  "What is your biggest regret?",
  "Have you ever eaten food that fell on the floor?",
  "What is your weirdest habit?",
  "Have you ever been caught lying?",
  "What is your most embarrassing nickname?",
  "What is the strangest thing you have Googled?",
  "What is your biggest turn-off?",
  "What is the last lie you told?",
  "What is your worst habit?",
  "What is the most trouble you have ever been in?",
  "Have you ever copied homework?",
  "Have you ever been in love with two people at once?",
  "Have you ever talked to yourself in the mirror?",
  "What is your biggest fantasy?",
  "What is the worst hairstyle you have ever had?"
]

const DARES = [
  "Send a voice note singing your favourite song.",
  "Change your profile picture to a funny face for 1 hour.",
  "Text your crush 'Hi' right now.",
  "Do 10 push-ups and send proof.",
  "Speak in a funny accent for the next 5 messages.",
  "Send your last photo in your gallery to the group.",
  "Dance to a song and send a video.",
  "Eat a spoon of pepper and record it.",
  "Write 'BLOOD POISON' as your status for today.",
  "Take a selfie making your funniest face and send it.",
  "Do your best impression of a goat and send a voice note.",
  "Speak only in emojis for the next 3 messages.",
  "Send a video of you doing your best dance move.",
  "Wear your clothes backwards for the next photo.",
  "Do 20 squats and send a video.",
  "Sing the national anthem in a voice note.",
  "Speak like a robot for the next 3 messages.",
  "Send your screen time screenshot to the group.",
  "Draw yourself with your eyes closed and send it.",
  "Say the alphabet backwards in a voice note.",
  "Send a voice note whispering 'BLOOD POISON is watching'.",
  "Change your name to 'BLOOD POISON FAN' for 1 hour.",
  "Do 15 jumping jacks on camera.",
  "Act like a baby for the next 2 messages.",
  "Write a poem about BLOOD POISON and send it.",
  "Send your most embarrassing childhood photo.",
  "Speak in Yoruba / Igbo / Hausa for the next 3 messages.",
  "Send the 5th photo in your gallery, no cheating.",
  "Do a plank for 30 seconds and send proof.",
  "Send a photo of your room right now, no cleaning."
]

const JOKES = [
  "Why did the chicken cross the road? To get to the other side!",
  "Why don't skeletons fight each other? They don't have the guts!",
  "Why did the math book look sad? It had too many problems.",
  "What do you call a fish without eyes? A fsh!",
  "Why did the bicycle fall over? It was two-tired!",
  "What do you call cheese that is not yours? Nacho cheese!",
  "Why did the student eat his homework? His teacher said it was a piece of cake!",
  "What do you call a bear with no teeth? A gummy bear!",
  "Why don't eggs tell jokes? They would crack each other up!",
  "Why did the tomato turn red? Because it saw the salad dressing!",
  "What do you call a fake noodle? An impasta!",
  "Why did the cookie go to the doctor? It felt crumby!",
  "Why did the banana go to the doctor? It was not peeling well!",
  "Why did the computer go to the doctor? It had a virus!",
  "What do you call a dog that does magic? A labracadabrador!",
  "Why did the skeleton go to the party alone? He had no body to go with him!",
  "Why did the kid bring a ladder to school? He wanted to go to high school!",
  "What do you call a lazy kangaroo? A pouch potato!",
  "Why did the orange stop? It ran out of juice!",
  "What do you call a pig that does karate? A pork chop!",
  "Why did the cow go to outer space? To see the Milky Way!",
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
  "Are you a parking ticket? Because you have FINE written all over you.",
  "Do you believe in love at first sight, or should I walk by again?",
  "If you were a vegetable, you'd be a cute-cumber.",
  "Are you a loan? Because you have my interest.",
  "Are you the sun? Because you brighten my whole day.",
  "If I could rearrange the alphabet, I'd put U and I together.",
  "Are you my phone charger? Because without you, I die.",
  "Are you a time traveler? Because I see you in my future.",
  "Are you a dictionary? Because you add meaning to my life.",
  "Are you a firework? Because you light up my sky.",
  "You must be tired, because you've been running through my mind all day.",
  "Are you a cat? Because you are purr-fect.",
  "Are you a vampire? Because you stole my heart and I don't want it back."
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
  "You are beautiful inside and out.",
  "You have a great sense of humour.",
  "You are a loyal friend.",
  "Your hard work is paying off.",
  "You are a blessing to everyone around you.",
  "Your creativity is amazing.",
  "You are stronger than you think.",
  "You have a pure heart.",
  "Your presence makes everything better.",
  "You are so talented.",
  "You are a natural leader.",
  "Your kindness is unmatched."
]

const INSULTS = [
  "You are so slow, even a snail overtakes you.",
  "If laziness was a job, you would be CEO.",
  "Your IQ is lower than your shoe size.",
  "You are like a cloud. When you disappear, it is a beautiful day.",
  "You have the charm of a wet sock.",
  "You are as useful as a screen door on a submarine.",
  "Your jokes are so dry, the Sahara is jealous.",
  "You are the human version of a loading screen.",
  "You are like a broken pencil, pointless.",
  "You are the reason aliens do not visit us.",
  "You are so slow, you make a turtle look like Usain Bolt.",
  "You are as sharp as a marble.",
  "You are the extra in every movie.",
  "Your singing could break glass, and not in a good way.",
  "You are so dramatic, Nollywood wants you.",
  "You are a walking red flag."
]

const ROASTS = [
  "Your phone battery lasts longer than your relationships.",
  "You are like a cloud. When you disappear, it is a beautiful day.",
  "Your selfies need a filter and a prayer.",
  "You have the personality of a wet sock.",
  "Even Google cannot find someone like you... and it finds everything.",
  "You are the reason shampoo has instructions.",
  "Your IQ test came back negative.",
  "You are as useless as the 'g' in lasagna.",
  "Your hairline is running away faster than your future.",
  "You are the human version of a software update nobody asked for.",
  "You are like a Monday, nobody likes you.",
  "You are the reason group chats go silent.",
  "You are like a cheap wig, everybody can see you are fake.",
  "You are so noisy, even your shadow is tired of you.",
  "Your face should be on a warning sign."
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
  { q: "What can fill a room without taking up space?", a: "Light" },
  { q: "What gets bigger the more you take away?", a: "A hole" },
  { q: "What has legs but cannot walk?", a: "A table" },
  { q: "What is always coming but never arrives?", a: "Tomorrow" },
  { q: "What can you break without touching it?", a: "A promise" },
  { q: "What has words but never speaks?", a: "A book" },
  { q: "What is so fragile that saying its name breaks it?", a: "Silence" }
]

module.exports = [
  {
    name: 'joke',
    desc: 'Random joke',
    run: async (sock, { from, m, reply }) => {
      await reply(`😂 *JOKE*\n\n${pick(JOKES)}\n\n🩸 BLOOD POISON`)
    }
  },
  {
    name: 'truth',
    desc: 'Truth question',
    run: async (sock, { from, m, reply }) => {
      await reply(`🤔 *TRUTH*\n\n${pick(TRUTHS)}\n\nReply with your answer! 🩸`)
    }
  },
  {
    name: 'dare',
    desc: 'Dare challenge',
    run: async (sock, { from, m, reply }) => {
      await reply(`😈 *DARE*\n\n${pick(DARES)}\n\nDo it or chicken out! 🩸`)
    }
  },
  {
    name: 'truthordare',
    alias: ['tod'],
    desc: 'Truth or Dare',
    run: async (sock, { from, m, args, reply }) => {
      const choice = (args[0] || '').toLowerCase()
      if (choice === 'truth') return reply(`🤔 *TRUTH*\n\n${pick(TRUTHS)}`)
      if (choice === 'dare') return reply(`😈 *DARE*\n\n${pick(DARES)}`)
      await reply(`🎲 *TRUTH OR DARE*\n\nType:\n.truth - for truth\n.dare - for dare\n\nOr type .tod truth / .tod dare`)
    }
  },
  {
    name: 'roast',
    desc: 'Roast someone',
    run: async (sock, { from, m, args, text, reply }) => {
      const target = getTargetName(m, args, text)
      await reply(`🔥 *ROAST FOR ${target}*\n\n${pick(ROASTS)}\n\n🩸 BLOOD POISON`)
    }
  },
  {
    name: 'insult',
    desc: 'Insult someone',
    run: async (sock, { from, m, args, text, reply }) => {
      const target = getTargetName(m, args, text)
      await reply(`💀 *INSULT FOR ${target}*\n\n${pick(INSULTS)}`)
    }
  },
  {
    name: 'compliment',
    alias: ['comp'],
    desc: 'Compliment someone',
    run: async (sock, { from, m, args, text, reply }) => {
      const target = getTargetName(m, args, text)
      await reply(`💖 *COMPLIMENT FOR ${target}*\n\n${pick(COMPLIMENTS)}\n\n🩸 You are loved!`)
    }
  },
  {
    name: 'pickup',
    alias: ['flirt', 'rizz'],
    desc: 'Pickup line',
    run: async (sock, { from, m, args, text, reply }) => {
      const target = getTargetName(m, args, text)
      await reply(`😍 *PICKUP LINE FOR ${target}*\n\n${pick(PICKUP_LINES)}\n\n🩸 BLOOD POISON`)
    }
  },
  {
    name: 'ship',
    desc: 'Ship two people',
    run: async (sock, { from, m, args, text, reply }) => {
      const names = text.split('+').map(s => s.trim()).filter(Boolean)
      const n1 = names[0] || 'You'
      const n2 = names[1] || 'Your Crush'
      const percent = Math.floor(Math.random() * 101)
      let msg = ''
      if (percent >= 90) msg = '💍 MARRIAGE MATERIAL! Wedding soon!'
      else if (percent >= 70) msg = '❤️ Strong love! Go for it!'
      else if (percent >= 50) msg = '💛 Maybe... Try harder!'
      else if (percent >= 30) msg = '😬 Low chance... Keep trying.'
      else msg = '💔 Nope. Run away!'
      const bar = '█'.repeat(Math.floor(percent / 10)) + '░'.repeat(10 - Math.floor(percent / 10))
      await reply(`💘 *SHIP*\n\n${n1} ❤️ ${n2}\n\nLove: ${percent}%\n[${bar}]\n${msg}\n\n🩸 BLOOD POISON`)
    }
  },
  {
    name: 'rate',
    desc: 'Rate someone',
    run: async (sock, { from, m, args, text, reply }) => {
      const target = getTargetName(m, args, text)
      const percent = Math.floor(Math.random() * 101)
      await reply(`⭐ *RATE*\n\n${target} is ${percent}% cool!\n\n🩸 BLOOD POISON`)
    }
  },
  {
    name: '8ball',
    alias: ['eightball', 'ask8'],
    desc: 'Magic 8ball',
    run: async (sock, { from, m, args, text, reply }) => {
      if (!text) return reply('❌ Ask a question: .8ball Will I be rich?')
      const answers = ['Yes definitely!', 'No way!', 'Maybe...', 'Ask again later', '100% YES!', 'Never!', 'The spirits say YES', 'Doubt it', 'Absolutely!', 'Run away!']
      await reply(`🎱 *8BALL*\n\nQ: ${text}\nA: ${pick(answers)}\n\n🩸 BLOOD POISON`)
    }
  },
  {
    name: 'riddle',
    desc: 'Random riddle',
    run: async (sock, { from, m, reply }) => {
      const r = pick(RIDDLES)
      await reply(`🧩 *RIDDLE*\n\n${r.q}\n\nReply .riddleanswer to see answer\n🩸 BLOOD POISON`)
    }
  },
  {
    name: 'meme',
    desc: 'Random meme text',
    run: async (sock, { from, m, reply }) => {
      const memes = ['When you send .menu and bot replies in 0.1s', 'Me waiting for my crush to reply...', 'When Render sleeps and bot dies', 'When someone deletes message but antidelete catches them']
      await reply(`😂 *MEME*\n\n${pick(memes)}\n\n🩸 BLOOD POISON`)
    }
  }
]
