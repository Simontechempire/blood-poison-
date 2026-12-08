const fs = require('fs')
const config = require('../config')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const getSettings = () => {
  try {
    if (!fs.existsSync('./database/settings.json')) return {}
    return JSON.parse(fs.readFileSync('./database/settings.json'))
  } catch { return {} }
}

const saveSettings = (data) => {
  let all = getSettings()
  all = { ...all, ...data }
  if (!fs.existsSync('./database')) fs.mkdirSync('./database', { recursive: true })
  fs.writeFileSync('./database/settings.json', JSON.stringify(all, null, 2))
  return all
}

// ── AUTO HANDLERS - MUST be called from index.js ──
// In index.js, inside messages.upsert, BEFORE handler.handle():
// const autoPlugin = require('./plugins/auto.js')
// if (autoPlugin.handleAuto) await autoPlugin.handleAuto(sock, m)
async function handleAuto(sock, m) {
  try {
    if (!m.message) return
    const settings = getSettings()
    const from = m.key.remoteJid
    const body = m.message?.conversation || m.message?.extendedTextMessage?.text || m.message?.imageMessage?.caption || m.message?.videoMessage?.caption || ""
    // MINKIRA: use resolved sender, not raw participant (LID fix)
    const sender = global.resolveSender ? global.resolveSender(m, sock) : (m.key.participant || m.key.remoteJid)

    // Don't auto-reply to own messages or commands (avoid loop)
    if (m.key.fromMe) return
    if (body.startsWith(config.prefix)) return

    // 1. AUTO READ
    if (settings.autoRead !== false) {
      try { await sock.readMessages([m.key]) } catch {}
    }

    // 2. AUTO STATUS VIEW + LIKE
    if (from === 'status@broadcast' && settings.autoStatusView) {
      try { await sock.readMessages([m.key]) } catch {}
      if (settings.autoStatusLike) {
        try { await sock.sendMessage(from, { react: { text: '❤️', key: m.key } }) } catch {}
      }
      return
    }
    if (from === 'status@broadcast') return

    // 3. AUTO TYPING
    if (settings.autoTyping) {
      try { await sock.sendPresenceUpdate('composing', from) } catch {}
    }

    // 4. AUTO REACT - REAL keyword match
    if (settings.autoReact) {
      const lower = body.toLowerCase()
      let emoji = null
      if (lower.includes('blood') || lower.includes('poison')) emoji = '🩸'
      else if (lower.includes('love') || lower.includes('❤️')) emoji = '❤️'
      else if (lower.includes('lol') || lower.includes('😂') || lower.includes('funny')) emoji = '😂'
      else if (lower === 'good morning' || lower === 'hello' || lower === 'hi') emoji = '👋'
      if (emoji) {
        try { await sock.sendMessage(from, { react: { text: emoji, key: m.key } }) } catch {}
      }
    }

    // 5. AUTO REPLY - REAL, only exact matches to avoid spam
    if (settings.autoReply) {
      const lower = body.toLowerCase().trim()
      if (lower === 'hi' || lower === 'hello' || lower === 'hey') {
        await sock.sendMessage(from, { text: `👋 Hello! I am BLOOD POISON 🩸\nType .menu to see commands.` }, { quoted: m })
        return
      }
      if (lower === 'menu' || lower === 'help') {
        await sock.sendMessage(from, { text: `📜 Type .menu to see full menu.\n🩸 BLOOD POISON` }, { quoted: m })
        return
      }
      if (lower === 'owner' || lower === 'who is your owner') {
        await sock.sendMessage(from, { text: `👑 My owner is Faceless Tech.\nType .owner to get contact.` }, { quoted: m })
        return
      }
      if (lower === 'bot' || lower === 'are you alive') {
        await sock.sendMessage(from, { text: `🩸 Yes! BLOOD POISON is alive and online.\nType .alive to check.` }, { quoted: m })
        return
      }
    }

    // 6. AUTO STICKER - REAL conversion
    if (settings.autoSticker) {
      const img = m.message?.imageMessage
      if (img && (img.caption || '').toLowerCase().includes('sticker')) {
        try {
          const stream = await sock.downloadMediaMessage({ message: m.message, key: m.key })
          const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
          await sock.sendMessage(from, { sticker: buffer, pack: "BLOOD POISON", author: "Faceless Tech" }, { quoted: m })
        } catch {}
      }
    }

    // 7. AUTO SAVE CONTACT - REAL DB
    try {
      let users = {}
      if (fs.existsSync('./database/users.json')) users = JSON.parse(fs.readFileSync('./database/users.json'))
      if (!users[sender]) users[sender] = { firstSeen: Date.now(), messages: 0, commands: 0 }
      users[sender].messages = (users[sender].messages || 0) + 1
      users[sender].lastSeen = Date.now()
      fs.writeFileSync('./database/users.json', JSON.stringify(users, null, 2))
    } catch {}

  } catch (e) { console.log("Auto error:", e.message) }
}

async function autoBio(sock, config) {
  try {
    const settings = getSettings()
    if (!settings.autoBio) return
    const { runtime } = require('../lib/functions')
    await sock.updateProfileStatus(`🩸 BLOOD POISON | ${runtime()} | .menu | POWERED BY FACELESS TECH`)
  } catch {}
}

// Helper for owner commands - uses handler isOwner, NOT own check
const deny = async (sock, from, m) => {
  await sock.sendMessage(from, { text: `❌ This command is for Owner only.\n👑 Owner: ${config.ownerName}` }, { quoted: m })
}
const parseOnOff = (args) => {
  const v = (args[0] || 'on').toLowerCase()
  if (v === 'on' || v === 'enable' || v === '1') return true
  if (v === 'off' || v === 'disable' || v === '0') return false
  return true
}

module.exports = [

  {
    name: "autostatus",
    alias: ["autostatusview"],
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const on = parseOnOff(args)
      saveSettings({ autoStatusView: on })
      await reply(on ? `✅ Auto Status View enabled.\nBot will automatically view all statuses.` : `❌ Auto Status View disabled.`)
    }
  },

  {
    name: "autoreact",
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const on = parseOnOff(args)
      saveSettings({ autoReact: on })
      await reply(on ? `✅ Auto React enabled.\nBot will react 🩸 to "blood", ❤️ to "love", 😂 to "lol", 👋 to "hello".` : `❌ Auto React disabled.`)
    }
  },

  {
    name: "autotyping",
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const on = parseOnOff(args)
      saveSettings({ autoTyping: on })
      await reply(on ? `✅ Auto Typing enabled.\nBot will show "typing..." before replying.` : `❌ Auto Typing disabled.`)
    }
  },

  {
    name: "autoread",
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const on = parseOnOff(args)
      saveSettings({ autoRead: on })
      await reply(on ? `✅ Auto Read enabled.\nBot will mark all messages as read.` : `❌ Auto Read disabled.`)
    }
  },

  {
    name: "autoreply",
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const on = parseOnOff(args)
      saveSettings({ autoReply: on })
      await reply(on ? `✅ Auto Reply enabled.\nBot will reply to: hi, hello, menu, owner, bot\nTry sending "hi" to bot.` : `❌ Auto Reply disabled.`)
    }
  },

  {
    name: "autosticker",
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const on = parseOnOff(args)
      saveSettings({ autoSticker: on })
      await reply(on ? `✅ Auto Sticker enabled.\nSend an image with caption "sticker" and bot will convert to sticker automatically.` : `❌ Auto Sticker disabled.`)
    }
  },

  {
    name: "autobio",
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const on = parseOnOff(args)
      saveSettings({ autoBio: on })
      if (on) {
        const { runtime } = require('../lib/functions')
        try { await sock.updateProfileStatus(`🩸 BLOOD POISON | ${runtime()} | .menu | POWERED BY FACELESS TECH`) } catch {}
        await reply(`✅ Auto Bio enabled.\nBio set to: BLOOD POISON | ${runtime()} | .menu`)
      } else {
        await reply(`❌ Auto Bio disabled.`)
      }
    }
  },

  {
    name: "autostatuslike",
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const on = parseOnOff(args)
      saveSettings({ autoStatusLike: on, autoStatusView: true })
      await reply(on ? `✅ Auto Status Like enabled.\nBot will view + like ❤️ all statuses.` : `❌ Auto Status Like disabled.`)
    }
  },

  {
    name: "autoall",
    alias: ["autotoggleall"],
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const on = parseOnOff(args)
      saveSettings({ autoRead: on, autoTyping: on, autoReact: on, autoReply: on, autoStatusView: on, autoStatusLike: on, autoSticker: on })
      await reply(on ? `✅ ALL AUTO FEATURES ENABLED\n\nAuto Read, Typing, React, Reply, Status View, Status Like, Sticker - ALL ON\nCheck with .autoinfo` : `❌ ALL AUTO FEATURES DISABLED\n\nAll auto features OFF.`)
    }
  },

  {
    name: "autolevel",
    alias: ["autolevelup", "level"],
    run: async (sock, { from, m, reply, sender }) => {
      await react(sock, from, m)
      try {
        let users = {}
        if (fs.existsSync('./database/users.json')) users = JSON.parse(fs.readFileSync('./database/users.json'))
        const user = users[sender] || { messages: 0, commands: 0 }
        const msgs = user.messages || 0
        const level = Math.floor(msgs / 50) + 1
        const xp = msgs * 10
        const next = level * 50
        const progress = Math.floor(((msgs % 50) / 50) * 100)
        const bar = '█'.repeat(Math.floor(progress / 10)) + '░'.repeat(10 - Math.floor(progress / 10))
        await reply(`🏆 *LEVEL*\n\nUser: @${sender.split('@')[0]}\nLevel: ${level}\nXP: ${xp}\nMessages: ${msgs}\nCommands: ${user.commands || 0}\nProgress to Level ${level + 1}: ${bar} ${progress}%\nNeed: ${next - msgs} more messages\n\nKeep chatting to level up!\n🩸 BLOOD POISON`, { mentions: [sender] })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "autoinfo",
    alias: ["auto"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const s = getSettings()
      await reply(`🤖 *AUTO SETTINGS*\n\nAuto Read: ${s.autoRead !== false ? '✅ Enabled' : '❌ Disabled'}\nAuto Typing: ${s.autoTyping ? '✅ Enabled' : '❌ Disabled'}\nAuto React: ${s.autoReact ? '✅ Enabled' : '❌ Disabled'}\nAuto Reply: ${s.autoReply ? '✅ Enabled' : '❌ Disabled'}\nAuto Status View: ${s.autoStatusView ? '✅ Enabled' : '❌ Disabled'}\nAuto Status Like: ${s.autoStatusLike ? '✅ Enabled' : '❌ Disabled'}\nAuto Sticker: ${s.autoSticker ? '✅ Enabled' : '❌ Disabled'}\nAuto Bio: ${s.autoBio ? '✅ Enabled' : '❌ Disabled'}\n\nCommands:\n.autoread on/off\n.autotyping on/off\n.autoreact on/off\n.autoreply on/off\n.autostatus on/off\n.autostatuslike on/off\n.autosticker on/off\n.autobio on/off\n.autoall on/off - All at once\n.autolevel - check your level\n\n🩸 BLOOD POISON`)
    }
  },

]

module.exports.handleAuto = handleAuto
module.exports.autoBio = autoBio
module.exports.getSettings = getSettings
module.exports.saveSettings = saveSettings
