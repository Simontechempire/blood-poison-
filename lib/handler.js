const fs = require('fs')
const path = require('path')
const config = require('../config')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

function loadPlugins() {
  const plugins = []
  const pluginsDir = path.join(__dirname, '../plugins')
  if (!fs.existsSync(pluginsDir)) {
    console.log("❌ Plugins folder not found")
    return plugins
  }
  const files = fs.readdirSync(pluginsDir).filter(f => f.endsWith('.js'))
  console.log(`\n📁 Loading plugins from ${files.length} files...`)
  for (const file of files) {
    try {
      const filePath = path.join(pluginsDir, file)
      delete require.cache[require.resolve(filePath)]
      const cmds = require(filePath)
      const list = Array.isArray(cmds) ? cmds : cmds.commands || []
      for (const cmd of list) {
        if (!cmd.name || typeof cmd.run !== 'function') {
          console.log(`⚠️ Skipped invalid command in ${file}`)
          continue
        }
        plugins.push({ ...cmd, file })
      }
      console.log(`✅ ${file} - ${list.length} commands`)
    } catch (e) {
      console.log(`❌ Failed to load ${file}: ${e.message}`)
    }
  }
  console.log(`\n✅ Total commands loaded: ${plugins.length}`)
  return plugins
}

// ── MINKIRA LID HELPERS - fallback if index.js not loaded yet ──
function cleanNumLocal(id) {
  if (global.cleanNum) return global.cleanNum(id)
  return String(id || "").split("@")[0].replace(/[^0-9]/g, "").split(":")[0]
}
function resolveSenderLocal(m, sock) {
  if (global.resolveSender) return global.resolveSender(m, sock)
  return m.key.participant || m.key.remoteJid
}

async function handle(sock, m, plugins) {
  try {
    if (!m.message) return
    if (m.key.remoteJid === 'status@broadcast') return

    const from = m.key.remoteJid
    const isGroup = from.endsWith('@g.us')
    const isFromMe = !!m.key.fromMe

    // ── MINKIRA: LID FIX - learn mapping ──
    if (sock._lidToJid) {
      if (m.key.participant && m.key.participantAlt) sock._lidToJid.set(m.key.participant, m.key.participantAlt)
      if (m.key.remoteJid && m.key.remoteJidAlt) sock._lidToJid.set(m.key.remoteJid, m.key.remoteJidAlt)
    }
    if (isFromMe && m.key.participant && String(m.key.participant).endsWith("@lid")) sock._ownerLid = m.key.participant

    // ── MINKIRA: resolve sender - NOT raw participant ──
    const resolvedSender = resolveSenderLocal(m, sock)
    const sender = isFromMe ? (sock.user?.id || sock._sessionId || from) : (resolvedSender || m.key.participant || m.key.remoteJid)
    const senderForCheck = resolvedSender || sender
    const senderNum = cleanNumLocal(senderForCheck)

    // ── MINKIRA: check BOTH JID + LID + Alt - 3 levels ──
    // Main Owner = You - controls ALL sessions
    // Bot Owner = Whoever paired THIS session - controls ONLY his session
    // Sudo = Added by Bot Owner later
    // NO fixed pair number - sessionOwner comes from sessions/<number>/owner.json
    let isMainOwner = false
    let isBotOwner = false
    let isSudoUser = false
    try {
      const checkList = [senderForCheck, m.key.participant, m.key.participantAlt].filter(Boolean)
      if (typeof global.isMainOwner === 'function') {
        isMainOwner = checkList.some(s => global.isMainOwner(s))
      } else if (typeof sock.isMainOwner === 'function') {
        isMainOwner = checkList.some(s => sock.isMainOwner(s))
      } else {
        isMainOwner = senderNum === cleanNumLocal(global.MAIN_OWNER || config.mainOwner || config.ownerNumber || '2348071569915')
      }

      if (typeof global.isSessionOwner === 'function') {
        const sessId = sock._sessionId || sock.sessionOwner || global.currentSessionOwner
        isBotOwner = checkList.some(s => global.isSessionOwner(s, sessId, sock))
      } else if (typeof sock.isOwner === 'function') {
        isBotOwner = checkList.some(s => sock.isOwner(s))
      }

      if (typeof global.isSudo === 'function') {
        isSudoUser = checkList.some(s => global.isSudo(s, sock))
      } else if (typeof sock.isSudo === 'function') {
        isSudoUser = checkList.some(s => sock.isSudo(s))
      }
    } catch { }

    // isOwner = Main OR Bot Owner - for owner-only commands like .setpp .restart
    const isOwner = isMainOwner || isBotOwner
    const isSessionOwner = isBotOwner

    // ── MINKIRA: fromMe allowed ONLY if owner ──
    if (isFromMe && !isBotOwner && !isMainOwner) return

    const sessionOwner = sock._sessionOwner || sock.sessionOwner || global.currentSessionOwner || String(config.ownerNumber || '')
    const mainOwner = global.MAIN_OWNER || config.mainOwner || '2348071569915'

    // ── MODE CHECK - MINKIRA STYLE ──
    // public (default) = everyone in DM + group
    // private/self = only Bot Owner + Sudo + Main Owner
    // index.js already checks mode, this is second safety - same logic
    let mode = "public"
    try {
      if (typeof global.getSessionMode === 'function') mode = global.getSessionMode(sock._sessionId || sessionOwner)
      else mode = (config.mode || "public").toLowerCase()
    } catch {}
    if ((mode === "self" || mode === "private") && !isBotOwner && !isMainOwner && !isSudoUser) return

    const body = m.message.conversation
      || m.message.extendedTextMessage?.text
      || m.message.imageMessage?.caption
      || m.message.videoMessage?.caption
      || m.message.documentMessage?.caption
      || ""

    if (!body) return
    if (!body.startsWith(config.prefix)) return

    const args = body.slice(config.prefix.length).trim().split(/ +/)
    const cmdName = args.shift()?.toLowerCase()
    if (!cmdName) return
    const text = args.join(" ")

    const cmd = plugins.find(c => c.name === cmdName || (c.alias && c.alias.includes(cmdName)))
    if (!cmd) return

    // ── MODE COMMANDS - let index.js handle, but also handle here if index.js missed ──
    // .public / .private / .self already handled in index.js, skip double

    // ── BAN CHECK - Main Owner can never be banned, Bot Owner can never be banned in his session ──
    try {
      if (fs.existsSync('./database/users.json')) {
        const users = JSON.parse(fs.readFileSync('./database/users.json'))
        if (users[sender]?.banned && !isOwner) {
          await sock.sendMessage(from, { text: `🚫 You are banned from using BLOOD POISON.\nContact owner: ${config.ownerName}` }, { quoted: m })
          return
        }
      }
    } catch {}

    // ── GROUP MUTE CHECK - owners bypass ──
    if (isGroup) {
      try {
        if (fs.existsSync('./database/groups.json')) {
          const groups = JSON.parse(fs.readFileSync('./database/groups.json'))
          const g = groups[from]
          if (g?.muted && cmdName !== 'unmute' && !isOwner) {
            const meta = await sock.groupMetadata(from)
            const p = meta.participants.find(x => x.id === sender || x.id === resolvedSender)
            const isAdmin = p?.admin === 'admin' || p?.admin === 'superadmin'
            if (!isAdmin) return
          }
        }
      } catch {}
    }

    console.log(`\n🩸 CMD: .${cmdName} | From: ${senderNum} | fromMe: ${isFromMe} | Main: ${isMainOwner} | BotOwner: ${isBotOwner} | Sudo: ${isSudoUser} | Session: ${sock._sessionId || sessionOwner} | Mode: ${mode} | Group: ${isGroup ? from : 'DM'} | Text: ${text.slice(0, 50)}`)

    const reply = async (txt, options = {}) => {
      if (typeof txt === 'string') {
        await sock.sendMessage(from, { text: txt, ...options }, { quoted: m })
      } else {
        await sock.sendMessage(from, txt, { quoted: m })
      }
    }

    // ── RUN COMMAND - PUBLIC BOT: plugins must NOT re-check config.ownerNumber ──
    // Plugins should use `isOwner` passed here for owner-only commands only.
    // Public commands (.ping .menu .ai etc) must NOT check isOwner.
    await cmd.run(sock, {
      from,
      m,
      args,
      text,
      config,
      sender,
      senderNum,
      isGroup,
      isOwner, // Main OR Bot Owner
      isMainOwner,
      isBotOwner,
      isSessionOwner,
      isSudo: isSudoUser,
      isSudoUser,
      sessionOwner,
      mainOwner,
      mode,
      reply,
      react: () => react(sock, from, m)
    })

    try {
      let users = {}
      if (fs.existsSync('./database/users.json')) users = JSON.parse(fs.readFileSync('./database/users.json'))
      if (!users[sender]) users[sender] = { messages: 0, commands: 0, firstSeen: Date.now() }
      users[sender].commands = (users[sender].commands || 0) + 1
      users[sender].lastCommand = cmdName
      users[sender].lastSeen = Date.now()
      fs.writeFileSync('./database/users.json', JSON.stringify(users, null, 2))
    } catch {}

  } catch (e) {
    console.log(`❌ Handler error for command: ${e.message}`)
    try {
      await sock.sendMessage(m.key.remoteJid, { text: `❌ Error running command.\n${e.message}\n🩸 BLOOD POISON` }, { quoted: m })
    } catch {}
  }
}

module.exports = { loadPlugins, handle }
