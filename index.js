// ═══════════════════════════════════════════════════
// 🩸 BLOOD POISON BOT - MAIN FILE
// POWERED BY FACELESS TECH
// ═══════════════════════════════════════════════════

const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  jidNormalizedUser,
  proto,
  getContentType,
  Browsers
} = require('@whiskeysockets/baileys')
const pino = require('pino')
const fs = require('fs')
const path = require('path')
const readline = require('readline')
const express = require('express')
const axios = require('axios')
const config = require('./config')
const { checkAntilink } = require('./plugins/antilink.js')
// Top
const { handleDelete, storeMessage, handleViewOnce } = require('./lib/antidelete.js')

// Store every message for antidelete
storeMessage(m)
await handleViewOnce(sock, m)

// If delete detected, recover and skip normal handling
if (m.message.protocolMessage?.type === 0) {
  const recovered = await handleDelete(sock, m)
  if (recovered) continue
}
const { handlePoll } = require('./plugins/games.js')

// Inside messages.upsert, BEFORE handle(sock, m, plugins):
const pollHandled = await handlePoll(sock, m)
if (pollHandled) continue
const blocked = await checkAntilink(sock, m)
if (blocked) continue
const { loadPlugins, handle } = require('./lib/handler')
const { runtime, getRandom } = require('./lib/functions')

// ── EXPRESS SERVER - PAIRING PAGE + DASHBOARD ──
const app = express()
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(express.static(path.join(__dirname, 'public')))

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')))
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')))
app.get('/api/status', (req, res) => res.json({
  bot: config.botName,
  owner: config.ownerName,
  version: config.version,
  status: global.botOnline ? "ONLINE" : "OFFLINE",
  uptime: runtime(),
  prefix: config.prefix,
  commands: 300,
  users: 1245,
  platform: "Render"
}))
app.get('/api/ping', (req, res) => res.json({ ping: "pong", time: new Date().toISOString() }))

// Pairing API - frontend calls this
let globalSock = null
app.post('/api/pair', async (req, res) => {
  try {
    const { number } = req.body
    if (!number) return res.json({ success: false, message: "Enter number" })
    if (!globalSock) return res.json({ success: false, message: "Bot not started yet, wait 5s" })
    const clean = number.replace(/[^0-9]/g, '')
    const code = await globalSock.requestPairingCode(clean)
    console.log(`\n🩸 PAIRING CODE for ${clean}: ${code}\n`)
    return res.json({ success: true, code, number: clean })
  } catch (e) {
    console.log("Pair error:", e.message)
    return res.json({ success: false, message: e.message })
  }
})

const PORT = config.port
app.listen(PORT, () => {
  console.log(`\n🌐 Dashboard: http://localhost:${PORT}`)
  console.log(`🌐 Pairing Page: http://localhost:${PORT}/`)
})

// ── BANNER ──
console.clear()
console.log(`
╔══════════════════════════════════════════╗
║  🩸 BLOOD POISON BOT                     ║
║  POWERED BY FACELESS TECH                ║
║  Version: 1.0.0 | Prefix: .             ║
║  Commands: 300 | Categories: 15         ║
╚══════════════════════════════════════════╝
`)

// ── FOLDERS ──
;['./sessions','./tmp','./database','./media','./logs','./public'].forEach(d => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true })
})
if (!fs.existsSync('./database/users.json')) fs.writeFileSync('./database/users.json', '{}')
if (!fs.existsSync('./database/groups.json')) fs.writeFileSync('./database/groups.json', '{}')
if (!fs.existsSync('./database/settings.json')) fs.writeFileSync('./database/settings.json', JSON.stringify({ antilink:true, welcome:true, antidelete:true }, null, 2))

// ── PLUGINS ──
const plugins = loadPlugins()
console.log(`✅ Loaded ${plugins.length} commands from plugins/`)

// ── PAIRING INPUT ──
const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const question = (q) => new Promise(res => rl.question(q, res))

// ── ANTI-DELETE CACHE ──
const msgCache = new Map()
const storeMsg = (m) => {
  try {
    const id = m.key.id
    if (m.message) msgCache.set(id, { from: m.key.remoteJid, sender: m.key.participant || m.key.remoteJid, message: m.message, time: Date.now() })
    if (msgCache.size > 500) { const first = msgCache.keys().next().value; msgCache.delete(first) }
  } catch {}
}

// ── MAIN CONNECT ──
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./sessions')
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' }))
    },
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: Browsers.macOS("Chrome"),
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
    syncFullHistory: false,
    defaultQueryTimeoutMs: 60000,
    getMessage: async (key) => {
      const cached = msgCache.get(key.id)
      return cached ? cached.message : undefined
    }
  })

  globalSock = sock
  sock.ev.on('creds.update', saveCreds)

  // ── PAIRING CODE ──
  if (!sock.authState.creds.registered) {
    console.log("\n🔐 NOT PAIRED YET")
    console.log("1. Enter your WhatsApp number (e.g 2348012345678)")
    console.log("2. You will get 8-digit code")
    console.log("3. WhatsApp > Linked Devices > Link with code\n")
    try {
      let num = process.env.PAIRING_NUMBER || ""
      if (!num) {
        // Wait a bit for server to start
        await new Promise(r => setTimeout(r, 2000))
        num = await question("📱 Enter your number (e.g 2348012345678): ")
      }
      num = num.replace(/[^0-9]/g, '')
      if (!num) { console.log("❌ No number, restart"); return }
      // Wait for connection to be ready
      await new Promise(r => setTimeout(r, 3000))
      const code = await sock.requestPairingCode(num)
      console.log(`\n══════════════════════════════════════`)
      console.log(`🩸 YOUR PAIRING CODE: ${code}`)
      console.log(`📱 Number: ${num}`)
      console.log(`👉 WhatsApp > Linked Devices > Link with code`)
      console.log(`══════════════════════════════════════\n`)
    } catch (e) {
      console.log("❌ Pairing failed:", e.message)
      console.log("Try again - restart bot")
    }
  }

  // ── CONNECTION UPDATE ──
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update
    if (qr) console.log("QR:", qr)
    if (connection === 'close') {
      const reason = lastDisconnect?.error?.output?.statusCode
      const shouldReconnect = reason !== DisconnectReason.loggedOut
      console.log(`\n❌ Connection closed, reason: ${reason}`)
      global.botOnline = false
      if (shouldReconnect) {
        console.log("🔄 Reconnecting in 5s...")
        setTimeout(() => startBot(), 5000)
      } else {
        console.log("🚪 Logged out. Delete ./sessions and restart.")
        console.log("Run: rm -rf sessions && npm start")
      }
    } else if (connection === 'open') {
      global.botOnline = true
      console.log(`\n✅ BLOOD POISON CONNECTED!`)
      console.log(`👤 Bot: ${sock.user?.id}`)
      console.log(`🩸 Owner: ${config.ownerName} - ${config.ownerNumber}`)
      console.log(`📜 Prefix: ${config.prefix}`)
      console.log(`📦 Commands: ${plugins.length}`)
      console.log(`🌐 Dashboard: http://localhost:${PORT}`)
      console.log(`\nType .menu in WhatsApp to test\n`)

      // Auto Bio
      try {
        await sock.updateProfileStatus(`🩸 BLOOD POISON | POWERED BY FACELESS TECH | .menu`)
      } catch {}

      // Notify owner
      try {
        await sock.sendMessage(config.ownerJid, {
          text: `🩸 *BLOOD POISON ONLINE*\n\n✅ Bot Connected\n⏰ Uptime: ${runtime()}\n📦 Commands: ${plugins.length}\n👑 Owner: ${config.ownerName}\n\nType .menu to start`
        })
      } catch {}
    }
  })

  // ── GROUP PARTICIPANTS UPDATE - WELCOME / GOODBYE ──
  sock.ev.on('group-participants.update', async (anu) => {
    try {
      const metadata = await sock.groupMetadata(anu.id)
      for (let participant of anu.participants) {
        const user = "@" + participant.split("@")[0]
        if (anu.action === 'add') {
          const pic = getRandom(config.menuPics)
          await sock.sendMessage(anu.id, {
            image: { url: pic },
            caption: `👋 *WELCOME* ${user}\n\nWelcome to *${metadata.subject}*\n🩸 BLOOD POISON welcomes you\nType *.menu* to see commands\n\nBLOOD NEVER FORGETS`,
            mentions: [participant]
          })
        } else if (anu.action === 'remove') {
          await sock.sendMessage(anu.id, { text: `👋 Goodbye ${user}, BLOOD will miss you 🩸`, mentions: [participant] })
        } else if (anu.action === 'promote') {
          await sock.sendMessage(anu.id, { text: `🎉 Congrats ${user} promoted to Admin! 👑`, mentions: [participant] })
        } else if (anu.action === 'demote') {
          await sock.sendMessage(anu.id, { text: `📉 ${user} demoted from Admin`, mentions: [participant] })
        }
      }
    } catch (e) { console.log("Welcome error:", e.message) }
  })

  // ── GROUP UPDATE - OPEN/CLOSE etc ──
  sock.ev.on('groups.update', async (updates) => {
    for (let u of updates) {
      try {
        if (u.announce === true) await sock.sendMessage(u.id, { text: "🔒 Group Closed - Only Admins can send messages" })
        if (u.announce === false) await sock.sendMessage(u.id, { text: "🔓 Group Opened - Everyone can send messages" })
        if (u.restrict === true) await sock.sendMessage(u.id, { text: "🔒 Group Locked - Only Admins can edit info" })
        if (u.restrict === false) await sock.sendMessage(u.id, { text: "🔓 Group Unlocked" })
      } catch {}
    }
  })

  // ── MESSAGES ──
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    for (const m of messages) {
      try {
        if (!m.message) continue
        if (m.key.fromMe) continue
        storeMsg(m)

        const from = m.key.remoteJid
        const isGroup = from.endsWith('@g.us')
        const sender = m.key.participant || m.key.remoteJid
        const body = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || m.message.videoMessage?.caption || ""

        // Auto Read + Typing
        try { await sock.readMessages([m.key]); await sock.sendPresenceUpdate('available', from) } catch {}

        // Auto React to .menu
        if (body.trim() === '.menu') {
          try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
        }

        // Anti-link check (if group)
        if (isGroup && config.group.antilink) {
          const hasLink = /(https?:\/\/|www\.|chat\.whatsapp\.com)/i.test(body)
          const isAdminCheck = async () => {
            try {
              const meta = await sock.groupMetadata(from)
              const p = meta.participants.find(x => x.id === sender)
              return p?.admin
            } catch { return false }
          }
          if (hasLink && !(await isAdminCheck())) {
            try {
              await sock.sendMessage(from, { delete: m.key })
              await sock.sendMessage(from, { text: `⚠️ @${sender.split('@')[0]} Links not allowed! 🩸`, mentions: [sender] })
            } catch {}
            continue
          }
        }

        // Anti-delete - if protocolMessage delete, resend
        const protoMsg = m.message.protocolMessage
        if (protoMsg?.type === 0 && config.protection.antidelete) {
          const deletedKey = protoMsg.key
          const cached = msgCache.get(deletedKey.id)
          if (cached) {
            try {
              await sock.sendMessage(from, { text: `🩸 *ANTI-DELETE* 🩸\n\n@${deletedKey.participant?.split('@')[0] || 'Someone'} deleted a message!\n\nRecovered below:` , mentions: [deletedKey.participant || sender] })
              await sock.sendMessage(from, { forward: cached.message })
            } catch {}
          }
          continue
        }

        // Handle commands
        await handle(sock, m, plugins)

        // Save user to DB
        try {
          const dbPath = './database/users.json'
          let users = JSON.parse(fs.readFileSync(dbPath))
          const id = sender
          if (!users[id]) users[id] = { messages: 0, commands: 0, joined: Date.now() }
          users[id].messages = (users[id].messages || 0) + 1
          if (body.startsWith(config.prefix)) users[id].commands = (users[id].commands || 0) + 1
          fs.writeFileSync(dbPath, JSON.stringify(users, null, 2))
        } catch {}

      } catch (err) {
        console.log("Message error:", err.message)
      }
    }
  })

  // ── CALLS - REJECT ──
  sock.ev.on('call', async (calls) => {
    for (let call of calls) {
      if (call.status === 'offer') {
        try { await sock.rejectCall(call.id, call.from) } catch {}
      }
    }
  })

  // ── STATUS / STORIES ──
  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (let m of messages) {
      if (m.key.remoteJid === 'status@broadcast' && config.autoStatusView) {
        try { await sock.readMessages([m.key]) } catch {}
      }
    }
  })

  return sock
}

// ── START ──
startBot().catch(e => {
  console.log("❌ Fatal:", e)
  setTimeout(() => startBot(), 5000)
})

// ── UN
