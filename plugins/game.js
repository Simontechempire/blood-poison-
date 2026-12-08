const fs = require('fs')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const games = new Map()
const scores = new Map()

const getScore = (id) => {
  if (!scores.has(id)) scores.set(id, { wins: 0, losses: 0, points: 0 })
  return scores.get(id)
}

const renderBoard = (board) => {
  return `${board[0] || '1'} | ${board[1] || '2'} | ${board[2] || '3'}\n---------\n${board[3] || '4'} | ${board[4] || '5'} | ${board[5] || '6'}\n---------\n${board[6] || '7'} | ${board[7] || '8'} | ${board[8] || '9'}`
}

// ── POLL CLICK HANDLER - Call this from index.js ──
// In index.js messages.upsert, before handle():
// const { handlePoll } = require('./plugins/games.js')
// const handled = await handlePoll(sock, m)
// if (handled) return
async function handlePoll(sock, m) {
  try {
    const pollUpdate = m.message?.pollUpdateMessage
    if (!pollUpdate) return false
    const from = m.key.remoteJid
    const sender = m.key.participant || m.key.remoteJid
    // Find game by poll ID
    for (const [key, game] of games.entries()) {
      if (game.pollId && pollUpdate.pollCreationMessageKey?.id === game.pollId) {
        // Get selected option
        const selected = pollUpdate.vote?.selectedOptions?.[0]
        if (selected === undefined) return true
        // Route to correct game
        if (game.type === 'ttt') {
          await playTTT(sock, from, m, sender, game, selected)
          return true
        }
        if (game.type === 'quiz') {
          await playQuizPoll(sock, from, m, sender, game, selected)
          return true
        }
        if (game.type === 'rps') {
          await playRPSPoll(sock, from, m, sender, game, selected)
          return true
        }
        if (game.type === 'guess') {
          await playGuessPoll(sock, from, m, sender, game, selected)
          return true
        }
      }
    }
    return false
  } catch (e) { console.log("Poll error:", e.message); return false }
}

async function playTTT(sock, from, m, sender, game, selectedIndex) {
  const board = game.board
  // Poll options are empty cells only, selectedIndex maps to empty list
  const empty = board.map((c, i) => c === '' ? i : -1).filter(i => i !== -1)
  const pos = empty[selectedIndex]
  if (pos === undefined) return
  board[pos] = 'X'
  const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
  const check = (p) => wins.some(w => w.every(i => board[i] === p))
  const s = getScore(sender)
  if (check('X')) {
    game.finished = true
    s.wins++; s.points += 10
    await sock.sendMessage(from, { text: `🎉 *YOU WIN!*\n\n${renderBoard(board)}\n\nYou beat BLOOD POISON!\nPoints: ${s.points} | Wins: ${s.wins}\n🩸 BLOOD POISON\n\nPlay again: .tictactoe` }, { quoted: m })
    return
  }
  if (board.every(c => c !== '')) {
    game.finished = true
    await sock.sendMessage(from, { text: `🤝 *DRAW!*\n\n${renderBoard(board)}\n🩸 BLOOD POISON` }, { quoted: m })
    return
  }
  // Bot move
  const empty2 = board.map((c, i) => c === '' ? i : -1).filter(i => i !== -1)
  const botPos = empty2[Math.floor(Math.random() * empty2.length)]
  board[botPos] = 'O'
  if (check('O')) {
    game.finished = true
    s.losses++
    await sock.sendMessage(from, { text: `😈 *BOT WINS!*\n\n${renderBoard(board)}\n\nBLOOD POISON beat you!\nWins: ${s.wins} | Losses: ${s.losses}\n🩸 BLOOD POISON` }, { quoted: m })
    return
  }
  if (board.every(c => c !== '')) {
    game.finished = true
    await sock.sendMessage(from, { text: `🤝 *DRAW!*\n\n${renderBoard(board)}\n🩸 BLOOD POISON` }, { quoted: m })
    return
  }
  // Send next poll with remaining cells
  const remaining = board.map((c, i) => c === '' ? `Position ${i + 1}` : null).filter(Boolean)
  const sent = await sock.sendMessage(from, {
    poll: { name: `❌⭕ TICTACTOE - Your Turn (X)\nBoard:\n${renderBoard(board)}\nTap a position below 👇`, values: remaining, selectableCount: 1 }
  }, { quoted: m })
  game.pollId = sent.key.id
}

async function playQuizPoll(sock, from, m, sender, game, selectedIndex) {
  const correct = game.q.ans
  const s = getScore(sender)
  game.finished = true
  if (selectedIndex === correct) {
    s.wins++; s.points += 10
    await sock.sendMessage(from, { text: `✅ *CORRECT!*\n\nAnswer: ${game.q.opts[correct]}\nPoints: ${s.points} | Wins: ${s.wins}\nPlay again: .quizgame\n🩸 BLOOD POISON` }, { quoted: m })
  } else {
    await sock.sendMessage(from, { text: `❌ *WRONG!*\n\nYour answer: ${game.q.opts[selectedIndex]}\nCorrect: ${game.q.opts[correct]}\nPlay again: .quizgame\n🩸 BLOOD POISON` }, { quoted: m })
  }
}

async function playRPSPoll(sock, from, m, sender, game, selectedIndex) {
  const choices = ['rock', 'paper', 'scissors']
  const userNorm = choices[selectedIndex]
  const bot = choices[Math.floor(Math.random() * 3)]
  const s = getScore(sender)
  let result = ''
  if (userNorm === bot) result = '🤝 Draw!'
  else if ((userNorm === 'rock' && bot === 'scissors') || (userNorm === 'paper' && bot === 'rock') || (userNorm === 'scissors' && bot === 'paper')) { result = '🎉 You Win!'; s.wins++; s.points += 5 }
  else { result = '😈 Bot Wins!'; s.losses++ }
  game.finished = true
  await sock.sendMessage(from, { text: `✊✋✌️ *RPS*\n\nYou: ${userNorm}\nBot: ${bot}\n\nResult: ${result}\nPoints: ${s.points}\n🩸 BLOOD POISON` }, { quoted: m })
}

async function playGuessPoll(sock, from, m, sender, game, selectedIndex) {
  const guess = selectedIndex + 1
  game.tries++
  const s = getScore(sender)
  if (guess === game.num) {
    game.finished = true
    s.wins++; s.points += 20 - game.tries
    await sock.sendMessage(from, { text: `🎉 *CORRECT!*\n\nNumber was: ${game.num}\nTries: ${game.tries}\nPoints: ${s.points}\n🩸 BLOOD POISON` }, { quoted: m })
    return
  }
  if (game.tries >= 3) {
    game.finished = true
    await sock.sendMessage(from, { text: `💀 *GAME OVER*\n\nNumber was: ${game.num}\nPlay again: .guess\n🩸 BLOOD POISON` }, { quoted: m })
    return
  }
  const sent = await sock.sendMessage(from, {
    poll: { name: `🔢 GUESS - ${guess < game.num ? 'Too low! Go higher ⬆️' : 'Too high! Go lower ⬇️'}\nTries left: ${3 - game.tries}\nTap your next guess 👇`, values: ['1','2','3','4','5','6','7','8','9','10'], selectableCount: 1 }
  }, { quoted: m })
  game.pollId = sent.key.id
}

module.exports = [

  {
    name: "tictactoe",
    alias: ["ttt"],
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const key = from + '_' + sender
      const existing = games.get(key)
      // If game exists and user typed number, play via text (fallback)
      if (args[0] && existing && existing.type === 'ttt' && !existing.finished) {
        const pos = parseInt(args[0]) - 1
        if (isNaN(pos) || pos < 0 || pos > 8) return reply(`❌ Choose 1-9.`)
        if (existing.board[pos] !== '') return reply(`❌ Position ${pos + 1} already taken.`)
        // Use same logic via poll handler helper - convert to fake poll
        const empty = existing.board.map((c, i) => c === '' ? i : -1).filter(i => i !== -1)
        const idx = empty.indexOf(pos)
        await playTTT(sock, from, m, sender, existing, idx)
        return
      }
      if (existing && existing.type === 'ttt' && !existing.finished) {
        return reply(`❌ You already have a game running.\n\n${renderBoard(existing.board)}\n\nTap a button below or type .tictactoe <1-9>`)
      }
      // Start new game - WITH BOTTOM CLICK POLL
      const board = Array(9).fill('')
      const game = { type: 'ttt', board, finished: false, pollId: null }
      games.set(key, game)
      await reply(`❌⭕ *TICTACTOE*\n\nYou are X. Bot is O.\nTap a position below 👇 to play!`)
      const sent = await sock.sendMessage(from, {
        poll: { name: `❌⭕ TICTACTOE - Tap to Play\nBoard:\n${renderBoard(board)}`, values: ['Position 1','Position 2','Position 3','Position 4','Position 5','Position 6','Position 7','Position 8','Position 9'], selectableCount: 1 }
      }, { quoted: m })
      game.pollId = sent.key.id
    }
  },

  {
    name: "chess",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`♟️ *CHESS*\n\nBoard:\n♜ ♞ ♝ ♛ ♚ ♝ ♞ ♜\n♟ ♟ ♟ ♟ ♟ ♟ ♟ ♟\n□ □ □ □ □ □ □ □\n□ □ □ □ □ □ □ □\n□ □ □ □ □ □ □ □\n□ □ □ □ □ □ □ □\n♙ ♙ ♙ ♙ ♙ ♙ ♙ ♙\n♖ ♘ ♗ ♕ ♔ ♗ ♘ ♖\n\nWhite to move.\nUse .tictactoe for playable game with buttons.\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "hangman",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const key = from + '_' + sender
      const words = ['BLOOD', 'POISON', 'NIGERIA', 'LAGOS', 'PYTHON', 'WHATSAPP', 'JAVASCRIPT', 'FOOTBALL', 'MUSIC', 'DANGER', 'VAMPIRE', 'DRAGON', 'FIRE', 'POWER']
      let game = games.get(key)
      // FIX: If user typed letter and game exists, play. If no game, start. If game exists and no letter, show status, do NOT overwrite.
      if (game && game.type === 'hangman' && !game.finished && args[0]) {
        const letter = args[0].toUpperCase()[0]
        if (!/[A-Z]/.test(letter)) return reply(`❌ Guess a letter A-Z.`)
        if (game.guessed.includes(letter)) return reply(`❌ You already guessed ${letter}.\nGuessed: ${game.guessed.join(', ')}`)
        game.guessed.push(letter)
        if (!game.word.includes(letter)) game.wrong++
        const display = game.word.split('').map(c => game.guessed.includes(c) ? c : '_').join(' ')
        if (!display.includes('_')) {
          game.finished = true
          const s = getScore(sender); s.wins++; s.points += 15
          return reply(`🎉 *YOU WIN HANGMAN!*\n\nWord: ${game.word}\nPoints: ${s.points}\n🩸 BLOOD POISON`)
        }
        if (game.wrong >= 6) {
          game.finished = true
          return reply(`💀 *GAME OVER*\n\nWord was: ${game.word}\n🩸 BLOOD POISON`)
        }
        const stages = ['😀', '😐', '😟', '😨', '😰', '💀']
        // Send poll with remaining letters as bottom click
        const remaining = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(l => !game.guessed.includes(l))
        await reply(`🎯 *HANGMAN*\n\nWord: ${display}\n${stages[game.wrong]} Lives left: ${6 - game.wrong}\nGuessed: ${game.guessed.join(', ')}\n\nTap a letter below 👇 or type .hangman <letter>`)
        await sock.sendMessage(from, { poll: { name: `🎯 HANGMAN - Tap a Letter`, values: remaining.slice(0, 10), selectableCount: 1 } }, { quoted: m })
        return
      }
      if (game && game.type === 'hangman' && !game.finished && !args[0]) {
        const display = game.word.split('').map(c => game.guessed.includes(c) ? c : '_').join(' ')
        return reply(`🎯 *HANGMAN - Game in progress*\n\nWord: ${display}\nLives left: ${6 - game.wrong}\nGuessed: ${game.guessed.join(', ') || 'None'}\n\nGuess: .hangman <letter>`)
      }
      // Start new
      const word = words[Math.floor(Math.random() * words.length)]
      game = { type: 'hangman', word, guessed: [], wrong: 0, finished: false }
      games.set(key, game)
      await reply(`🎯 *HANGMAN*\n\nWord: ${'_ '.repeat(word.length)}\nLives: 6\n\nGuess: .hangman <letter>\nExample: .hangman A\n🩸 BLOOD POISON`)
      await sock.sendMessage(from, { poll: { name: `🎯 HANGMAN - Tap a Letter to Start`, values: ['A','B','C','D','E','F','G','H','I','J'], selectableCount: 1 } }, { quoted: m })
    }
  },

  {
    name: "snake",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🐍 *SNAKE*\n\n🟩🟩🟩🟩🟩🟩🟩🟩\n🟩🟩🐍🟩🟩🍎🟩🟩\n🟩🟩🟩🟩🟩🟩🟩🟩\n🟩🍎🟩🟩🟩🟩🟩🟩\n🟩🟩🟩🟩🐍🟩🟩🟩\n\nUse .slots or .dice for real points.\n🩸 BLOOD POISON`)
      await sock.sendMessage(from, { poll: { name: `🐍 SNAKE - Choose Direction`, values: ['⬆️ Up', '⬇️ Down', '⬅️ Left', '➡️ Right'], selectableCount: 1 } }, { quoted: m })
    }
  },

  {
    name: "quizgame",
    alias: ["trivia"],
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const key = from + '_' + sender
      const questions = [
        { q: "What is the capital of Nigeria?", opts: ["Lagos", "Abuja", "Kano", "Ibadan"], ans: 1 },
        { q: "What is 5 + 7?", opts: ["10", "11", "12", "13"], ans: 2 },
        { q: "Which animal is known as man's best friend?", opts: ["Cat", "Dog", "Parrot", "Horse"], ans: 1 },
        { q: "What color is blood?", opts: ["Blue", "Green", "Red", "Yellow"], ans: 2 },
        { q: "How many days in a week?", opts: ["5", "6", "7", "8"], ans: 2 },
        { q: "What is the largest planet?", opts: ["Mars", "Earth", "Jupiter", "Venus"], ans: 2 },
        { q: "Who created BLOOD POISON bot?", opts: ["Mark", "Faceless Tech", "Elon", "John"], ans: 1 },
        { q: "What is 10 x 10?", opts: ["10", "100", "1000", "20"], ans: 1 }
      ]
      let game = games.get(key)
      // FIX: If game exists and user typed answer, check it, do NOT start new game
      if (game && game.type === 'quiz' && !game.finished && args[0]) {
        const choice = args[0].toUpperCase().charCodeAt(0) - 65
        if (choice < 0 || choice > 3) return reply(`❌ Choose A, B, C or D`)
        game.finished = true
        const s = getScore(sender)
        if (choice === game.q.ans) { s.wins++; s.points += 10; return reply(`✅ *CORRECT!*\n\nAnswer: ${game.q.opts[game.q.ans]}\nPoints: ${s.points}\nPlay again: .quizgame\n🩸 BLOOD POISON`) }
        else return reply(`❌ *WRONG!*\n\nYour answer: ${game.q.opts[choice]}\nCorrect: ${game.q.opts[game.q.ans]}\nPlay again: .quizgame\n🩸 BLOOD POISON`)
      }
      if (game && game.type === 'quiz' && !game.finished && !args[0]) {
        return reply(`❓ *QUIZ - Game in progress*\n\n${game.q.q}\n\nAnswer by tapping below or type .quizgame A/B/C/D`)
      }
      // Start new with POLL buttons
      const q = questions[Math.floor(Math.random() * questions.length)]
      game = { type: 'quiz', q, finished: false, pollId: null }
      games.set(key, game)
      await reply(`❓ *QUIZ GAME*\n\n${q.q}\n\nTap your answer below 👇`)
      const sent = await sock.sendMessage(from, { poll: { name: `❓ ${q.q}`, values: q.opts, selectableCount: 1 } }, { quoted: m })
      game.pollId = sent.key.id
    }
  },

  {
    name: "rps",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const key = from + '_' + sender
      if (!args[0]) {
        // Show POLL bottom buttons
        const game = { type: 'rps', finished: false, pollId: null }
        games.set(key, game)
        await reply(`✊✋✌️ *ROCK PAPER SCISSORS*\n\nTap your choice below 👇`)
        const sent = await sock.sendMessage(from, { poll: { name: `✊✋✌️ Choose: Rock, Paper or Scissors?`, values: ['✊ Rock', '✋ Paper', '✌️ Scissors'], selectableCount: 1 } }, { quoted: m })
        game.pollId = sent.key.id
        return
      }
      const user = args[0].toLowerCase()
      const userNorm = user === 'r' ? 'rock' : user === 'p' ? 'paper' : user === 's' ? 'scissors' : user
      if (!['rock', 'paper', 'scissors'].includes(userNorm)) return reply(`❌ Choose rock, paper or scissors.`)
      const choices = ['rock', 'paper', 'scissors']
      const bot = choices[Math.floor(Math.random() * 3)]
      const s = getScore(sender)
      let result = ''
      if (userNorm === bot) result = '🤝 Draw!'
      else if ((userNorm === 'rock' && bot === 'scissors') || (userNorm === 'paper' && bot === 'rock') || (userNorm === 'scissors' && bot === 'paper')) { result = '🎉 You Win!'; s.wins++; s.points += 5 }
      else { result = '😈 Bot Wins!'; s.losses++ }
      await reply(`✊✋✌️ *RPS*\n\nYou: ${userNorm}\nBot: ${bot}\n\nResult: ${result}\nPoints: ${s.points}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "guess",
    alias: ["number"],
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const key = from + '_' + sender
      let game = games.get(key)
      // FIX: If game exists and user typed number, play, do NOT restart
      if (game && game.type === 'guess' && !game.finished && args[0]) {
        const guess = parseInt(args[0])
        if (isNaN(guess) || guess < 1 || guess > 10) return reply(`❌ Guess 1-10.`)
        game.tries++
        if (guess === game.num) {
          game.finished = true
          const s = getScore(sender); s.wins++; s.points += 20 - game.tries
          return reply(`🎉 *CORRECT!*\n\nNumber was: ${game.num}\nTries: ${game.tries}\nPoints: ${s.points}\n🩸 BLOOD POISON`)
        }
        if (game.tries >= 3) {
          game.finished = true
          return reply(`💀 *GAME OVER*\n\nNumber was: ${game.num}\nPlay again: .guess\n🩸 BLOOD POISON`)
        }
        await reply(`${guess < game.num ? '📈 Too low! Go higher.' : '📉 Too high! Go lower.'}\nTries left: ${3 - game.tries}`)
        const sent = await sock.sendMessage(from, { poll: { name: `🔢 GUESS - Tap your next number 👇`, values: ['1','2','3','4','5','6','7','8','9','10'], selectableCount: 1 } }, { quoted: m })
        game.pollId = sent.key.id
        return
      }
      if (game && game.type === 'guess' && !game.finished && !args[0]) {
        return reply(`🔢 *GUESS - Game in progress*\n\nI am thinking 1-10.\nTries used: ${game.tries}/3\nTap below or type .guess <number>`)
      }
      // Start new with POLL
      const num = Math.floor(Math.random() * 10) + 1
      game = { type: 'guess', num, tries: 0, finished: false, pollId: null }
      games.set(key, game)
      await reply(`🔢 *GUESS THE NUMBER*\n\nI am thinking 1-10.\nTap a number below 👇`)
      const sent = await sock.sendMessage(from, { poll: { name: `🔢 GUESS - Tap a number 1-10`, values: ['1','2','3','4','5','6','7','8','9','10'], selectableCount: 1 } }, { quoted: m })
      game.pollId = sent.key.id
    }
  },

  {
    name: "wordgame",
    alias: ["scramble"],
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const key = from + '_' + sender
      const words = ['BLOOD', 'POISON', 'NIGERIA', 'LAGOS', 'PYTHON', 'DANGER', 'FIRE', 'POWER', 'MUSIC', 'PHONE']
      let game = games.get(key)
      if (game && game.type === 'scramble' && !game.finished && args[0]) {
        const guess = args[0].toUpperCase()
        if (guess === game.word) {
          game.finished = true
          const s = getScore(sender); s.wins++; s.points += 10
          return reply(`🎉 *CORRECT!*\n\nWord was: ${game.word}\nPoints: ${s.points}\nPlay again: .wordgame\n🩸 BLOOD POISON`)
        } else {
          return reply(`❌ Wrong! Try again.\nScrambled: ${game.scrambled}\nHint: Starts with ${game.word[0]}\n🩸 BLOOD POISON`)
        }
      }
      if (game && game.type === 'scramble' && !game.finished && !args[0]) {
        return reply(`🔤 *WORD SCRAMBLE - In progress*\n\nScrambled: ${game.scrambled}\nUnscramble: .wordgame <word>`)
      }
      const word = words[Math.floor(Math.random() * words.length)]
      const scrambled = word.split('').sort(() => Math.random() - 0.5).join('')
      game = { type: 'scramble', word, scrambled, finished: false }
      games.set(key, game)
      return reply(`🔤 *WORD SCRAMBLE*\n\nScrambled: ${scrambled}\nHint: ${word.length} letters\n\nUnscramble: .wordgame <word>\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "memory",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const key = from + '_' + sender
      let game = games.get(key)
      if (game && game.type === 'memory' && !game.finished && args[0]) {
        if (args[0] === game.num) {
          game.finished = true
          const s = getScore(sender); s.wins++; s.points += 15
          return reply(`🎉 *CORRECT!*\n\nNumber was: ${game.num}\nPoints: ${s.points}\n🩸 BLOOD POISON`)
        } else {
          game.finished = true
          return reply(`❌ *WRONG!*\n\nNumber was: ${game.num}\nYour answer: ${args[0]}\nPlay again: .memory\n🩸 BLOOD POISON`)
        }
      }
      if (game && game.type === 'memory' && !game.finished && !args[0]) {
        return reply(`🧠 *MEMORY - Waiting for your answer*\n\nType .memory <number>`)
      }
      const num = Math.floor(1000 + Math.random() * 9000).toString()
      game = { type: 'memory', num, finished: false }
      games.set(key, game)
      await reply(`🧠 *MEMORY GAME*\n\nRemember this number: *${num}*\n\nYou have 10 seconds...\nType .memory to continue.`)
      setTimeout(async () => {
        try { await sock.sendMessage(from, { text: `🧠 *MEMORY GAME - NOW RECALL*\n\nWhat was the number?\nAnswer: .memory <number>\n🩸 BLOOD POISON` }) } catch {}
      }, 10000)
    }
  },

  {
    name: "slots",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const emojis = ['🍒', '🍋', '🩸', '💎', '🔥', '⭐', '🍇', '💰']
      const r1 = emojis[Math.floor(Math.random() * emojis.length)]
      const r2 = emojis[Math.floor(Math.random() * emojis.length)]
      const r3 = emojis[Math.floor(Math.random() * emojis.length)]
      const s = getScore(sender)
      let result = '', points = 0
      if (r1 === r2 && r2 === r3) {
        if (r1 === '🩸') { result = '🎉 JACKPOT! TRIPLE BLOOD! +100 points'; points = 100 }
        else if (r1 === '💎') { result = '💎 DIAMOND JACKPOT! +50 points'; points = 50 }
        else { result = '🎉 JACKPOT! +30 points'; points = 30 }
        s.wins++; s.points += points
      } else if (r1 === r2 || r2 === r3 || r1 === r3) {
        result = '✅ Two match! +5 points'; points = 5; s.points += 5
      } else {
        result = '❌ No match. Try again!'; s.losses++
      }
      await reply(`🎰 *SLOTS*\n\n| ${r1} | ${r2} | ${r3} |\n\n${result}\nPoints: ${s.points} | Wins: ${s.wins}\n🩸 BLOOD POISON`)
      await sock.sendMessage(from, { poll: { name: `🎰 SLOTS - Play Again?`, values: ['🎰 Spin Again', '❌ Stop'], selectableCount: 1 } }, { quoted: m })
    }
  },

  {
    name: "dice",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const sides = parseInt(args[0]) || 6
      if (sides < 2 || sides > 100) return reply(`❌ Dice sides must be 2-100.`)
      const roll = Math.floor(Math.random() * sides) + 1
      const diceEmojis = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']
      const emoji = sides === 6 ? diceEmojis[roll - 1] : '🎲'
      const s = getScore(sender)
      if (roll === sides) { s.points += 10; s.wins++ }
      await reply(`🎲 *DICE (${sides} sides)*\n\nRolled: ${emoji} ${roll}\n${roll === sides ? '🎉 MAX ROLL! +10 points' : ''}\nPoints: ${s.points}\n🩸 BLOOD POISON`)
      await sock.sendMessage(from, { poll: { name: `🎲 DICE - Roll Again?`, values: ['🎲 Roll Again', '❌ Stop'], selectableCount: 1 } }, { quoted: m })
    }
  },

  {
    name: "coinflip",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      if (!args[0]) {
        await reply(`🪙 *COINFLIP*\n\nTap Heads or Tails below 👇`)
        await sock.sendMessage(from, { poll: { name: `🪙 COINFLIP - Heads or Tails?`, values: ['👑 Heads', '🪙 Tails'], selectableCount: 1 } }, { quoted: m })
        return
      }
      const guess = args[0].toLowerCase()
      const result = Math.random() > 0.5 ? 'heads' : 'tails'
      const emoji = result === 'heads' ? '👑' : '🪙'
      const s = getScore(sender)
      let msg = `🪙 *COINFLIP*\n\nResult: ${emoji} ${result.toUpperCase()}\n`
      if (guess) {
        const guessNorm = guess === 'h' ? 'heads' : guess === 't' ? 'tails' : guess
        if (guessNorm === result) { msg += `🎉 You guessed correctly! +5 points\n`; s.wins++; s.points += 5 }
        else { msg += `❌ You guessed ${guessNorm}. Wrong!\n`; s.losses++ }
      }
      msg += `Points: ${s.points}\n🩸 BLOOD POISON`
      await reply(msg)
    }
  },

  {
    name: "basketball",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const scored = Math.random() > 0.4
      const s = getScore(sender)
      if (scored) { s.wins++; s.points += 5; await reply(`🏀 *BASKETBALL*\n\n🎉 SCORE! Swish! +5 points\nPoints: ${s.points}\n🩸 BLOOD POISON`) }
      else { s.losses++; await reply(`🏀 *BASKETBALL*\n\n❌ Miss! Airball!\nPoints: ${s.points}\nTry again: .basketball\n🩸 BLOOD POISON`) }
      await sock.sendMessage(from, { poll: { name: `🏀 BASKETBALL - Shoot Again?`, values: ['🏀 Shoot Again', '❌ Stop'], selectableCount: 1 } }, { quoted: m })
    }
  },

  {
    name: "football",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const scored = Math.random() > 0.4
      const s = getScore(sender)
      if (scored) { s.wins++; s.points += 5; await reply(`⚽ *FOOTBALL*\n\n🎉 GOAL! +5 points\nPoints: ${s.points}\n🩸 BLOOD POISON`) }
      else { s.losses++; await reply(`⚽ *FOOTBALL*\n\n❌ Saved!\nPoints: ${s.points}\n🩸 BLOOD POISON`) }
      await sock.sendMessage(from, { poll: { name: `⚽ FOOTBALL - Shoot Again?`, values: ['⚽ Shoot Again', '❌ Stop'], selectableCount: 1 } }, { quoted: m })
    }
  },

  {
    name: "basket",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const scored = Math.random() > 0.5
      const s = getScore(sender)
      if (scored) { s.points += 5; s.wins++; await reply(`🏀 *BASKET*\n\n🎉 Basket! Score!\nPoints: ${s.points}\n🩸 BLOOD POISON`) }
      else { await reply(`🏀 *BASKET*\n\n❌ Miss!\nPoints: ${s.points}\n🩸 BLOOD POISON`) }
    }
  },

  {
    name: "reactiongame",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const words = ['BLOOD', 'POISON', 'FIRE', 'SPEED', 'GO', 'NOW']
      const word = words[Math.floor(Math.random() * words.length)]
      await reply(`⚡ *REACTION GAME*\n\nWord to type: *${word}*\n\nWait for GO...`)
      setTimeout(async () => {
        try { await sock.sendMessage(from, { text: `⚡ *GO! GO! GO!*\n\nType: .reactiongame ${word}\nFastest wins!\n🩸 BLOOD POISON` }) } catch {}
      }, 3000)
    }
  },

  {
    name: "challenge",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const challenges = [
        "Send .menu to 3 groups!",
        "Win 3 games in a row!",
        "Get 100 points in slots!",
        "Win TicTacToe against the bot!",
        "Solve 3 riddles!",
        "Get 5 correct quiz answers!",
        "Win Hangman without losing a life!",
        "Roll a 6 on dice 3 times!",
        "Win Rock Paper Scissors 3 times in a row!",
        "Guess the number in 1 try!"
      ]
      await reply(`🏆 *CHALLENGE*\n\nYour challenge: ${challenges[Math.floor(Math.random() * challenges.length)]}\n\nComplete it and tell the group!\n🩸 BLOOD POISON`)
      await sock.sendMessage(from, { poll: { name: `🏆 CHALLENGE - Accept?`, values: ['✅ Accept Challenge', '🔄 New Challenge', '❌ Decline'], selectableCount: 1 } }, { quoted: m })
    }
  },

  {
    name: "myscore",
    alias: ["score", "mypoints"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const s = getScore(sender)
      await reply(`🏆 *MY SCORE*\n\nWins: ${s.wins}\nLosses: ${s.losses}\nPoints: ${s.points}\n\nPlay more to earn points!\n🩸 BLOOD POISON`)
    }
  },

]

module.exports.handlePoll = handlePoll
module.exports.games = games
module.exports.scores = scores
