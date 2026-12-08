const config = require('../config')
const { runtime } = require('../lib/functions')
const fs = require('fs')
const path = require('path')
const { exec } = require('child_process')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const isOwner = (m) => {
  const sender = (m.key.participant || m.key.remoteJid || "").replace('@s.whatsapp.net', '').replace('@lid', '')
  return config.ownerNumbers.includes(sender) || sender === config.ownerNumber
}

const deny = async (sock, from, m) => {
  await react(sock, from, m)
  await sock.sendMessage(from, { text: `❌ This command is for Owner only.\n👑 Owner: ${config.ownerName}` }, { quoted: m })
}

const getTarget = (m, args) => {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.participant
  if (quoted) return quoted
  const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
  if (mentioned) return mentioned
  if (args[0]) {
    const num = args[0].replace(/[^0-9]/g, '')
    if (num) return num + '@s.whatsapp.net'
  }
  return null
}

module.exports = [

  {
    name: "restart",
    run: async (sock, { from, m, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      await reply(`🔄 Restarting BLOOD POISON...\n⏰ Uptime was: ${runtime()}\nBot will be back in 5 seconds.`)
      setTimeout(() => { process.exit(0) }, 2000)
    }
  },

  {
    name: "shutdown",
    alias: ["off", "stop"],
    run: async (sock, { from, m, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      await reply(`🩸 BLOOD POISON shutting down...\n👑 By order of ${config.ownerName}`)
      setTimeout(() => { process.exit(0) }, 1500)
    }
  },

  {
    name: "broadcast",
    alias: ["bc"],
    run: async (sock, { from, m, args, text, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .broadcast <message>\nExample: .broadcast Hello everyone`)
      const msg = `🩸 *BLOOD POISON BROADCAST*\n\n${text}\n\n👑 From: ${config.ownerName}`
      let sent = 0
      let failed = 0
      try {
        const groups = await sock.groupFetchAllParticipating()
        const ids = Object.keys(groups)
        for (const id of ids) {
          try { await sock.sendMessage(id, { text: msg }); sent++ } catch { failed++ }
          await new Promise(r => setTimeout(r, 1000))
        }
      } catch (e) { return reply(`❌ Broadcast failed: ${e.message}`) }
      await reply(`✅ Broadcast complete.\n📤 Sent to: ${sent} groups\n❌ Failed: ${failed}`)
    }
  },

  {
    name: "block",
    run: async (sock, { from, m, args, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .block <number> or reply to message`)
      try {
        await sock.updateBlockStatus(target, 'block')
        await reply(`🚫 Blocked: @${target.split('@')[0]}`, { mentions: [target] })
      } catch (e) { await reply(`❌ Block failed: ${e.message}`) }
    }
  },

  {
    name: "unblock",
    run: async (sock, { from, m, args, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .unblock <number> or reply to message`)
      try {
        await sock.updateBlockStatus(target, 'unblock')
        await reply(`✅ Unblocked: @${target.split('@')[0]}`)
      } catch (e) { await reply(`❌ Unblock failed: ${e.message}`) }
    }
  },

  {
    name: "ban",
    run: async (sock, { from, m, args, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .ban <number> or reply to message`)
      try {
        let users = {}
        if (fs.existsSync('./database/users.json')) users = JSON.parse(fs.readFileSync('./database/users.json'))
        users[target] = { ...users[target], banned: true, bannedAt: Date.now(), bannedBy: config.ownerName }
        fs.writeFileSync('./database/users.json', JSON.stringify(users, null, 2))
        await reply(`🚫 Banned: @${target.split('@')[0]}\nThis user can no longer use the bot.`)
      } catch (e) { await reply(`❌ Ban failed: ${e.message}`) }
    }
  },

  {
    name: "unban",
    run: async (sock, { from, m, args, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .unban <number> or reply to message`)
      try {
        let users = {}
        if (fs.existsSync('./database/users.json')) users = JSON.parse(fs.readFileSync('./database/users.json'))
        if (users[target]) { users[target].banned = false; delete users[target].bannedAt }
        fs.writeFileSync('./database/users.json', JSON.stringify(users, null, 2))
        await reply(`✅ Unbanned: @${target.split('@')[0]}`)
      } catch (e) { await reply(`❌ Unban failed: ${e.message}`) }
    }
  },

  {
    name: "setprefix",
    run: async (sock, { from, m, args, text, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .setprefix <new prefix>\nExample: .setprefix !\nCurrent prefix: ${config.prefix}`)
      const newPrefix = text.trim().split(' ')[0]
      config.prefix = newPrefix
      try {
        const cfgPath = path.join(__dirname, '../config.js')
        let content = fs.readFileSync(cfgPath, 'utf8')
        content = content.replace(/prefix:\s*process\.env\.PREFIX \|\| ".*"/, `prefix: process.env.PREFIX || "${newPrefix}"`)
        fs.writeFileSync(cfgPath, content)
      } catch {}
      await reply(`✅ Prefix changed to: ${newPrefix}\nRestart bot to apply fully.`)
    }
  },

  {
    name: "setname",
    run: async (sock, { from, m, text, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .setname <new bot name>`)
      try {
        await sock.updateProfileName(text)
        await reply(`✅ Bot name changed to: ${text}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "setbio",
    run: async (sock, { from, m, text, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .setbio <new bio>`)
      try {
        await sock.updateProfileStatus(text)
        await reply(`✅ Bio changed to: ${text}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "setpp",
    alias: ["setprofilepic"],
    run: async (sock, { from, m, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const imgMsg = quoted?.imageMessage || m.message?.imageMessage
      if (!imgMsg) return reply(`❌ Reply to an image with .setpp to set bot profile picture.`)
      try {
        const stream = await sock.downloadMediaMessage({ message: { imageMessage: imgMsg }, key: m.key })
        const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(await stream.arrayBuffer?.() || [])
        await sock.updateProfilePicture(sock.user.id, buffer)
        await reply(`✅ Profile picture updated successfully.`)
      } catch (e) { await reply(`❌ Failed to set profile picture: ${e.message}`) }
    }
  },

  {
    name: "join",
    run: async (sock, { from, m, args, text, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      const link = text.trim()
      if (!link) return reply(`❌ Usage: .join <group invite link>`)
      const code = link.split('chat.whatsapp.com/')[1]?.split(/[?\s]/)[0] || link
      if (!code) return reply(`❌ Invalid invite link.`)
      try {
        const res = await sock.groupAcceptInvite(code)
        await reply(`✅ Joined group: ${res}`)
      } catch (e) { await reply(`❌ Failed to join: ${e.message}`) }
    }
  },

  {
    name: "leave",
    run: async (sock, { from, m, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      if (!from.endsWith('@g.us')) return reply(`❌ Use .leave inside a group.`)
      try {
        await reply(`👋 Leaving group by owner order...`)
        await sock.groupLeave(from)
      } catch (e) { await reply(`❌ Failed to leave: ${e.message}`) }
    }
  },

  {
    name: "eval",
    run: async (sock, { from, m, text, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .eval <javascript code>\nExample: .eval 2+2`)
      try {
        let result = eval(text)
        if (result instanceof Promise) result = await result
        let out = typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result)
        if (out.length > 3000) out = out.slice(0, 3000)
        await reply(`📥 Input:\n${text}\n\n📤 Output:\n${out}`)
      } catch (e) { await reply(`❌ Eval Error:\n${e.message}`) }
    }
  },

  {
    name: "exec",
    alias: ["shell", "cmd"],
    run: async (sock, { from, m, text, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .exec <shell command>\nExample: .exec ls`)
      exec(text, (err, stdout, stderr) => {
        if (err) return sock.sendMessage(from, { text: `❌ Error:\n${err.message}` }, { quoted: m })
        const out = (stdout || stderr || "No output").slice(0, 3000)
        sock.sendMessage(from, { text: `💻 Exec:\n$ ${text}\n\n${out}` }, { quoted: m })
      })
    }
  },

  {
    name: "clearchat",
    run: async (sock, { from, m, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      try {
        await sock.chatModify({ clear: { messages: [{ id: m.key.id, fromMe: false, timestamp: Date.now() }] } }, from)
        await reply(`✅ Chat cleared for this conversation.`)
      } catch (e) { await reply(`❌ Clear failed: ${e.message}`) }
    }
  },

  {
    name: "backup",
    run: async (sock, { from, m, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      try {
        if (!fs.existsSync('./database')) return reply(`❌ Database folder not found.`)
        const users = fs.existsSync('./database/users.json') ? fs.readFileSync('./database/users.json', 'utf8') : '{}'
        const groups = fs.existsSync('./database/groups.json') ? fs.readFileSync('./database/groups.json', 'utf8') : '{}'
        const settings = fs.existsSync('./database/settings.json') ? fs.readFileSync('./database/settings.json', 'utf8') : '{}'
        const backupText = `BLOOD POISON BACKUP\nDate: ${new Date().toISOString()}\n\n--- users.json ---\n${users}\n\n--- groups.json ---\n${groups}\n\n--- settings.json ---\n${settings}`
        const file = `./tmp/backup-${Date.now()}.txt`
        fs.writeFileSync(file, backupText)
        await sock.sendMessage(from, { document: fs.readFileSync(file), fileName: `blood-poison-backup-${Date.now()}.txt`, mimetype: 'text/plain', caption: `💾 Backup created.` }, { quoted: m })
      } catch (e) { await reply(`❌ Backup failed: ${e.message}`) }
    }
  },

  {
    name: "getsession",
    run: async (sock, { from, m, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      try {
        if (!fs.existsSync('./sessions/creds.json')) return reply(`❌ Session file not found.`)
        const creds = fs.readFileSync('./sessions/creds.json')
        const b64 = Buffer.from(creds).toString('base64')
        await reply(`🔐 Session ID (Base64):\n\n${b64.slice(0, 2000)}\n\n⚠️ Keep this private. Do not share.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "ownerinfo",
    run: async (sock, { from, m, reply }) => {
      if (!isOwner(m)) return deny(sock, from, m)
      await react(sock, from, m)
      const mem = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
      await reply(`👑 *OWNER INFO*\n\nName: ${config.ownerName}\nNumber: +${config.ownerNumber}\nBot: ${config.botName}\nVersion: ${config.version}\nPrefix: ${config.prefix}\nUptime: ${runtime()}\nRAM: ${mem} MB\nNode: ${process.version}\nSessions: ${fs.existsSync('./sessions/creds.json') ? 'Connected' : 'Not found'}`)
    }
  },

]
