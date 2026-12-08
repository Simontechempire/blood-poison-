const fs = require('fs')

// Cache for deleted messages - max 1000 messages
const msgCache = new Map()
const MAX_CACHE = 1000

// Save message to cache when received
function storeMessage(m) {
  try {
    if (!m.message) return
    if (m.key.fromMe) return
    // Do not cache protocol messages (delete notifications)
    if (m.message.protocolMessage) return
    const id = m.key.id
    if (!id) return
    msgCache.set(id, {
      from: m.key.remoteJid,
      sender: m.key.participant || m.key.remoteJid,
      senderName: m.pushName || m.key.participant?.split('@')[0] || 'Unknown',
      message: m.message,
      timestamp: m.messageTimestamp ? Number(m.messageTimestamp) * 1000 : Date.now(),
      type: Object.keys(m.message)[0] || 'unknown'
    })
    // Limit cache size - delete oldest
    if (msgCache.size > MAX_CACHE) {
      const firstKey = msgCache.keys().next().value
      msgCache.delete(firstKey)
    }
  } catch (e) { console.log("Store message error:", e.message) }
}

// Get cached message by ID
function getCachedMessage(id) {
  return msgCache.get(id) || null
}

// Check if group has antidelete enabled
function isAntideleteEnabled(groupId) {
  try {
    if (!groupId.endsWith('@g.us')) return true // Always on in DM
    if (!fs.existsSync('./database/groups.json')) return true
    const groups = JSON.parse(fs.readFileSync('./database/groups.json'))
    // Default true if not set
    if (groups[groupId]?.antidelete === undefined) return true
    return groups[groupId].antidelete === true
  } catch { return true }
}

// Check if global antidelete enabled in settings
function isGlobalAntideleteEnabled() {
  try {
    if (!fs.existsSync('./database/settings.json')) return true
    const settings = JSON.parse(fs.readFileSync('./database/settings.json'))
    if (settings.antidelete === undefined) return true
    return settings.antidelete === true
  } catch { return true }
}

// Format deleted message for resend
function formatDeletedMessage(cached, deleterJid) {
  const deleter = '@' + (deleterJid || cached.sender).split('@')[0]
  const originalSender = '@' + cached.sender.split('@')[0]
  const time = new Date(cached.timestamp).toLocaleString('en-NG')
  const typeMap = {
    conversation: 'Text',
    extendedTextMessage: 'Text',
    imageMessage: 'Image',
    videoMessage: 'Video',
    audioMessage: 'Audio',
    documentMessage: 'Document',
    stickerMessage: 'Sticker',
    locationMessage: 'Location',
    contactMessage: 'Contact'
  }
  const type = typeMap[cached.type] || cached.type
  return {
    header: `🩸 *ANTI-DELETE* 🩸\n\n` +
      `👤 Deleted by: ${deleter}\n` +
      `✍️ Original sender: ${originalSender}\n` +
      `📝 Type: ${type}\n` +
      `⏰ Sent at: ${time}\n` +
      `📩 Recovered message below:`,
    mentions: [deleterJid || cached.sender, cached.sender].filter(Boolean)
  }
}

// Main handler - Call from index.js when protocolMessage delete is detected
// In index.js messages.upsert:
// const { handleDelete } = require('./lib/antidelete.js')
// if (m.message.protocolMessage?.type === 0) { await handleDelete(sock, m); continue }
async function handleDelete(sock, m) {
  try {
    const proto = m.message.protocolMessage
    if (!proto) return false
    if (proto.type !== 0) return false // 0 = REVOKE (delete)

    const deletedKey = proto.key
    if (!deletedKey?.id) return false

    const from = m.key.remoteJid
    const deleter = deletedKey.participant || m.key.participant || m.key.remoteJid

    // Check if antidelete enabled for this group
    if (!isGlobalAntideleteEnabled()) return false
    if (!isAntideleteEnabled(from)) return false

    // Do not recover if deleter is bot itself
    if (m.key.fromMe) return false

    const cached = getCachedMessage(deletedKey.id)
    if (!cached) {
      // Message not in cache - bot was offline or restarted
      await sock.sendMessage(from, {
        text: `🩸 *ANTI-DELETE*\n\n@${deleter.split('@')[0]} deleted a message, but bot could not recover it (bot was offline or message too old).\n\n🩸 BLOOD POISON`,
        mentions: [deleter]
      })
      return true
    }

    const { header, mentions } = formatDeletedMessage(cached, deleter)

    // Send header
    await sock.sendMessage(from, { text: header, mentions }, { quoted: m })

    // Resend original message
    const original = cached.message
    try {
      // If text
      if (original.conversation) {
        await sock.sendMessage(from, { text: `💬 Recovered Text:\n\n${original.conversation}` }, { quoted: m })
      } else if (original.extendedTextMessage?.text) {
        await sock.sendMessage(from, { text: `💬 Recovered Text:\n\n${original.extendedTextMessage.text}` }, { quoted: m })
      } else if (original.imageMessage) {
        // Download and resend image
        try {
          const stream = await sock.downloadMediaMessage({ message: original, key: deletedKey })
          const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
          await sock.sendMessage(from, { image: buffer, caption: `🖼️ Recovered Image from @${cached.sender.split('@')[0]}\n${original.imageMessage.caption || ''}` }, { quoted: m })
        } catch {
          await sock.sendMessage(from, { text: `🖼️ Recovered Image (could not download media)\nCaption: ${original.imageMessage.caption || 'No caption'}` }, { quoted: m })
        }
      } else if (original.videoMessage) {
        try {
          const stream = await sock.downloadMediaMessage({ message: original, key: deletedKey })
          const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
          await sock.sendMessage(from, { video: buffer, caption: `🎥 Recovered Video from @${cached.sender.split('@')[0]}\n${original.videoMessage.caption || ''}` }, { quoted: m })
        } catch {
          await sock.sendMessage(from, { text: `🎥 Recovered Video (could not download media)` }, { quoted: m })
        }
      } else if (original.audioMessage) {
        try {
          const stream = await sock.downloadMediaMessage({ message: original, key: deletedKey })
          const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
          await sock.sendMessage(from, { audio: buffer, mimetype: 'audio/ogg; codecs=opus', ptt: original.audioMessage.ptt || false }, { quoted: m })
        } catch {
          await sock.sendMessage(from, { text: `🎵 Recovered Audio (could not download media)` }, { quoted: m })
        }
      } else if (original.stickerMessage) {
        try {
          const stream = await sock.downloadMediaMessage({ message: original, key: deletedKey })
          const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
          await sock.sendMessage(from, { sticker: buffer }, { quoted: m })
        } catch {
          await sock.sendMessage(from, { text: `🏷️ Recovered Sticker (could not download media)` }, { quoted: m })
        }
      } else if (original.documentMessage) {
        try {
          const stream = await sock.downloadMediaMessage({ message: original, key: deletedKey })
          const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
          await sock.sendMessage(from, { document: buffer, fileName: original.documentMessage.fileName || 'file', mimetype: original.documentMessage.mimetype || 'application/octet-stream', caption: `📄 Recovered Document` }, { quoted: m })
        } catch {
          await sock.sendMessage(from, { text: `📄 Recovered Document: ${original.documentMessage.fileName || 'file'}` }, { quoted: m })
        }
      } else {
        // Fallback - forward original
        await sock.sendMessage(from, { forward: original }, { quoted: m })
      }
    } catch (e) {
      console.log("Antidelete resend error:", e.message)
      await sock.sendMessage(from, { text: `❌ Could not recover deleted message: ${e.message}` }, { quoted: m })
    }

    // Remove from cache after recovering to save memory
    msgCache.delete(deletedKey.id)
    return true

  } catch (e) {
    console.log("Antidelete error:", e.message)
    return false
  }
}

// Handle view-once message (if user sends view-once, bot can save it)
async function handleViewOnce(sock, m) {
  try {
    const viewOnce = m.message?.viewOnceMessage || m.message?.viewOnceMessageV2
    if (!viewOnce) return false
    const from = m.key.remoteJid
    const sender = m.key.participant || m.key.remoteJid
    // Store it like normal message for antidelete
    storeMessage({ ...m, message: viewOnce.message })
    return true
  } catch { return false }
}

// Clear old cache - call every hour
function cleanupCache() {
  const now = Date.now()
  const oneHour = 3600000
  for (const [id, data] of msgCache.entries()) {
    if (now - data.timestamp > oneHour) {
      msgCache.delete(id)
    }
  }
  console.log(`🧹 Antidelete cache cleaned. Remaining: ${msgCache.size}`)
}

// Get cache stats
function getCacheStats() {
  return {
    total: msgCache.size,
    max: MAX_CACHE,
    oldest: msgCache.size > 0 ? new Date([...msgCache.values()][0].timestamp).toLocaleString() : 'Empty'
  }
}

module.exports = {
  handleDelete,
  storeMessage,
  getCachedMessage,
  isAntideleteEnabled,
  isGlobalAntideleteEnabled,
  handleViewOnce,
  cleanupCache,
  getCacheStats,
  msgCache
}
                                         }
