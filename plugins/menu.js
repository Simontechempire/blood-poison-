const config = require('../config')
const { runtime } = require('../lib/functions')

function getMenu() {
  const up = runtime()
  const prefix = config.prefix || '.'
  return `
╭━ 🩸BLOOD POISON ━━━┈⊷
┃
┃ 👑 Owner : Faceless Tech
┃ 🤖 Bot : BLOOD POISON
┃ 📦 Version : 1.0.0
┃ 🔑 Prefix : ${prefix}
┃ 📶 Status : ONLINE
┃ ⏰ Uptime : ${up}
┃ 📜 Commands : 300
┃ 🌐 Platform : Render
┃
╰━━━┈⊷

╭━━━〔 01 GENERAL 〕━━━┈⊷
┃ ❯ .menu
┃ ❯ .help
┃ ❯ .allmenu
┃ ❯ .list
┃ ❯ .ping
┃ ❯ .alive
┃ ❯ .runtime
┃ ❯ .uptime
┃ ❯ .info
┃ ❯ .botinfo
┃ ❯ .owner
┃ ❯ .sc
┃ ❯ .support
┃ ❯ .rules
┃ ❯ .repo
┃ ❯ .script
┃ ❯ .version
┃ ❯ .status
┃ ❯ .profile
┃ ❯ .system
╰━━━┈⊷

╭━━━〔 02 OWNER 〕━━━┈⊷
┃ ❯ .restart
┃ ❯ .shutdown
┃ ❯ .broadcast
┃ ❯ .bc
┃ ❯ .block
┃ ❯ .unblock
┃ ❯ .ban
┃ ❯ .unban
┃ ❯ .setprefix
┃ ❯ .setname
┃ ❯ .setbio
┃ ❯ .setpp
┃ ❯ .join
┃ ❯ .leave
┃ ❯ .eval
┃ ❯ .exec
┃ ❯ .clearchat
┃ ❯ .backup
┃ ❯ .getsession
┃ ❯ .ownerinfo
╰━━━┈⊷

╭━━━〔 03 GROUP ADMIN 〕━━━┈⊷
┃ ❯ .kick
┃ ❯ .add
┃ ❯ .promote
┃ ❯ .demote
┃ ❯ .tagall
┃ ❯ .hidetag
┃ ❯ .tagadmin
┃ ❯ .tagmember
┃ ❯ .groupinfo
┃ ❯ .groupsettings
┃ ❯ .grouplink
┃ ❯ .revoke
┃ ❯ .invite
┃ ❯ .accept
┃ ❯ .reject
┃ ❯ .warn
┃ ❯ .unwarn
┃ ❯ .warnings
┃ ❯ .resetwarn
┃ ❯ .admins
╰━━━┈⊷

╭━━━〔 04 GROUP SETTINGS 〕━━━┈⊷
┃ ❯ .open
┃ ❯ .close
┃ ❯ .lock
┃ ❯ .unlock
┃ ❯ .mute
┃ ❯ .unmute
┃ ❯ .antilink
┃ ❯ .antitag
┃ ❯ .antispam
┃ ❯ .antibadword
┃ ❯ .antibot
┃ ❯ .antidelete
┃ ❯ .welcome
┃ ❯ .goodbye
┃ ❯ .setwelcome
┃ ❯ .setgoodbye
┃ ❯ .setdesc
┃ ❯ .setsubject
┃ ❯ .setrules
┃ ❯ .setgrouppp
╰━━━┈⊷

╭━━━〔 05 PROTECTION 〕━━━┈⊷
┃ ❯ .protection
┃ ❯ .security
┃ ❯ .filter
┃ ❯ .antiflood
┃ ❯ .antiraid
┃ ❯ .antivirus
┃ ❯ .scan
┃ ❯ .checklink
┃ ❯ .linkcheck
┃ ❯ .spamcheck
┃ ❯ .report
┃ ❯ .reportuser
┃ ❯ .blocklist
┃ ❯ .allowlist
┃ ❯ .denylist
┃ ❯ .safe
┃ ❯ .unsafe
┃ ❯ .protect
┃ ❯ .unprotect
┃ ❯ .securityinfo
╰━━━┈⊷

╭━━━〔 06 MEDIA 〕━━━┈⊷
┃ ❯ .sticker
┃ ❯ .s
┃ ❯ .toimg
┃ ❯ .tovideo
┃ ❯ .toaudio
┃ ❯ .tomp3
┃ ❯ .tomp4
┃ ❯ .gif
┃ ❯ .take
┃ ❯ .steal
┃ ❯ .emojimix
┃ ❯ .circle
┃ ❯ .crop
┃ ❯ .resize
┃ ❯ .blur
┃ ❯ .enhance
┃ ❯ .removebg
┃ ❯ .remini
┃ ❯ .photo
┃ ❯ .caption
╰━━━┈⊷

╭━━━〔 07 DOWNLOADER 〕━━━┈⊷
┃ ❯ .play
┃ ❯ .song
┃ ❯ .video
┃ ❯ .ytmp3
┃ ❯ .ytmp4
┃ ❯ .youtube
┃ ❯ .tiktok
┃ ❯ .instagram
┃ ❯ .facebook
┃ ❯ .twitter
┃ ❯ .xvideo
┃ ❯ .mediafire
┃ ❯ .gdrive
┃ ❯ .pinterest
┃ ❯ .spotify
┃ ❯ .soundcloud
┃ ❯ .threads
┃ ❯ .reddit
┃ ❯ .download
╰━━━┈⊷

╭━━━〔 08 CONVERTER 〕━━━┈⊷
┃ ❯ .toapk
┃ ❯ .topdf
┃ ❯ .totxt
┃ ❯ .todoc
┃ ❯ .tozip
┃ ❯ .tounzip
┃ ❯ .tojson
┃ ❯ .tobase64
┃ ❯ .frombase64
┃ ❯ .tohex
┃ ❯ .fromhex
┃ ❯ .toqr
┃ ❯ .towebp
┃ ❯ .topng
┃ ❯ .tojpg
┃ ❯ .togif
┃ ❯ .toaudio2
┃ ❯ .tomp32
┃ ❯ .tomp42
┃ ❯ .toimage
╰━━━┈⊷

╭━━━〔 09 IMAGE STUDIO 〕━━━┈⊷
┃ ❯ .wanted
┃ ❯ .jail
┃ ❯ .passed
┃ ❯ .trigger
┃ ❯ .comrade
┃ ❯ .beautiful
┃ ❯ .wasted
┃ ❯ .delete
┃ ❯ .facepalm
┃ ❯ .rip
┃ ❯ .memeimage
┃ ❯ .blurimage
┃ ❯ .pixelate
┃ ❯ .sharpen
┃ ❯ .brightness
┃ ❯ .contrast
┃ ❯ .saturation
┃ ❯ .greyscale
┃ ❯ .mirror
┃ ❯ .rotate
╰━━━┈⊷

╭━━━〔 10 AI ZONE 〕━━━┈⊷
┃ ❯ .ai
┃ ❯ .gpt
┃ ❯ .chatgpt
┃ ❯ .gemini
┃ ❯ .claude
┃ ❯ .llama
┃ ❯ .deepseek
┃ ❯ .copilot
┃ ❯ .imagine
┃ ❯ .draw
┃ ❯ .vision
┃ ❯ .describe
┃ ❯ .ask
┃ ❯ .answer
┃ ❯ .summarize
┃ ❯ .rewrite
┃ ❯ .grammar
┃ ❯ .translate
┃ ❯ .explain
┃ ❯ .code
╰━━━┈⊷

╭━━━〔 11 SEARCH 〕━━━┈⊷
┃ ❯ .google
┃ ❯ .search
┃ ❯ .image
┃ ❯ .images
┃ ❯ .wikipedia
┃ ❯ .wiki
┃ ❯ .weather
┃ ❯ .news
┃ ❯ .github
┃ ❯ .npm
┃ ❯ .movie
┃ ❯ .anime
┃ ❯ .lyrics
┃ ❯ .dictionary
┃ ❯ .define
┃ ❯ .meaning
┃ ❯ .book
┃ ❯ .website
┃ ❯ .domain
┃ ❯ .whois
╰━━━┈⊷

╭━━━〔 12 UTILITIES 〕━━━┈⊷
┃ ❯ .calc
┃ ❯ .math
┃ ❯ .qr
┃ ❯ .shortlink
┃ ❯ .poll
┃ ❯ .count
┃ ❯ .timer
┃ ❯ .stopwatch
┃ ❯ .date
┃ ❯ .time
┃ ❯ .calendar
┃ ❯ .remind
┃ ❯ .password
┃ ❯ .uuid
┃ ❯ .random
┃ ❯ .coin
┃ ❯ .currency
┃ ❯ .unit
┃ ❯ .timezone
┃ ❯ .ipinfo
╰━━━┈⊷

╭━━━〔 13 FUN ZONE 〕━━━┈⊷
┃ ❯ .joke
┃ ❯ .meme
┃ ❯ .quote
┃ ❯ .fact
┃ ❯ .truth
┃ ❯ .dare
┃ ❯ .ship
┃ ❯ .flirt
┃ ❯ .pickup
┃ ❯ .compliment
┃ ❯ .insult
┃ ❯ .roast
┃ ❯ .rate
┃ ❯ .character
┃ ❯ .personality
┃ ❯ .howgay
┃ ❯ .compatibility
┃ ❯ .choose
┃ ❯ .riddle
┃ ❯ .quiz
╰━━━┈⊷

╭━━━〔 14 GAMES 〕━━━┈⊷
┃ ❯ .tictactoe
┃ ❯ .chess
┃ ❯ .hangman
┃ ❯ .snake
┃ ❯ .quizgame
┃ ❯ .trivia
┃ ❯ .rps
┃ ❯ .guess
┃ ❯ .number
┃ ❯ .wordgame
┃ ❯ .scramble
┃ ❯ .memory
┃ ❯ .slots
┃ ❯ .dice
┃ ❯ .coinflip
┃ ❯ .basketball
┃ ❯ .football
┃ ❯ .basket
┃ ❯ .reactiongame
┃ ❯ .challenge
╰━━━┈⊷

╭━━━〔 15 REACTIONS 〕━━━┈⊷
┃ ❯ .hug
┃ ❯ .pat
┃ ❯ .slap
┃ ❯ .kiss
┃ ❯ .punch
┃ ❯ .kick2
┃ ❯ .poke
┃ ❯ .wave
┃ ❯ .cuddle
┃ ❯ .cry
┃ ❯ .dance
┃ ❯ .happy
┃ ❯ .sad
┃ ❯ .angry
┃ ❯ .blush
┃ ❯ .smile
┃ ❯ .laugh
┃ ❯ .kill
┃ ❯ .bite
┃ ❯ .highfive
╰━━━┈⊷

╭━━━〔 16 AUTO 〕━━━┈⊷
┃ ❯ .auto
┃ ❯ .autoinfo
┃ ❯ .autoread
┃ ❯ .autotyping
┃ ❯ .autoreact
┃ ❯ .autoreply
┃ ❯ .autostatus
┃ ❯ .autostatuslike
┃ ❯ .autosticker
┃ ❯ .autobio
┃ ❯ .autolevel
╰━━━┈⊷

╭━━━〔 🩸 END 〕━━━┈⊷
┃ 🩸 BLOOD NEVER FORGETS
┃ POWERED BY FACELESS TECH
┃ Type .menu <number> for single menu
╰━━━┈⊷
`
}

module.exports = [
  {
    name: "menu",
    alias: ["help", "allmenu", "list", "commands"],
    run: async (sock, { from, m, text, reply }) => {
      const pic = config.menuPics && config.menuPics.length > 0 ? config.menuPics[Math.floor(Math.random() * config.menuPics.length)] : null
      const full = getMenu()
      try {
        if (pic) {
          await sock.sendMessage(from, { image: { url: pic }, caption: full }, { quoted: m })
        } else {
          await reply(full)
        }
      } catch (e) {
        await reply(full)
      }
    }
  },
  {
    name: "alive",
    alias: ["bot", "alivebot"],
    run: async (sock, { from, m }) => {
      const pic = config.menuPics && config.menuPics.length > 0 ? config.menuPics[Math.floor(Math.random() * config.menuPics.length)] : null
      const text = `🩸 *BLOOD POISON ALIVE*\n\n✅ Bot: ONLINE\n👑 Owner: Faceless Tech\n📦 Version: 1.0.0\n⏰ Uptime: ${runtime()}\n🔑 Prefix: .\n\nBLOOD NEVER FORGETS 🩸`
      try {
        if (pic) {
          await sock.sendMessage(from, { image: { url: pic }, caption: text }, { quoted: m })
        } else {
          await sock.sendMessage(from, { text }, { quoted: m })
        }
      } catch (e) {
        await sock.sendMessage(from, { text }, { quoted: m })
      }
    }
  }
]
