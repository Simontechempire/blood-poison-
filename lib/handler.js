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
      // Support both array export and object with commands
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

async function handle(sock, m, plugins) {
  try {
    if (!m.message) return
    if (m.key.fromMe) return

    const from = m.key.remoteJid
    const sender = m.key.participant || m.key.remoteJid
    const senderNum = sender.split('@')[0].replace(':', '')
    const isGroup = from.endsWith('@g.us')
    const isOwner = config.ownerNumbers.includes(senderNum) || senderNum === config.ownerNumber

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

    // Find command
    const cmd = plugins.find(c => c.name === cmdName || (c.alias && c.alias.includes(cmdName)))
    if (!cmd) {
      // Unknown command - ignore silently, do not spam
      return
    }

    // ── BAN CHECK ──
    try {
      if (fs.existsSync('./database/users.json')) {
        const users = JSON.parse(fs.readFileSync('./database/users.json'))
        if (users[sender]?.banned && !isOwner) {
          await sock.sendMessage(from, { text: `🚫 You are banned from using BLOOD POISON.\nContact owner: ${config.ownerName}` }, { quoted: m })
          return
        }
      }
    } catch {}

    // ── GROUP SETTINGS CHECK - Antilink handled in index.js, here only mute check ──
    if (isGroup) {
      try {
        if (fs.existsSync('./database/groups.json')) {
          const groups = JSON.parse(fs.readFileSync('./database/groups.json'))
          const g = groups[from]
          // If group is muted in DB and user is not admin/owner, block commands except unmute
          if (g?.muted && cmdName !== 'unmute' && !isOwner) {
            const meta = await sock.groupMetadata(from)
            const p = meta.participants.find(x => x.id === sender)
            const isAdmin = p?.admin === 'admin' || p?.admin === 'superadmin'
            if (!isAdmin) return
          }
        }
      } catch {}
    }

    // ── LOG ──
    console.log(`\n🩸 CMD: .${cmdName} | From: ${senderNum} | Group: ${isGroup ? from : 'DM'} | Text: ${text.slice(0, 50)}`)

    // ── REPLY HELPER ──
    const reply = async (txt, options = {}) => {
      if (typeof txt === 'string') {
        await sock.sendMessage(from, { text: txt, ...options }, { quoted: m })
      } else {
        await sock.sendMessage(from, txt, { quoted: m })
      }
    }

    // ── RUN COMMAND ──
    await cmd.run(sock, {
      from,
      m,
      args,
      text,
      config,
      sender,
      senderNum,
      isGroup,
      isOwner,
      reply,
      react: () => react(sock, from, m)
    })

    // ── SAVE USER STATS ──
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
