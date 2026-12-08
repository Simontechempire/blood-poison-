// ═══════════════════════════════════════════════════
// 🩸 BLOOD POISON - MINKIRA STYLE - PUBLIC BOT
// POWERED BY FACELESS TECH
// PUBLIC = Everyone can link, everyone can use public commands
// Main Owner = 2348071569915 - controls ALL sessions
// Bot Owner = Whoever paired THAT session - controls ONLY his session
// NO fixed pair number - sessionId = number that pairs
// FIXED: sock.authState bug + pair bug + reconnect bug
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

// ── ONLY HARDCODED NUMBER = MAIN OWNER (YOU) ──
// NO BOT_NUMBER, NO PAIR NUMBER HERE - anyone can link
const MAIN_OWNER = '2348071569915'
const MAIN_OWNER_JID = MAIN_OWNER + '@s.whatsapp.net'

function cleanNum(id) {
  return String(id || "").split("@")[0].replace(/[^0-9]/g, "").split(":")[0]
}

// ── MINKIRA LID FIX ──
function resolveSender(msg, sock) {
  if (!msg || !msg.key) return null
  const participant = msg.key.participant
  const participantAlt = msg.key.participantAlt
  const remoteJid = msg.key.remoteJid
  const remoteJidAlt = msg.key.remoteJidAlt
  if (participant) {
    if (String(participant).endsWith("@lid") && participantAlt) return participantAlt
    if (String(participant).endsWith("@lid")) {
      if (sock && sock._lidToJid && sock._lidToJid.get(participant)) return sock._lidToJid.get(participant)
      if (sock && sock._ownerLid && String(participant) === String(sock._ownerLid)) return sock._sessionOwnerJid || sock._sessionOwner
      return participant
    }
    return participant
  }
  if (remoteJid) {
    if (String(remoteJid).endsWith("@lid") && remoteJidAlt) return remoteJidAlt
    if (String(remoteJid).endsWith("@lid") && sock && sock._lidToJid) return sock._lidToJid.get(remoteJid) || remoteJid
    return remoteJid
  }
  return null
}

function matchesOwner(sender, ownerStored, sock) {
  if (!sender || !ownerStored) return false
  if (cleanNum(sender) === cleanNum(ownerStored)) return true
  if (sock && sock._ownerLid && String(sender) === String(sock._ownerLid)) return true
  if (sock && sock._lidToJid) {
    const mapped = sock._lidToJid.get(String(sender))
    if (mapped && cleanNum(mapped) === cleanNum(ownerStored)) return true
  }
  return false
}

function isMainOwner(sender) {
  const num = cleanNum(sender)
  const mains = [MAIN_OWNER, config.mainOwner, config.ownerNumber, ...(config.ownerNumbers || [])]
  return mains.some(n => n && cleanNum(n) === num)
}

function isSessionOwner(sender, sessionId, sock) {
  if (isMainOwner(sender)) return true
  if (sock && sock._ownerLid && (String(sender) === String(sock._ownerLid) || cleanNum(sender) === cleanNum(sock._ownerLid))) return true
  if (sock && sock._sessionOwner) return matchesOwner(sender, sock._sessionOwner, sock) || cleanNum(sender) === cleanNum(sock._sessionOwner)
  return cleanNum(sender) === cleanNum(sessionId)
}

function isSudo(sender, sock) {
  if (!sock || !sock._sessionSudo) return false
  return sock._sessionSudo.some(n => cleanNum(n) === cleanNum(sender))
}

const sessionModes = new Map()
function getSessionMode(sessionId) {
  return (sessionModes.get(String(sessionId)) || config.mode || "public").toLowerCase()
}
function setSessionMode(sessionId, mode) {
  sessionModes.set(String(sessionId), mode.toLowerCase())
}

global.isSessionOwner = isSessionOwner
global.isMainOwner = isMainOwner
global.isSudo = isSudo
global.resolveSender = resolveSender
global.cleanNum = cleanNum
global.MAIN_OWNER = MAIN_OWNER
global.MAIN_OWNER_JID = MAIN_OWNER_JID
global.getSessionMode = getSessionMode
global.setSessionMode = setSessionMode
global._minkira = { getSessionMode, setSessionMode, isMainOwner, isSessionOwner, isSudo }

const activeBots = {}
global.activeBots = activeBots
global.getBot = (num) => activeBots[num]?.sock || null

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
  mode: "public - everyone can link",
  status: Object.keys(activeBots).length > 0 ? "ONLINE" : "OFFLINE"
}))
app.get('/api/ping', (req, res) => res.json({ ping: "pong", time: new Date().toISOString() }))
app.get('/api/sessions', (req, res) => {
  const list = Object.entries(activeBots).map(([num, b]) => ({
    number: num,
    owner: b.sock?._sessionOwner || num,
    mode: getSessionMode(num),
    online: b.online,
    botId: b.sock?.user?.id || null
  }))
  res.json({ success: true, count: list.length, sessions: list })
})

// ── PAIRING - PUBLIC: ANY NUMBER CAN LINK - FIXED ──
app.post('/api/pair', async (req, res) => {
  try {
    const number = (req.body.number || '').replace(/[^0-9]/g, '')
    if (!number) return res.json({ success: false, message: "Enter number" })
    let sock = activeBots[number]?.sock
    // FIX: Do NOT delete a registered bot. Only reuse it.
    if (sock?.authState?.creds?.registered) return res.json({ success: true, message: "Already registered", sessionId: number })
    if (!sock) sock = await startBot(number)
    await new Promise(r => setTimeout(r, 2500))
    if (!sock.authState.creds.registered) {
      const code = await sock.requestPairingCode(number)
      console.log(`🔐 Pairing code for ${number}: ${code}`)
      return res.json({ success: true, code, number, sessionId: number })
    }
    return res.json({ success: true, message: "Already registered", sessionId: number })
  } catch (e) { console.log("Pair error:", e.message); return res.json({ success: false, message: e.message }) }
})

app.get('/pair', async (req, res) => {
  try {
    const number = (req.query.number || '').replace(/[^0-9]/g, '')
    if (!number) return res.json({ success: false, message: "Enter number" })
    if (!activeBots[number]) await startBot(number)
    await new Promise(r => setTimeout(r, 2500))
    const sock = activeBots[number].sock
    if (sock.authState.creds.registered) return res.json({ success: true, message: "Already registered", sessionId: number })
    const code = await sock.requestPairingCode(number)
    return res.json({ success: true, code, number, sessionId: number })
  } catch (e) { return res.json({ success: false, message: e.message }) }
})

const PORT = process.env.PORT || config.port || 3000
app.listen(PORT, () => console.log(`\n🌐 Dashboard: http://localhost:${PORT}`))

console.clear()
console.log(`
╔══════════════════════════════════════════╗
║  🩸 BLOOD POISON - MINKIRA STYLE         ║
║  PUBLIC BOT - EVERYONE CAN LINK          ║
║  Main Owner: ${MAIN_OWNER}               ║
╚══════════════════════════════════════════╝
`)

;['./sessions','./tmp','./database','./media','./logs','./public'].forEach(d => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true })
})
if (!fs.existsSync('./database/users.json')) fs.writeFileSync('./database/users.json', '{}')
if (!fs.existsSync('./database/groups.json')) fs.writeFileSync('./database/groups.json', '{}')
if (!fs.existsSync('./database/settings.json')) fs.writeFileSync('./database/settings.json', JSON.stringify({ antilink:true, welcome:true, antidelete:true }, null, 2))

const plugins = loadPlugins()
console.log(`✅ Loaded ${plugins.length} commands from plugins/`)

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

async function startBot(sessionNumber) {
  const cleanNumSession = String(sessionNumber).replace(/[^0-9]/g, '')
  if (activeBots[cleanNumSession]) return activeBots[cleanNumSession].sock

  const sessionPath = path.join(__dirname, 'sessions', cleanNumSession)
  if (!fs.existsSync(sessionPath)) fs.mkdirSync(sessionPath, { recursive: true })

  const ownerFile = path.join(sessionPath, 'owner.json')
  let sessionOwner = cleanNumSession
  let sessionSudo = []
  let sessionModeSaved = null
  if (fs.existsSync(ownerFile)) {
    try {
      const saved = JSON.parse(fs.readFileSync(ownerFile, 'utf8'))
      sessionOwner = saved.owner || sessionOwner
      sessionSudo = saved.sudo || []
      sessionModeSaved = saved.mode || null
    } catch {}
  } else {
    fs.writeFileSync(ownerFile, JSON.stringify({ owner: sessionOwner, sudo: [], mode: config.mode || "public", pairedAt: Date.now() }, null, 2))
  }
  if (sessionModeSaved) sessionModes.set(String(cleanNumSession), sessionModeSaved)

  const { state, saveCreds } = await useMultiFileAuthState(sessionPath)
  const { version } = await fetchLatestBaileysVersion()
  const { msgCache, storeMsg } = makeMsgCache()

  const sock = makeWASocket({
    version,
    auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })) },
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: Browsers.macOS("Chrome"),
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
    syncFullHistory: false,
    defaultQueryTimeoutMs: 60000,
    keepAliveIntervalMs: 30000,
    getMessage: async () => undefined
  })

  // 🔥 FIX 1: Baileys does NOT create sock.authState. We create it.
  sock.authState = { creds: state.creds, keys: state.keys }

  sock._sessionOwner = sessionOwner
  sock._sessionSudo = sessionSudo
  sock._ownerFile = ownerFile
  sock._sessionId = cleanNumSession
  sock._lidToJid = new Map()
  sock._ownerLid = null
  sock._sessionOwnerJid = sessionOwner.includes("@") ? sessionOwner : sessionOwner + '@s.whatsapp.net'
  sock.sessionOwner = sessionOwner
  sock.sessionOwnerJid = sock._sessionOwnerJid
  sock.mainOwner = MAIN_OWNER
  sock.isOwner = (senderJid) => isSessionOwner(senderJid, cleanNumSession, sock)
  sock.isMainOwner = (senderJid) => isMainOwner(senderJid)
  sock.isSudo = (senderJid) => isSudo(senderJid, sock)

  activeBots[cleanNumSession] = { sock, online: false, sessionOwner }
  if (cleanNumSession === MAIN_OWNER) { global.sock = sock }

  if (sock._keepAlive) clearInterval(sock._keepAlive)
  sock._keepAlive = setInterval(async () => { try { await sock.sendPresenceUpdate('available') } catch {} }, 25000)

  // 🔥 FIX 2: Keep authState in sync + save creds
  sock.ev.on('creds.update', () => {
    sock.authState.creds = state.creds
    saveCreds()
  })

  // 🔥 FIX 3: Use state.creds, NOT sock.authState that did not exist before
  if (!state.creds.registered) {
    console.log(`\n🔐 SESSION ${cleanNumSession} NOT PAIRED YET - Pair via website`)
    if (process.env.PAIRING_NUMBER && process.env.PAIRING_NUMBER.replace(/[^0-9]/g, '') === cleanNumSession) {
      try {
        await new Promise(r => setTimeout(r, 3000))
        const code = await sock.requestPairingCode(cleanNumSession)
        console.log(`\n🩸 PAIRING CODE: ${code} for ${cleanNumSession}\n`)
      } catch (e) { console.log("❌ Pairing failed:", e.message) }
    }
  }

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update
    if (qr) console.log(`QR [${cleanNumSession}]:`, qr)
    if (connection === 'close') {
      const reason = lastDisconnect?.error?.output?.statusCode
      // FIX: 401 / loggedOut = need re-pair, do NOT auto-restart loop. Others = reconnect.
      const shouldReconnect = reason !== DisconnectReason.loggedOut && reason !== 401
      console.log(`\n❌ Session ${cleanNumSession} closed, reason: ${reason}`)
      if (activeBots[cleanNumSession]) activeBots[cleanNumSession].online = false
      if (sock._keepAlive) clearInterval(sock._keepAlive)
      if (activeBots[cleanNumSession]?.sock === sock) delete activeBots[cleanNumSession]
      if (shouldReconnect) {
        const delay = reason === 515 ? 5000 : 3000
        setTimeout(() => { if (!activeBots[cleanNumSession]) startBot(cleanNumSession) }, delay)
      } else {
        console.log(`🔒 Session ${cleanNumSession} logged out - need re-pair`)
      }
    } else if (connection === 'open') {
      if (activeBots[cleanNumSession]) activeBots[cleanNumSession].online = true
      console.log(`\n✅ BLOOD POISON CONNECTED [${cleanNumSession}]`)
      console.log(`👤 Bot: ${sock.user?.id}`)
      const realOwner = cleanNum(sock.user?.id)
      if (sock.user?.id && String(sock.user.id).endsWith("@lid")) {
        sock._ownerLid = sock.user.id
        if (sock.user?.jid) sock._sessionOwnerJid = sock.user.jid
      } else if (realOwner) {
        sock._sessionOwnerJid = sock.user.id
      }
      if (realOwner && realOwner !== sessionOwner && !String(sock.user?.id).endsWith("@lid")) {
        sessionOwner = realOwner
        sock._sessionOwner = realOwner
        sock.sessionOwner = realOwner
        try { fs.writeFileSync(ownerFile, JSON.stringify({ owner: realOwner, sudo: sessionSudo, mode: getSessionMode(cleanNumSession), pairedAt: Date.now() }, null, 2)) } catch {}
        console.log(`👑 [${cleanNumSession}] Bot Owner set to ${realOwner}`)
      }
      console.log(`👑 Session Owner: ${sock._sessionOwner} | Main Owner: ${MAIN_OWNER}`)
      try { await sock.updateProfileStatus(`🩸 BLOOD POISON | OWNER: ${sock._sessionOwner} | .menu`) } catch {}
      try { await sock.sendPresenceUpdate('available') } catch {}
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
    } catch (e) { console.log(`Welcome error [${cleanNumSession}]:`, e.message) }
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
        const isFromMe = !!m.key.fromMe

        if (m.key.participant && m.key.participantAlt) sock._lidToJid.set(m.key.participant, m.key.participantAlt)
        if (m.key.remoteJid && m.key.remoteJidAlt) sock._lidToJid.set(m.key.remoteJid, m.key.remoteJidAlt)
        if (isFromMe && m.key.participant && String(m.key.participant).endsWith("@lid")) sock._ownerLid = m.key.participant

        const resolvedSender = resolveSender(m, sock)
        const sender = isFromMe ? (sock.user?.id || cleanNumSession) : (resolvedSender || m.key.participant || m.key.remoteJid)
        const senderForOwnerCheck = resolvedSender || sender

        const isBotOwner = isSessionOwner(senderForOwnerCheck, cleanNumSession, sock) ||
          (m.key.participant && isSessionOwner(m.key.participant, cleanNumSession, sock)) ||
          (m.key.participantAlt && isSessionOwner(m.key.participantAlt, cleanNumSession, sock))
        const isMain = isMainOwner(senderForOwnerCheck) ||
          (m.key.participant && isMainOwner(m.key.participant)) ||
          (m.key.participantAlt && isMainOwner(m.key.participantAlt))
        const isSudoUser = isSudo(senderForOwnerCheck, sock)

        if (isFromMe && !isBotOwner && !isMain) continue
        if (m.key.remoteJid === 'status@broadcast') continue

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
        const body = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || m.message.videoMessage?.caption || ""

        global.currentSessionOwner = sock._sessionOwner
        global.currentSock = sock
        global.currentIsBotOwner = isBotOwner
        global.currentIsMain = isMain

        if (!isFromMe) {
          try { await sock.readMessages([m.key]); await sock.sendPresenceUpdate('available', from) } catch {}
        }

        if (body.trim() === '.menu') {
          try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
        }

        const cmdLower = body.trim().toLowerCase()
        if (cmdLower === ".self" || cmdLower === ".public" || cmdLower === ".private" || cmdLower.startsWith(".mode ")) {
          if (!isBotOwner && !isMain) continue
          let newMode = "public"
          if (cmdLower === ".self" || cmdLower.includes("self")) newMode = "self"
          else if (cmdLower === ".private" || cmdLower.includes("private")) newMode = "private"
          else if (cmdLower === ".public" || cmdLower.includes("public")) newMode = "public"
          else continue
          setSessionMode(cleanNumSession, newMode)
          try {
            const cur = JSON.parse(fs.readFileSync(ownerFile, 'utf8'))
            cur.mode = newMode
            fs.writeFileSync(ownerFile, JSON.stringify(cur, null, 2))
          } catch {}
          await sock.sendMessage(from, { text: `✅ [${cleanNumSession}] Mode set to ${newMode}. This does NOT affect other sessions.` })
          continue
        }

        const mode = getSessionMode(cleanNumSession)
        if ((mode === "self" || mode === "private") && !isBotOwner && !isMain && !isSudoUser) continue

        const antilinkOn = config.group?.antilink ?? config.antilink ?? false
        if (isGroup && antilinkOn && !isFromMe) {
          const hasLink = /(https?:\/\/|www\.|chat\.whatsapp\.com)/i.test(body)
          if (hasLink) {
            let isAdmin = false
            try {
              const meta = await sock.groupMetadata(from)
              const p = meta.participants.find(x => x.id === sender || x.id === resolvedSender)
              isAdmin = !!p?.admin
            } catch {}
            if (!isAdmin) {
              try {
                await sock.sendMessage(from, { delete: m.key })
                await sock.sendMessage(from, { text: `⚠️ @${cleanNum(sender)} Links not allowed! 🩸`, mentions: [sender] })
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
        console.log(`Message error [${cleanNumSession}]:`, err.message)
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

// ── START: ONLY RESTORE OLD SESSIONS, DON'T FORCE ANY NUMBER ──
async function startAllSessions() {
  const sessionsDir = path.join(__dirname, 'sessions')
  let numbers = []
  try {
    if (fs.existsSync(sessionsDir)) numbers = fs.readdirSync(sessionsDir).filter(n => /^\d+$/.test(n) && fs.statSync(path.join(sessionsDir, n)).isDirectory())
  } catch {}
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
