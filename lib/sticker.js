const fs = require('fs')

// ── STICKER HELPERS ──
async function downloadMedia(sock, m) {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  let content = null
  if (quoted) {
    if (quoted.imageMessage) content = { message: { imageMessage: quoted.imageMessage }, key: m.key }
    if (quoted.videoMessage) content = { message: { videoMessage: quoted.videoMessage }, key: m.key }
    if (quoted.stickerMessage) content = { message: { stickerMessage: quoted.stickerMessage }, key: m.key }
  } else if (m.message?.imageMessage || m.message?.videoMessage || m.message?.stickerMessage) {
    content = { message: m.message, key: m.key }
  }
  if (!content) return null
  try {
    const stream = await sock.downloadMediaMessage(content)
    return Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
  } catch (e) {
    console.log("Download media error:", e.message)
    return null
  }
}

async function toSticker(sock, from, m, options = {}) {
  const { pack = "BLOOD POISON 🩸", author = "Faceless Tech", text } = options
  try {
    // If text is URL, use URL
    if (typeof text === 'string' && text.startsWith('http')) {
      await sock.sendMessage(from, { sticker: { url: text }, pack, author }, { quoted: m })
      return true
    }
    // If buffer passed
    if (Buffer.isBuffer(text)) {
      await sock.sendMessage(from, { sticker: text, pack, author }, { quoted: m })
      return true
    }
    // Download from quoted / direct message
    const buffer = await downloadMedia(sock, m)
    if (!buffer) {
      await sock.sendMessage(from, { text: `❌ Reply to an image or video with .sticker\nExample: Reply to image + type .sticker` }, { quoted: m })
      return false
    }
    await sock.sendMessage(from, { sticker: buffer, pack, author }, { quoted: m })
    return true
  } catch (e) {
    console.log("Sticker error:", e.message)
    await sock.sendMessage(from, { text: `❌ Sticker failed: ${e.message}` }, { quoted: m })
    return false
  }
}

async function toStickerFromUrl(sock, from, m, url, pack = "BLOOD POISON 🩸", author = "Faceless Tech") {
  try {
    if (!url || !url.startsWith('http')) {
      await sock.sendMessage(from, { text: `❌ Invalid image URL.` }, { quoted: m })
      return false
    }
    await sock.sendMessage(from, { sticker: { url }, pack, author }, { quoted: m })
    return true
  } catch (e) {
    await sock.sendMessage(from, { text: `❌ Sticker from URL failed: ${e.message}` }, { quoted: m })
    return false
  }
}

async function toStickerFromBuffer(sock, from, m, buffer, pack = "BLOOD POISON 🩸", author = "Faceless Tech") {
  try {
    if (!Buffer.isBuffer(buffer)) throw new Error('Buffer required')
    await sock.sendMessage(from, { sticker: buffer, pack, author }, { quoted: m })
    return true
  } catch (e) {
    await sock.sendMessage(from, { text: `❌ Sticker failed: ${e.message}` }, { quoted: m })
    return false
  }
}

async function stickerToImage(sock, from, m) {
  try {
    const buffer = await downloadMedia(sock, m)
    if (!buffer) {
      await sock.sendMessage(from, { text: `❌ Reply to a sticker with .toimg` }, { quoted: m })
      return false
    }
    await sock.sendMessage(from, { image: buffer, caption: `🖼️ Sticker converted to image.\n🩸 BLOOD POISON` }, { quoted: m })
    return true
  } catch (e) {
    await sock.sendMessage(from, { text: `❌ Failed: ${e.message}` }, { quoted: m })
    return false
  }
}

async function stickerToVideo(sock, from, m) {
  try {
    const buffer = await downloadMedia(sock, m)
    if (!buffer) {
      await sock.sendMessage(from, { text: `❌ Reply to a sticker with .tovideo` }, { quoted: m })
      return false
    }
    await sock.sendMessage(from, { video: buffer, caption: `🎥 Sticker converted to video.\n🩸 BLOOD POISON` }, { quoted: m })
    return true
  } catch (e) {
    await sock.sendMessage(from, { text: `❌ Failed: ${e.message}` }, { quoted: m })
    return false
  }
}

async function takeSticker(sock, from, m, pack = "BLOOD POISON 🩸", author = "Faceless Tech") {
  try {
    const buffer = await downloadMedia(sock, m)
    if (!buffer) {
      await sock.sendMessage(from, { text: `❌ Reply to a sticker with .take <pack name>` }, { quoted: m })
      return false
    }
    await sock.sendMessage(from, { sticker: buffer, pack, author }, { quoted: m })
    await sock.sendMessage(from, { text: `✅ Sticker taken.\nPack: ${pack}\nAuthor: ${author}\n🩸 BLOOD POISON` }, { quoted: m })
    return true
  } catch (e) {
    await sock.sendMessage(from, { text: `❌ Take failed: ${e.message}` }, { quoted: m })
    return false
  }
}

async function circleSticker(sock, from, m, pack = "BLOOD POISON 🩸", author = "Faceless Tech") {
  try {
    const buffer = await downloadMedia(sock, m)
    if (!buffer) {
      await sock.sendMessage(from, { text: `❌ Reply to an image with .circle` }, { quoted: m })
      return false
    }
    // WhatsApp does not support circle crop via Baileys directly, send as normal sticker
    // Circle effect is handled by client cropping - we send buffer
    await sock.sendMessage(from, { sticker: buffer, pack, author, circle: true }, { quoted: m })
    return true
  } catch (e) {
    await sock.sendMessage(from, { text: `❌ Circle failed: ${e.message}` }, { quoted: m })
    return false
  }
}

async function cropSticker(sock, from, m, pack = "BLOOD POISON 🩸", author = "Faceless Tech") {
  try {
    const Jimp = require('jimp')
    const buffer = await downloadMedia(sock, m)
    if (!buffer) {
      await sock.sendMessage(from, { text: `❌ Reply to an image with .crop` }, { quoted: m })
      return false
    }
    const image = await Jimp.read(buffer)
    const w = image.bitmap.width
    const h = image.bitmap.height
    const size = Math.min(w, h)
    image.crop((w - size) / 2, (h - size) / 2, size, size)
    const out = await image.getBufferAsync(Jimp.MIME_JPEG)
    await sock.sendMessage(from, { sticker: out, pack, author }, { quoted: m })
    return true
  } catch (e) {
    await sock.sendMessage(from, { text: `❌ Crop failed: ${e.message}` }, { quoted: m })
    return false
  }
}

module.exports = {
  downloadMedia,
  toSticker,
  toStickerFromUrl,
  toStickerFromBuffer,
  stickerToImage,
  stickerToVideo,
  takeSticker,
  circleSticker,
  cropSticker
  }
