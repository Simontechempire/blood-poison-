// ═══════════════════════════════════════════════════
// 🩸 BLOOD POISON BOT - MULTI-SESSION
// POWERED BY FACELESS TECH
// Main Owner: Faceless - 2348071569915
// Rule: Linker = Owner of HIS session. Main Owner = Owner of ALL.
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
const express = require('express')
const config = require('./config')

const { handleDelete, storeMessage, handleViewOnce } = require('./lib/antidelete.js')
const { loadPlugins, handle } = require('./lib/handler')
const { runtime, getRandom } = require('./lib/functions')

// ── OWNERS ──
// Main Owner controls ALL sessions. Never denied.
const MAIN_OWNER = '2348071569915'
const MAIN_OWNER_JID = MAIN_OWNER + '@s.whatsapp.net'
// Fallback if config has different owner
const CONFIG_OWNER = (config.ownerNumber || MAIN_OWNER).replace(/[^0-9]/g, '')

// Helper: is this sender an owner of THIS session?
// senderJid = person sending command
// sessionOwner = person who linked THIS bot
function isSessionOwner(senderJid, sessionOwner) {
  const sender = senderJid.replace(/[^0-9]/g, '')
  if (sender === MAIN_OWNER) return true // Faceless = owner everywhere
  if (sender === CONFIG_OWNER) return true
  if (sessionOwner && sender === sessionOwner.replace(/[^0-9]/g, '')) return true // Linker = owner of his session
  return false
}
// Expose for handler / plugins - handler can use this
global.isSessionOwner = isSessionOwner
global.MAIN_OWNER = MAIN_OWNER
global.MAIN_OWNER_JID = MAIN_OWNER_JID

// ── EXPRESS ──
const app = express()
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(express.static(path.join(__dirname, 'public')))

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')))
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')))
app.get('/api/status', (req, res) => res.json({
  bot: config.botName,
  mainOwner: 'Faceless Tech',
  mainOwnerNumber: MAIN_OWNER,
  version: config.version || "2.0.0",
  activeSessions: Object.keys(activeBots).length,
  sessions: Object.keys(activeBots),
  uptime: runtime(),
  prefix: config.prefix,
  status: Object.keys(activeBots).length > 0 ? "ONLINE" : "OFFLINE"
}))
app.get('/api/ping', (req, res) => res.json({ ping: "pong", time: new Date().toISOString() }))
app.get('/api/sessions', (req, res) => {
  const list = Object.entries(activeBots).map(([num, b]) => ({
    number: num,
    owner: num,
    online: b.online,
    botId: b.sock?.user?.id || null
  }))
  res.json({ success: true, count: list.length, sessions: list })
})

// ── PAIRING API - CREATES NEW SESSION, NEVER KILLS OLD ONES ──
app.post('/api/pair', async (req, res) => {
  try {
    const number = (req.body.number || '').replace(/[^0-9]/g, '')
    if (!number) return res.json({ success: false, message: "Enter number" })
    if (activeBots[number]) {
      // Already running - just give code from that bot
      try {
        const code = await activeBots[number].sock.requestPairingCode(number)
        return res.json({ success: true, code, number, message: "Session already running" })
      } catch (e) { return res.json({ success: false, message: e.message }) }
    }
    // Start NEW bot for this number - old bots keep running
    const sock = await startBot(number)
    // Wait 3s for socket ready then request code
    await new Promise(r => setTimeout(r, 3000))
    try {
      const code = await sock.requestPairingCode(number)
      console.log(`\n🩸 PAIRING CODE for ${number}: ${code}\n`)
      return res.json({ success: true, code, number })
    } catch (e) {
      return res.json({ success: false, message: "Bot starting, try again in 5s: " + e.message })
    }
  } catch (e) { return res.json({ success: false, message: e.message }) }
})

app.get('/pair', async (req, res) => {
  try {
    const number = (req.query.number || '').replace(/[^0-9]/g, '')
    if (!number) return res.json({ success: false, message: "Enter number" })
    if (!activeBots[number]) await startBot(number)
    await new Promise(r => setTimeout(r, 2000))
    const code = await activeBots[number].sock.requestPairingCode(number)
    return res.json({ success: true, code, number })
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
║  🩸 BLOOD POISON BOT - MULTI SESSION     ║
║  POWERED BY FACELESS TECH                ║
║  Main Owner: Faceless - 2348071569915    ║
║  Rule: Linker = Owner of his session     ║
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

// ── MULTI-BOT REGISTRY ──
// activeBots[number] = { sock, online, sessionOwner }
const activeBots = {}
global.activeBots = activeBots
// For old code that uses globalSock - point to main owner's bot if exists
global.getBot = (num) => activeBots[num]?.sock || null

// ── ANTI-DELETE CACHE PER BOT ──
function makeMsgCache() {
  const msgCache = new Map()
  const storeMsg = (m) => {
    try {
      const id = m.key.id
      if (m.message) msgCache.set(id, { from: m.key.remoteJid, sender: m.key.participant || m.key.remoteJid, message: m.message, time: Date.now() })
      if (msgCache.size > 500) { const first = msgCache.keys().next().value; msgCache.delete(first) }
    } catch {}
  }
  return { msgCache, storeMsg }
}

// ── START ONE BOT FOR ONE NUMBER ──
// sessionNumber = number that will pair / already paired this bot
// This function NEVER touches other sessions.
async function startBot(sessionNumber) {
  const cleanNum = String(sessionNumber).replace(/[^0-9]/g, '')
  if (activeBots[cleanNum]) return activeBots[cleanNum].sock

  // ✅ SEPARATE FOLDER PER BOT - THIS IS THE KEY FIX
  const sessionPath = path.join(__dirname, 'sessions', cleanNum)
  if (!fs.existsSync(sessionPath)) fs.mkdirSync(sessionPath, { recursive: true })

  const { state, saveCreds } = await useMultiFileAuthState(sessionPath)
  const { version } = await fetchLatestBaileysVersion()
  const { msgCache, storeMsg } = makeMsgCache()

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

  // Attach session info to sock so handler/plugins can know owner
  sock.sessionOwner = cleanNum // Linker = owner of this session
  sock.sessionOwnerJid = cleanNum + '@s.whatsapp.net'
  sock.mainOwner = MAIN_OWNER
  sock.isOwner = (senderJid) => isSessionOwner(senderJid, cleanNum)

  activeBots[cleanNum] = { sock, online: false, sessionOwner: cleanNum }
  if (cleanNum === MAIN_OWNER) { global.sock = sock; global.botOnline = false }

  sock.ev.on('creds.update', saveCreds)

  if (!sock.authState.creds.registered) {
    console.log(`\n🔐 SESSION ${cleanNum} NOT PAIRED YET - Pair via website /api/pair`)
    console.log(`🌐 Go to dashboard and enter ${cleanNum} to get pairing code\n`)
    // Auto-pair if env set for main owner only
    if (process.env.PAIRING_NUMBER && process.env.PAIRING_NUMBER.replace(/[^0-9]/g, '') === cleanNum) {
      try {
        await new Promise(r => setTimeout(r, 3000))
        const code = await sock.requestPairingCode(cleanNum)
        console.log(`\n🩸 PAIRING CODE: ${code} for ${cleanNum}\n`)
      } catch (e) { console.log("❌ Pairing failed:", e.message) }
    }
  }

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update
    if (qr) console.log(`QR [${cleanNum}]:`, qr)
    if (connection === 'close') {
      const reason = lastDisconnect?.error?.output?.statusCode
      const shouldReconnect = reason !== DisconnectReason.loggedOut
      console.log(`\n❌ Session ${cleanNum} closed, reason: ${reason}`)
      if (activeBots[cleanNum]) activeBots[cleanNum].online = false
      if (cleanNum === MAIN_OWNER) global.botOnline = false
      if (shouldReconnect) {
        console.log(`🔄 Reconnecting session ${cleanNum} in 5s... (other sessions NOT affected)`)
        delete activeBots[cleanNum]
        setTimeout(() => startBot(cleanNum), 5000)
      } else {
        console.log(`🚪 Session ${cleanNum} logged out. Delete ./sessions/${cleanNum} to re-pair.`)
        delete activeBots[cleanNum]
      }
    } else if (connection === 'open') {
      if (activeBots[cleanNum]) activeBots[cleanNum].online = true
      if (cleanNum === MAIN_OWNER) global.botOnline = true
      console.log(`\n✅ BLOOD POISON CONNECTED [${cleanNum}]`)
      console.log(`👤 Bot: ${sock.user?.id}`)
      console.log(`👑 Session Owner (Linker): ${cleanNum} - FULL CONTROL`)
      console.log(`👑 Main Owner (Super): ${MAIN_OWNER} - Faceless - FULL CONTROL`)
      console.log(`📜 Prefix: ${config.prefix}`)
      try { await sock.updateProfileStatus(`🩸 BLOOD POISON | OWNER: ${cleanNum} | .menu`) } catch {}
      // Notify BOTH owners - session owner + main owner (if different)
      const notifyList = [...new Set([cleanNum + '@s.whatsapp.net', MAIN_OWNER_JID])]
      for (const jid of notifyList) {
        try {
          await sock.sendMessage(jid, { text: `🩸 *BLOOD POISON ONLINE*\n\n✅ Bot Connected: ${sock.user?.id}\n👑 Session Owner: ${cleanNum}\n👑 Main Owner: Faceless (${MAIN_OWNER})\n⏰ Uptime: ${runtime()}\n📦 Commands: ${plugins.length}\n\nType .menu to start` })
        } catch {}
      }
    }
  })

  sock.ev.on('group-participants.update', async (anu) => {
    try {
      const metadata = await sock.groupMetadata(anu.id)
      for (let participant of anu.participants) {
        const user = "@" + participant.split("@")[0]
        if (anu.action === 'add') {
          const pic = getRandom(config.menuPics)
          await sock.sendMessage(anu.id, { image: { url: pic }, caption: `👋 *WELCOME* ${user}\n\nWelcome to *${metadata.subject}*\n🩸 BLOOD POISON welcomes you\nType *.menu* to see commands\n\nBLOOD NEVER FORGETS`, mentions: [participant] })
        } else if (anu.action === 'remove') {
          await sock.sendMessage(anu.id, { text: `👋 Goodbye ${user}, BLOOD will miss you 🩸`, mentions: [participant] })
        } else if (anu.action === 'promote') {
          await sock.sendMessage(anu.id, { text: `🎉 Congrats ${user} promoted to Admin! 👑`, mentions: [participant] })
        } else if (anu.action === 'demote') {
          await sock.sendMessage(anu.id, { text: `📉 ${user} demoted from Admin`, mentions: [participant] })
        }
      }
    } catch (e) { console.log(`Welcome error [${cleanNum}]:`, e.message) }
  })

  sock.ev.on('groups.update', async (updates) => {
    for (let u of updates) {
      try {
        if (u.announce === true) await sock.sendMessage(u.id, { text: "🔒 Group Closed - Only Admins can send messages" })
        if (u.announce === false) await sock.sendMessage(u.id, { text: "🔓 Group Opened - Everyone can send messages" })
      } catch {}
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    for (const m of messages) {
      try {
        if (!m.message) continue
        if (m.key.fromMe) continue

        storeMessage(m)
        storeMsg(m)
        await handleViewOnce(sock, m)

        if (m.message.protocolMessage?.type === 0) {
          const recovered = await handleDelete(sock, m)
          if (recovered) continue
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

        // ✅ Make current session owner available to handler/plugins
        // handler.js should check global.isSessionOwner(sender, sock.sessionOwner) NOT config.ownerNumber
        global.currentSessionOwner = cleanNum
        global.currentSock = sock

        try { await sock.readMessages([m.key]); await sock.sendPresenceUpdate('available', from) } catch {}

        if (body.trim() === '.menu') {
          try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
        }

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
        console.log(`Message error [${cleanNum}]:`, err.message)
      }
    }
  })

  sock.ev.on('call', async (calls) => {
    for (let call of calls) {
      if (call.status === 'offer') {
        try { await sock.rejectCall(call.id, call.from) } catch {}
      }
    }
  })

  return sock
}

// ── START - AUTO-LOAD ALL EXISTING SESSIONS ──
// On restart, every previously paired bot comes back online. No one is kicked.
async function startAllSessions() {
  const sessionsDir = path.join(__dirname, 'sessions')
  let numbers = []
  try {
    if (fs.existsSync(sessionsDir)) {
      numbers = fs.readdirSync(sessionsDir).filter(n => /^\d+$/.test(n))
    }
  } catch {}
  // Always ensure Main Owner session exists
  if (!numbers.includes(MAIN_OWNER)) numbers.unshift(MAIN_OWNER)
  // If env PAIRING_NUMBER set, ensure it too
  if (process.env.PAIRING_NUMBER) {
    const envNum = process.env.PAIRING_NUMBER.replace(/[^0-9]/g, '')
    if (envNum && !numbers.includes(envNum)) numbers.push(envNum)
  }
  console.log(`🩸 Starting ${numbers.length} session(s):`, numbers)
  for (const num of numbers) {
    try { await startBot(num) } catch (e) { console.log(`❌ Failed session ${num}:`, e.message) }
    await new Promise(r => setTimeout(r, 1000))
  }
}

startAllSessions().catch(e => {
  console.log("❌ Fatal:", e)
  setTimeout(() => startAllSessions(), 5000)
})

process.on('uncaughtException', (e) => console.log('Uncaught:', e.message))
process.on('unhandledRejection', (e) => console.log('Unhandled:', e?.message || e))
