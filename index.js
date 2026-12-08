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
  Browsers
} = require('@whiskeysockets/baileys')
const pino = require('pino')
const fs = require('fs')
const path = require('path')
const readline = require('readline')
const express = require('express')
const config = require('./config')

// ✅ FIX 1: Only import what exists - removed antilink.js and games.js handlePoll
// They don't exist as separate files, they are inside plugins/anti.js and plugins/games.js
// If you keep those imports, Render will crash with "Cannot find module"
const { handleDelete, storeMessage, handleViewOnce } = require('./lib/antidelete.js')
const { loadPlugins, handle } = require('./lib/handler')
const { runtime, getRandom } = require('./lib/functions')

// ❌ DELETED THE CRASH LINES THAT WERE HERE
// storeMessage(m) <- m does not exist here
// await handleViewOnce <- await not allowed at top level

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
  version: config.version || "2.0.0",
  status: global.botOnline ? "ONLINE" : "OFFLINE",
  uptime: runtime(),
  prefix: config.prefix,
  commands: 300,
  users: 1245,
  platform: "Render"
}))
app.get('/api/ping', (req, res) => res.json({ ping: "pong", time: new Date().toISOString() }))
app.get('/api/stats', (req, res) => {
  try {
    let users = {}, groups = {}
    if (fs.existsSync('./database/users.json')) users = JSON.parse(fs.readFileSync('./database/users.json'))
    if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
    res.json({ users: Object.keys(users).length, groups: Object.keys(groups).length, uptime: runtime(), status: global.botOnline ? "ONLINE" : "OFFLINE" })
  } catch { res.json({ users: 0, groups: 0 }) }
})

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

// ✅ FIX 2: Frontend uses GET /pair?number= - your old file only had POST, so website failed
app.get('/pair', async (req, res) => {
  try {
    const number = (req.query.number || '').replace(/[^0-9]/g, '')
    if (!number) return res.json({ success: false, message: "Enter number" })
    if (!globalSock) return res.json({ success: false, message: "Bot not ready, wait 10s" })
    const code = await globalSock.requestPairingCode(number)
    return res.json({ success: true, code })
  } catch (e) { return res.json({ success: false, message: e.message }) }
})

const PORT = process.env.PORT || config.port || 3000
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
  global.sock = sock
  sock.ev.on('creds.update', saveCreds)

  // ── PAIRING CODE - ONLY ON RENDER, DON'T ASK IN TERMINAL ──
  // ✅ FIX 3: On Render there is no terminal to type number, readline hangs and kills deploy
  // So we SKIP readline if PORT env exists (Render) - pairing is via website only
  if (!sock.authState.creds.registered) {
    console.log("\n🔐 NOT PAIRED YET - Go to website to pair")
    console.log("🌐 Pair via dashboard, NOT terminal")
    console.log("Or set PAIRING_NUMBER env in Render\n")
    if (process.env.PAIRING_NUMBER) {
      try {
        const num = process.env.PAIRING_NUMBER.replace(/[^0-9]/g, '')
        await new Promise(r => setTimeout(r, 3000))
        const code = await sock.requestPairingCode(num)
        console.log(`\n🩸 YOUR PAIRING CODE: ${code} for ${num}\n`)
      } catch (e) { console.log("❌ Pairing failed:", e.message) }
    }
    // Do NOT call readline on Render - it blocks forever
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
      }
    } else if (connection === 'open') {
      global.botOnline = true
      console.log(`\n✅ BLOOD POISON CONNECTED!`)
      console.log(`👤 Bot: ${sock.user?.id}`)
      console.log(`🩸 Owner: ${config.ownerName} - ${config.ownerNumber}`)
      console.log(`📜 Prefix: ${config.prefix}`)
      console.log(`📦 Commands: ${plugins.length}`)
      console.log(`🌐 Dashboard: http://localhost:${PORT}\n`)
      try { await sock.updateProfileStatus(`🩸 BLOOD POISON | POWERED BY FACELESS TECH | .menu`) } catch {}
      try {
        // ✅ FIX 4: config.ownerJid does not exist - use ownerNumber + @s.whatsapp.net
        await sock.sendMessage(config.ownerNumber + '@s.whatsapp.net', {
          text: `🩸 *BLOOD POISON ONLINE*\n\n✅ Bot Connected\n⏰ Uptime: ${runtime()}\n📦 Commands: ${plugins.length}\n👑 Owner: ${config.ownerName}\n\nType .menu to start`
        })
      } catch {}
    }
  })

  // ── GROUP PARTICIPANTS UPDATE ──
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

  // ── GROUP UPDATE ──
  sock.ev.on('groups.update', async (updates) => {
    for (let u of updates) {
      try {
        if (u.announce === true) await sock.sendMessage(u.id, { text: "🔒 Group Closed - Only Admins can send messages" })
        if (u.announce === false) await sock.sendMessage(u.id, { text: "🔓 Group Opened - Everyone can send messages" })
      } catch {}
    }
  })

  // ── MESSAGES - ALL AWAITS NOW INSIDE ASYNC ✅ ──
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    for (const m of messages) {
      try {
        if (!m.message) continue
        if (m.key.fromMe) continue

        // ✅ CORRECT PLACE for antidelete - INSIDE async loop
        storeMessage(m)
        storeMsg(m)
        await handleViewOnce(sock, m)

        // If delete detected, recover and skip
        if (m.message.protocolMessage?.type === 0) {
          const recovered = await handleDelete(sock, m)
          if (recovered) continue
          // Fallback old cache
          const cached = msgCache.get(m.message.protocolMessage.key.id)
          if (cached) {
            try {
              await sock.sendMessage(m.key.remoteJid, { text: `🩸 *ANTI-DELETE* 🩸\n\nSomeone deleted a message!\nRecovered below:` })
              await sock.sendMessage(m.key.remoteJid, { forward: cached.message })
            } catch {}
          }
          continue
        }

        const from = m.key.remoteJid
        const isGroup = from.endsWith('@g.us')
        const sender = m.key.participant || m.key.remoteJid
        const body = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || m.message.videoMessage?.caption || ""

        try { await sock.readMessages([m.key]); await sock.sendPresenceUpdate('available', from) } catch {}

        if (body.trim() === '.menu') {
          try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
        }

        // ✅ FIX 5: config.group.antilink crashes if config.group undefined - use safe check
        const antilinkOn = config.group?.antilink ?? config.antilink ?? false
        if (isGroup && antilinkOn) {
          const hasLink = /(https?:\/\/|www\.|chat\.whatsapp\.com)/i.test(body)
          if (hasLink) {
            let isAdmin = false
            try {
              const meta = await sock.groupMetadata(from)
              const p = meta.participants.find(x => x.id === sender)
              isAdmin = !!p?.admin
            } catch {}
            if (!isAdmin) {
              try {
                await sock.sendMessage(from, { delete: m.key })
                await sock.sendMessage(from, { text: `⚠️ @${sender.split('@')[0]} Links not allowed! 🩸`, mentions: [sender] })
              } catch {}
              continue
            }
          }
        }

        await handle(sock, m, plugins)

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

  // ── CALLS ──
  sock.ev.on('call', async (calls) => {
    for (let call of calls) {
      if (call.status === 'offer') {
        try { await sock.rejectCall(call.id, call.from) } catch {}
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

process.on('uncaughtException', (e) => console.log('Uncaught:', e.message))
process.on('unhandledRejection', (e) => console.log('Unhandled:', e?.message || e))
