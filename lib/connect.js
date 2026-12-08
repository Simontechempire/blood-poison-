const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers
} = require('@whiskeysockets/baileys')
const pino = require('pino')
const fs = require('fs')
const config = require('../config')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

async function connect() {
  // Ensure sessions folder exists
  if (!fs.existsSync('./sessions')) fs.mkdirSync('./sessions', { recursive: true })

  const { state, saveCreds } = await useMultiFileAuthState('./sessions')
  const { version } = await fetchLatestBaileysVersion()

  console.log(`\n📦 Baileys Version: ${version.join('.')}`)
  console.log(`🩸 Session: ./sessions`)
  console.log(`👑 Owner: ${config.ownerName} - ${config.ownerNumber}`)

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
    emitOwnEvents: true,
    fireInitQueries: true,
    getMessage: async (key) => {
      // For antidelete - return cached message if needed
      // Main cache is in index.js, this is fallback
      return undefined
    }
  })

  sock.ev.on('creds.update', saveCreds)

  // Helper: Check if paired
  sock.isPaired = () => {
    return !!sock.authState?.creds?.registered
  }

  // Helper: Request pairing code
  sock.getPairingCode = async (number) => {
    const clean = number.replace(/[^0-9]/g, '')
    if (!clean || clean.length < 10) throw new Error('Invalid number. Example: 2348012345678')
    // Wait for connection to be ready
    await new Promise(r => setTimeout(r, 2000))
    const code = await sock.requestPairingCode(clean)
    console.log(`\n══════════════════════════════════════`)
    console.log(`🩸 PAIRING CODE for ${clean}: ${code}`)
    console.log(`👉 WhatsApp > Linked Devices > Link with code`)
    console.log(`══════════════════════════════════════\n`)
    return code
  }

  // Helper: Send message with auto react
  sock.sendBlood = async (jid, text, quoted) => {
    await sock.sendMessage(jid, { text: `${text}\n\n🩸 BLOOD POISON` }, { quoted })
  }

  // Helper: Get profile picture with fallback
  sock.getPP = async (jid) => {
    try {
      return await sock.profilePictureUrl(jid, 'image')
    } catch {
      return config.menuPics[0]
    }
  }

  // Helper: Get user name
  sock.getName = async (jid) => {
    try {
      const contact = await sock.getContactById(jid)
      if (contact?.notify) return contact.notify
      if (contact?.name) return contact.name
    } catch {}
    return jid.split('@')[0]
  }

  // Helper: Check if user is admin in group
  sock.isAdmin = async (groupId, userId) => {
    try {
      const meta = await sock.groupMetadata(groupId)
      const p = meta.participants.find(x => x.id === userId)
      return p?.admin === 'admin' || p?.admin === 'superadmin'
    } catch { return false }
  }

  // Helper: Check if bot is admin
  sock.isBotAdmin = async (groupId) => {
    try {
      const meta = await sock.groupMetadata(groupId)
      const botId = sock.user.id.split(':')[0]
      const p = meta.participants.find(x => x.id.includes(botId))
      return p?.admin === 'admin' || p?.admin === 'superadmin'
    } catch { return false }
  }

  return sock
}

module.exports = { connect }
