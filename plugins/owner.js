const config = require('../config')
const { runtime } = require('../lib/functions')
const fs = require('fs')
const path = require('path')
const { exec } = require('child_process')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

// ── MINKIRA STYLE: Use isOwner from handler, NOT own check ──
// handler.js already did: Main Owner + Bot Owner + LID + participantAlt
// If plugin re-checks config.ownerNumbers, it breaks LID + session owner
const deny = async (sock, from, m) => {
  await react(sock, from, m)
  await sock.sendMessage(from, { text: `❌ This command is for Owner only.\n👑 Owner: ${config.ownerName}\n👑 Main Owner: 2348071569915` }, { quoted: m })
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
    run: async (sock, { from, m, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      await reply(`🔄 Restarting BLOOD POISON...\n⏰ Uptime was: ${runtime()}\nBot will be back in 5 seconds.`)
      setTimeout(() => { process.exit(0) }, 2000)
    }
  },

  {
    name: "shutdown",
    alias: ["off", "stop"],
    run: async (sock, { from, m, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      await reply(`🩸 BLOOD POISON shutting down...\n👑 By order of ${config.ownerName}`)
      setTimeout(() => { process.exit(0) }, 1500)
    }
  },

  {
    name: "broadcast",
    alias: ["bc"],
    run: async (sock, { from, m, args, text, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, args, reply, isOwner, isMainOwner }) => {
      // MINKIRA: Only Main Owner can ban globally
      if (!isMainOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, args, reply, isOwner, isMainOwner }) => {
      if (!isMainOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, args, text, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, text, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, text, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const imgMsg = quoted?.imageMessage || m.message?.imageMessage
      if (!imgMsg) return reply(`❌ Reply to an image with .setpp to set bot profile picture.`)
      try {
        const content = { message: { imageMessage: imgMsg }, key: m.key }
        const stream = await sock.downloadMediaMessage(content)
        const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
        if (!buffer || buffer.length === 0) return reply(`❌ Could not download image. Try again.`)
        await sock.updateProfilePicture(sock.user.id, buffer)
        await reply(`✅ Profile picture updated successfully.`)
      } catch (e) { await reply(`❌ Failed to set profile picture: ${e.message}\nMake sure image is JPG/PNG and not too large.`) }
    }
  },

  {
    name: "join",
    run: async (sock, { from, m, args, text, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, text, reply, isMainOwner }) => {
      // MINKIRA: eval = Main Owner ONLY - too dangerous for Bot Owner
      if (!isMainOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, text, reply, isMainOwner }) => {
      if (!isMainOwner) return deny(sock, from, m)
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
    run: async (sock, { from, m, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      try {
        await sock.chatModify({ clear: { messages: [{ id: m.key.id, fromMe: false, timestamp: Date.now() }] } }, from)
        await reply(`✅ Chat cleared for this conversation.`)
      } catch (e) { await reply(`❌ Clear failed: ${e.message}`) }
    }
  },

  {
    name: "backup",
    run: async (sock, { from, m, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      try {
        if (!fs.existsSync('./database')) return reply(`❌ Database folder not found.`)
        const users = fs.existsSync('./database/users.json') ? fs.readFileSync('./database/users.json', 'utf8') : '{}'
        const groups = fs.existsSync('./database/groups.json') ? fs.readFileSync('./database/groups.json', 'utf8') : '{}'
        const settings = fs.existsSync('./database/settings.json') ? fs.readFileSync('./database/settings.json', 'utf8') : '{}'
        const backupText = `BLOOD POISON BACKUP\nDate: ${new Date().toISOString()}\n\n--- users.json ---\n${users}\n\n--- groups.json ---\n${groups}\n\n--- settings.json ---\n${settings}`
        if (!fs.existsSync('./tmp')) fs.mkdirSync('./tmp', { recursive: true })
        const file = `./tmp/backup-${Date.now()}.txt`
        fs.writeFileSync(file, backupText)
        await sock.sendMessage(from, { document: fs.readFileSync(file), fileName: `blood-poison-backup-${Date.now()}.txt`, mimetype: 'text/plain', caption: `💾 Backup created.` }, { quoted: m })
      } catch (e) { await reply(`❌ Backup failed: ${e.message}`) }
    }
  },

  {
    name: "getsession",
    run: async (sock, { from, m, reply, isOwner, isMainOwner }) => {
      if (!isMainOwner) return deny(sock, from, m)
      await react(sock, from, m)
      try {
        // FIXED: Multi-session path - sessions/<sessionId>/creds.json, NOT ./sessions/creds.json
        const sessionId = sock._sessionId || sock._sessionOwner || sock.sessionOwner
        const paths = [
          `./sessions/${sessionId}/creds.json`,
          `./sessions/creds.json`,
          `./sessions/${sessionId}/creds.json`
        ]
        let credsPath = null
        for (const p of paths) { if (fs.existsSync(p)) { credsPath = p; break } }
        if (!credsPath) {
          // List sessions folder to find any
          const sessionsDir = './sessions'
          if (fs.existsSync(sessionsDir)) {
            const dirs = fs.readdirSync(sessionsDir).filter(d => fs.statSync(path.join(sessionsDir, d)).isDirectory())
            for (const d of dirs) {
              const p = path.join(sessionsDir, d, 'creds.json')
              if (fs.existsSync(p)) { credsPath = p; break }
            }
          }
        }
        if (!credsPath) return reply(`❌ Session file not found.\nSessions folder: ./sessions/\nCurrent session: ${sessionId}`)
        const creds = fs.readFileSync(credsPath)
        const b64 = Buffer.from(creds).toString('base64')
        await reply(`🔐 Session ID (Base64) - ${credsPath}:\n\n${b64.slice(0, 2000)}\n\n⚠️ Keep this private. Do not share.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "ownerinfo",
    run: async (sock, { from, m, reply, isOwner, isMainOwner, isBotOwner, sessionOwner, mode }) => {
      if (!isOwner) return deny(sock, from, m)
      await react(sock, from, m)
      const mem = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
      await reply(`👑 *OWNER INFO*\n\nMain Owner: Faceless - +${config.mainOwner || '2348071569915'}\nSession Owner (Bot Owner): +${sessionOwner || sock._sessionOwner || 'Unknown'}\nYou are: ${isMainOwner ? 'Main Owner 👑' : isBotOwner ? 'Bot Owner 👑' : 'Sudo'}\nBot: ${config.botName}\nBot Number: ${sock.user?.id?.split('@')[0] || 'Unknown'}\nSession: ${sock._sessionId || 'main'}\nMode: ${mode || 'public'}\nVersion: ${config.version}\nPrefix: ${config.prefix}\nUptime: ${runtime()}\nRAM: ${mem} MB\nNode: ${process.version}`)
    }
  },

  // ── NEW: MINKIRA SUDO + MODE + SESSION ──

  {
    name: "sudo",
    alias: ["addsudo"],
    run: async (sock, { from, m, args, text, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .sudo <number> or reply to message\nExample: .sudo 2348012345678`)
      try {
        const ownerFile = sock._ownerFile
        if (!ownerFile || !fs.existsSync(ownerFile)) return reply(`❌ Owner file not found for this session.`)
        const data = JSON.parse(fs.readFileSync(ownerFile, 'utf8'))
        const num = target.split('@')[0].replace(/[^0-9]/g, '')
        if (!data.sudo) data.sudo = []
        if (data.sudo.includes(num)) return reply(`⚠️ @${num} is already Sudo.`)
        data.sudo.push(num)
        fs.writeFileSync(ownerFile, JSON.stringify(data, null, 2))
        if (sock._sessionSudo) sock._sessionSudo.push(num)
        await reply(`✅ Added Sudo: @${num}\nSudo can use private-mode commands, but NOT owner commands like .eval / .exec.`, { mentions: [target] })
      } catch (e) { await reply(`❌ Sudo failed: ${e.message}`) }
    }
  },

  {
    name: "unsudo",
    alias: ["delsudo", "removesudo"],
    run: async (sock, { from, m, args, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .unsudo <number> or reply to message`)
      try {
        const ownerFile = sock._ownerFile
        const data = JSON.parse(fs.readFileSync(ownerFile, 'utf8'))
        const num = target.split('@')[0].replace(/[^0-9]/g, '')
        data.sudo = (data.sudo || []).filter(n => n !== num)
        fs.writeFileSync(ownerFile, JSON.stringify(data, null, 2))
        if (sock._sessionSudo) sock._sessionSudo = sock._sessionSudo.filter(n => n !== num)
        await reply(`✅ Removed Sudo: @${num}`)
      } catch (e) { await reply(`❌ Unsudo failed: ${e.message}`) }
    }
  },

  {
    name: "sudolist",
    alias: ["listsudo"],
    run: async (sock, { from, m, reply, isOwner }) => {
      if (!isOwner) return deny(sock, from, m)
      try {
        const ownerFile = sock._ownerFile
        const data = JSON.parse(fs.readFileSync(ownerFile, 'utf8'))
        const list = data.sudo || []
        if (list.length === 0) return reply(`📋 *SUDO LIST*\n\nNo sudo users yet.\nAdd with: .sudo <number>`)
        await reply(`📋 *SUDO LIST - ${list.length}*\n\n${list.map((n, i) => `${i+1}. +${n}`).join('\n')}\n\nRemove with: .unsudo <number>`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "mode",
    run: async (sock, { from, m, text, reply, isOwner, mode }) => {
      if (!isOwner) return deny(sock, from, m)
      if (!text) return reply(`📊 *CURRENT MODE: ${mode || 'public'}*\n\n.public - Everyone can use (PUBLIC BOT)\n.private - Only Owner + Sudo\n.self - Only Owner\n\nChange with: .mode public / .mode private / .mode self`)
      const newMode = text.trim().toLowerCase()
      if (!['public','private','self'].includes(newMode)) return reply(`❌ Invalid mode.\nUse: .mode public / .mode private / .mode self`)
      try {
        if (global.setSessionMode && sock._sessionId) global.setSessionMode(sock._sessionId, newMode)
        const ownerFile = sock._ownerFile
        if (ownerFile && fs.existsSync(ownerFile)) {
          const data = JSON.parse(fs.readFileSync(ownerFile, 'utf8'))
          data.mode = newMode
          fs.writeFileSync(ownerFile, JSON.stringify(data, null, 2))
        }
        await reply(`✅ Mode set to ${newMode} for THIS session only.\nOther sessions not affected.`)
      } catch (e) { await reply(`❌ Mode failed: ${e.message}`) }
    }
  },

  {
    name: "mysession",
    alias: ["myid", "sessioninfo"],
    run: async (sock, { from, m, reply, isOwner, sessionOwner, mode }) => {
      if (!isOwner) return deny(sock, from, m)
      await reply(`🩸 *MY SESSION*\n\nBot Number: ${sock.user?.id?.split('@')[0] || 'Unknown'}\nSession ID: ${sock._sessionId || 'main'}\nSession Owner: +${sessionOwner || sock._sessionOwner}\nMain Owner: +2348071569915 (Faceless)\nMode: ${mode || 'public'}\nUptime: ${runtime()}\n\nThis session is independent. Other sessions stay online.`)
    }
  },

]
