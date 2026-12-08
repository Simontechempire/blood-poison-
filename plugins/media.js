const fs = require('fs')
const config = require('../config')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const getQuotedMedia = (m) => {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  if (!quoted) return null
  if (quoted.imageMessage) return { type: 'image', msg: quoted.imageMessage, key: m.message.extendedTextMessage.contextInfo }
  if (quoted.videoMessage) return { type: 'video', msg: quoted.videoMessage }
  if (quoted.stickerMessage) return { type: 'sticker', msg: quoted.stickerMessage }
  return null
}

const downloadBuffer = async (sock, m, mediaType) => {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  const direct = m.message?.imageMessage || m.message?.videoMessage || m.message?.stickerMessage
  let content = null
  if (quoted) {
    if (quoted.imageMessage) content = { message: { imageMessage: quoted.imageMessage }, key: m.key }
    if (quoted.videoMessage) content = { message: { videoMessage: quoted.videoMessage }, key: m.key }
    if (quoted.stickerMessage) content = { message: { stickerMessage: quoted.stickerMessage }, key: m.key }
  } else if (direct) {
    content = { message: m.message, key: m.key }
  }
  if (!content) return null
  const stream = await sock.downloadMediaMessage(content)
  return Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
}

module.exports = [

  {
    name: "sticker",
    alias: ["s"],
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const hasImage = quoted?.imageMessage || m.message?.imageMessage
      const hasVideo = quoted?.videoMessage || m.message?.videoMessage
      if (!hasImage && !hasVideo) return reply(`❌ Reply to an image or video with .sticker\nExample: Reply to image + type .sticker`)
      try {
        const buffer = await downloadBuffer(sock, m)
        if (!buffer) return reply(`❌ Could not download media. Try again.`)
        await sock.sendMessage(from, { sticker: buffer, pack: args.join(' ') || config.stickerPack, author: config.ownerName }, { quoted: m })
      } catch (e) { await reply(`❌ Sticker failed: ${e.message}`) }
    }
  },

  {
    name: "toimg",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.stickerMessage) return reply(`❌ Reply to a sticker with .toimg`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { image: buffer, caption: `🖼️ Converted sticker to image.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "tovideo",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.stickerMessage && !quoted?.imageMessage) return reply(`❌ Reply to a sticker or image with .tovideo`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { video: buffer, caption: `🎥 Converted to video.\n🩸 BLOOD POISON`, gifPlayback: false }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "toaudio",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.videoMessage && !m.message?.videoMessage) return reply(`❌ Reply to a video with .toaudio to extract audio`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { audio: buffer, mimetype: 'audio/mp4', ptt: false }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "tomp3",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.videoMessage && !quoted?.audioMessage) return reply(`❌ Reply to a video or audio with .tomp3`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { audio: buffer, mimetype: 'audio/mpeg', fileName: `blood-poison-${Date.now()}.mp3` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "tomp4",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.videoMessage && !quoted?.imageMessage) return reply(`❌ Reply to a video or image with .tomp4`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { video: buffer, caption: `🎥 Converted to MP4.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "gif",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.videoMessage && !m.message?.videoMessage) return reply(`❌ Reply to a video with .gif`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { video: buffer, gifPlayback: true, caption: `🎞️ GIF created.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "take",
    alias: ["steal"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.stickerMessage) return reply(`❌ Reply to a sticker with .take <pack name>\nExample: .take BLOOD POISON`)
      try {
        const buffer = await downloadBuffer(sock, m)
        const parts = (text || "BLOOD POISON").split('|')
        const pack = (parts[0] || "BLOOD POISON").trim()
        const author = (parts[1] || config.ownerName).trim()
        await sock.sendMessage(from, { sticker: buffer, pack, author }, { quoted: m })
        await reply(`✅ Sticker taken.\nPack: ${pack}\nAuthor: ${author}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "emojimix",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .emojimix 😂+😭\nExample: .emojimix 😂+❤️`)
      const parts = text.split('+').map(s => s.trim()).filter(Boolean)
      if (parts.length < 2) return reply(`❌ Send 2 emojis with + between them.\nExample: .emojimix 😂+😭`)
      try {
        const url = `https://tenor.googleapis.com/v2/featured?key=AIzaSyAyimkuYQYF_FFOgqwMqS7Z1M4tJzF2a3I&contentfilter=high&media_filter=png_transparent&component=proactive&collection=emoji_kitchen_v6&q=${encodeURIComponent(parts[0])}_${encodeURIComponent(parts[1])}`
        const axios = require('axios')
        const res = await axios.get(url)
        const img = res.data?.results?.[0]?.media_formats?.png_transparent?.url
        if (!img) return reply(`❌ This emoji combination is not available. Try another combination.`)
        await sock.sendMessage(from, { sticker: { url: img }, pack: "EmojiMix", author: "BLOOD POISON" }, { quoted: m })
      } catch (e) { await reply(`❌ EmojiMix failed: ${e.message}`) }
    }
  },

  {
    name: "circle",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage) return reply(`❌ Reply to an image with .circle`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { sticker: buffer, pack: "Circle", author: "BLOOD POISON", circle: true }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "crop",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage) return reply(`❌ Reply to an image with .crop`)
      try {
        const Jimp = require('jimp')
        const buffer = await downloadBuffer(sock, m)
        const image = await Jimp.read(buffer)
        const w = image.bitmap.width
        const h = image.bitmap.height
        const size = Math.min(w, h)
        image.crop((w - size) / 2, (h - size) / 2, size, size)
        const out = await image.getBufferAsync(Jimp.MIME_JPEG)
        await sock.sendMessage(from, { image: out, caption: `✂️ Image cropped to square ${size}x${size}.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Crop failed: ${e.message}`) }
    }
  },

  {
    name: "resize",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage) return reply(`❌ Reply to an image with .resize <width>\nExample: .resize 512`)
      const width = parseInt(text) || 512
      if (width < 10 || width > 2000) return reply(`❌ Width must be between 10 and 2000.`)
      try {
        const Jimp = require('jimp')
        const buffer = await downloadBuffer(sock, m)
        const image = await Jimp.read(buffer)
        image.resize(width, Jimp.AUTO)
        const out = await image.getBufferAsync(Jimp.MIME_JPEG)
        await sock.sendMessage(from, { image: out, caption: `📐 Resized to width ${width}px.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Resize failed: ${e.message}`) }
    }
  },

  {
    name: "blur",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage) return reply(`❌ Reply to an image with .blur`)
      const level = parseInt(text) || 5
      try {
        const Jimp = require('jimp')
        const buffer = await downloadBuffer(sock, m)
        const image = await Jimp.read(buffer)
        image.blur(level)
        const out = await image.getBufferAsync(Jimp.MIME_JPEG)
        await sock.sendMessage(from, { image: out, caption: `🫧 Image blurred level ${level}.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Blur failed: ${e.message}`) }
    }
  },

  {
    name: "enhance",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage) return reply(`❌ Reply to an image with .enhance`)
      try {
        const Jimp = require('jimp')
        const buffer = await downloadBuffer(sock, m)
        const image = await Jimp.read(buffer)
        image.contrast(0.2).brightness(0.1).quality(95)
        const out = await image.getBufferAsync(Jimp.MIME_JPEG)
        await sock.sendMessage(from, { image: out, caption: `✨ Image enhanced.\nContrast +20%, Brightness +10%.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Enhance failed: ${e.message}`) }
    }
  },

  {
    name: "removebg",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage) return reply(`❌ Reply to an image with .removebg`)
      try {
        const buffer = await downloadBuffer(sock, m)
        const axios = require('axios')
        const FormData = require('form-data')
        const form = new FormData()
        form.append('image_file', buffer, { filename: 'image.jpg' })
        form.append('size', 'auto')
        // Uses remove.bg free API - requires key in .env, fallback to message
        if (!process.env.REMOVE_BG_KEY) {
          return reply(`❌ RemoveBG requires API key.\nAdd REMOVE_BG_KEY to .env\nGet key from https://www.remove.bg/api`)
        }
        const res = await axios.post('https://api.remove.bg/v1.0/removebg', form, { headers: { ...form.getHeaders(), 'X-Api-Key': process.env.REMOVE_BG_KEY }, responseType: 'arraybuffer' })
        await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `🖼️ Background removed.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ RemoveBG failed: ${e.message}`) }
    }
  },

  {
    name: "remini",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage) return reply(`❌ Reply to an image with .remini`)
      try {
        const Jimp = require('jimp')
        const buffer = await downloadBuffer(sock, m)
        const image = await Jimp.read(buffer)
        image.contrast(0.35).brightness(0.08).normalize().quality(100).sharpen()
        const out = await image.getBufferAsync(Jimp.MIME_JPEG)
        await sock.sendMessage(from, { image: out, caption: `✨ Image sharpened and enhanced (Remini style).\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "photo",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.stickerMessage) return reply(`❌ Reply to a sticker with .photo to get it as photo`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { image: buffer, caption: `📸 Sticker converted to photo.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "caption",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !quoted?.videoMessage && !m.message?.imageMessage) return reply(`❌ Reply to an image or video with .caption <text>\nExample: .caption My photo`)
      if (!text) return reply(`❌ Provide caption text.\nExample: .caption BLOOD POISON`)
      try {
        const buffer = await downloadBuffer(sock, m)
        const isVideo = quoted?.videoMessage || m.message?.videoMessage
        if (isVideo) await sock.sendMessage(from, { video: buffer, caption: text }, { quoted: m })
        else await sock.sendMessage(from, { image: buffer, caption: text }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

]
