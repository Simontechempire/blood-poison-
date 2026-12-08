const fs = require('fs')
const axios = require('axios')
const zlib = require('zlib')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

// ── PURE JS ZIP - NO adm-zip NEEDED - USES NODE zlib ONLY ──
function crc32(buf) {
  let table = crc32.table
  if (!table) {
    table = []
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
      table[n] = c >>> 0
    }
    crc32.table = table
  }
  let crc = 0 ^ (-1)
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF]
  return (crc ^ (-1)) >>> 0
}
function makeZipSingleFile(fileName, fileBuffer) {
  const nameBuf = Buffer.from(fileName, 'utf8')
  const crc = crc32(fileBuffer)
  const compressed = zlib.deflateRawSync(fileBuffer)
  const localHeader = Buffer.alloc(30)
  localHeader.writeUInt32LE(0x04034b50, 0)
  localHeader.writeUInt16LE(20, 4)
  localHeader.writeUInt16LE(0x0800, 6)
  localHeader.writeUInt16LE(8, 8)
  localHeader.writeUInt16LE(0, 10)
  localHeader.writeUInt16LE(0, 12)
  localHeader.writeUInt32LE(crc, 14)
  localHeader.writeUInt32LE(compressed.length, 18)
  localHeader.writeUInt32LE(fileBuffer.length, 22)
  localHeader.writeUInt16LE(nameBuf.length, 26)
  localHeader.writeUInt16LE(0, 28)
  const local = Buffer.concat([localHeader, nameBuf, compressed])
  const central = Buffer.alloc(46)
  central.writeUInt32LE(0x02014b50, 0)
  central.writeUInt16LE(20, 4)
  central.writeUInt16LE(20, 6)
  central.writeUInt16LE(0x0800, 8)
  central.writeUInt16LE(8, 10)
  central.writeUInt16LE(0, 12)
  central.writeUInt16LE(0, 14)
  central.writeUInt32LE(crc, 16)
  central.writeUInt32LE(compressed.length, 20)
  central.writeUInt32LE(fileBuffer.length, 24)
  central.writeUInt16LE(nameBuf.length, 28)
  central.writeUInt16LE(0, 30)
  central.writeUInt16LE(0, 32)
  central.writeUInt16LE(0, 34)
  central.writeUInt16LE(0, 36)
  central.writeUInt32LE(0, 38)
  central.writeUInt32LE(0, 42)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(0, 4)
  end.writeUInt16LE(0, 6)
  end.writeUInt16LE(1, 8)
  end.writeUInt16LE(1, 10)
  end.writeUInt32LE(central.length + nameBuf.length, 12)
  end.writeUInt32LE(local.length, 16)
  end.writeUInt16LE(0, 20)
  return Buffer.concat([local, central, nameBuf, end])
}
function unzipSingleFile(zipBuffer) {
  // Find End of Central Directory
  let eocd = -1
  for (let i = zipBuffer.length - 22; i >= 0; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd === -1) throw new Error('Not a valid ZIP')
  const centralOffset = zipBuffer.readUInt32LE(eocd + 16)
  const nameLen = zipBuffer.readUInt16LE(centralOffset + 28)
  const extraLen = zipBuffer.readUInt16LE(centralOffset + 30)
  const commentLen = zipBuffer.readUInt16LE(centralOffset + 32)
  const entryName = zipBuffer.toString('utf8', centralOffset + 46, centralOffset + 46 + nameLen)
  const localOffset = zipBuffer.readUInt32LE(centralOffset + 42)
  const compSize = zipBuffer.readUInt32LE(centralOffset + 20)
  const method = zipBuffer.readUInt16LE(centralOffset + 10)
  const localNameLen = zipBuffer.readUInt16LE(localOffset + 26)
  const localExtraLen = zipBuffer.readUInt16LE(localOffset + 28)
  const dataStart = localOffset + 30 + localNameLen + localExtraLen
  const compData = zipBuffer.slice(dataStart, dataStart + compSize)
  let fileData
  if (method === 0) fileData = compData
  else if (method === 8) fileData = zlib.inflateRawSync(compData)
  else throw new Error('Unsupported ZIP compression method: ' + method)
  return { name: entryName, data: fileData, commentLen, extraLen }
}
function listZipEntries(zipBuffer) {
  const entries = []
  let eocd = -1
  for (let i = zipBuffer.length - 22; i >= 0; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd === -1) return entries
  const count = zipBuffer.readUInt16LE(eocd + 10)
  let offset = zipBuffer.readUInt32LE(eocd + 16)
  for (let n = 0; n < count; n++) {
    if (zipBuffer.readUInt32LE(offset) !== 0x02014b50) break
    const nameLen = zipBuffer.readUInt16LE(offset + 28)
    const extraLen = zipBuffer.readUInt16LE(offset + 30)
    const commentLen = zipBuffer.readUInt16LE(offset + 32)
    const size = zipBuffer.readUInt32LE(offset + 24)
    const name = zipBuffer.toString('utf8', offset + 46, offset + 46 + nameLen)
    entries.push({ entryName: name, size })
    offset += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

const downloadBuffer = async (sock, m) => {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  let content = null
  if (quoted) {
    if (quoted.imageMessage) content = { message: { imageMessage: quoted.imageMessage }, key: m.key }
    if (quoted.videoMessage) content = { message: { videoMessage: quoted.videoMessage }, key: m.key }
    if (quoted.documentMessage) content = { message: { documentMessage: quoted.documentMessage }, key: m.key }
    if (quoted.audioMessage) content = { message: { audioMessage: quoted.audioMessage }, key: m.key }
    if (quoted.stickerMessage) content = { message: { stickerMessage: quoted.stickerMessage }, key: m.key }
  } else if (m.message?.imageMessage || m.message?.videoMessage || m.message?.documentMessage || m.message?.audioMessage || m.message?.stickerMessage) {
    content = { message: m.message, key: m.key }
  }
  if (!content) return null
  const stream = await sock.downloadMediaMessage(content)
  return Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
}

module.exports = [

  {
    name: "toapk",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.documentMessage && !m.message?.documentMessage) return reply(`❌ Reply to a document/file with .toapk\nThis command renames the file to .apk`)
      try {
        const buffer = await downloadBuffer(sock, m)
        const name = quoted?.documentMessage?.fileName || 'file'
        const base = name.replace(/\.[^/.]+$/, '')
        await sock.sendMessage(from, { document: buffer, fileName: `${base}.apk`, mimetype: 'application/vnd.android.package-archive', caption: `📱 Converted to APK: ${base}.apk\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "topdf",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const hasImage = quoted?.imageMessage || m.message?.imageMessage
      const hasText = m.message?.extendedTextMessage?.text
      if (!hasImage && !hasText) return reply(`❌ Reply to an image with .topdf or use .topdf <text> to create PDF from text`)
      try {
        let PDFDocument
        try { PDFDocument = require('pdfkit') } catch { return reply(`❌ PDF not available on this server.\nAsk owner to add pdfkit to package.json\n🩸 BLOOD POISON`) }
        const doc = new PDFDocument()
        const chunks = []
        doc.on('data', c => chunks.push(c))
        const done = new Promise(res => doc.on('end', res))
        if (hasImage) {
          const buffer = await downloadBuffer(sock, m)
          doc.image(buffer, { fit: [500, 700], align: 'center', valign: 'center' })
          doc.moveDown()
          doc.fontSize(10).text('Generated by BLOOD POISON - Faceless Tech', { align: 'center' })
        } else {
          const text = hasText.split(' ').slice(1).join(' ') || 'BLOOD POISON'
          doc.fontSize(20).text('BLOOD POISON', { align: 'center' })
          doc.moveDown()
          doc.fontSize(12).text(text)
          doc.moveDown()
          doc.fontSize(10).text('Generated by BLOOD POISON - Faceless Tech')
        }
        doc.end()
        await done
        const pdfBuffer = Buffer.concat(chunks)
        await sock.sendMessage(from, { document: pdfBuffer, fileName: `blood-poison-${Date.now()}.pdf`, mimetype: 'application/pdf', caption: `📄 PDF created.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ PDF failed: ${e.message}`) }
    }
  },

  {
    name: "totxt",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const docMsg = quoted?.documentMessage
      if (docMsg) {
        try {
          const buffer = await downloadBuffer(sock, m)
          const content = buffer.toString('utf8').slice(0, 4000)
          await sock.sendMessage(from, { document: Buffer.from(content), fileName: `converted-${Date.now()}.txt`, mimetype: 'text/plain', caption: `📝 Converted to TXT.\n🩸 BLOOD POISON` }, { quoted: m })
          return
        } catch (e) { return reply(`❌ Failed: ${e.message}`) }
      }
      if (!text) return reply(`❌ Usage: .totxt <text> or reply to a document\nExample: .totxt Hello world`)
      await sock.sendMessage(from, { document: Buffer.from(text), fileName: `blood-poison-${Date.now()}.txt`, mimetype: 'text/plain', caption: `📝 TXT created.\n🩸 BLOOD POISON` }, { quoted: m })
    }
  },

  {
    name: "todoc",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .todoc <text>\nExample: .todoc My document content`)
      try {
        let docx
        try { docx = require('docx') } catch { return reply(`❌ DOC not available on this server.\nAsk owner to add docx to package.json`) }
        const { Document, Packer, Paragraph, TextRun } = docx
        const doc = new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun({ text: 'BLOOD POISON', bold: true, size: 32 })] }), new Paragraph({ children: [new TextRun(text)] }), new Paragraph({ children: [new TextRun({ text: 'Generated by BLOOD POISON - Faceless Tech', italics: true, size: 20 })] })] }] })
        const buffer = await Packer.toBuffer(doc)
        await sock.sendMessage(from, { document: buffer, fileName: `blood-poison-${Date.now()}.docx`, mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', caption: `📄 DOC created.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ DOC failed: ${e.message}`) }
    }
  },

  {
    name: "tozip",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.documentMessage && !quoted?.imageMessage && !quoted?.videoMessage) return reply(`❌ Reply to a file/image/video with .tozip`)
      try {
        const buffer = await downloadBuffer(sock, m)
        if (!buffer) return reply(`❌ Could not download file.`)
        const fileName = quoted?.documentMessage?.fileName || quoted?.imageMessage?.caption || `file-${Date.now()}`
        const zipBuffer = makeZipSingleFile(fileName, buffer)
        await sock.sendMessage(from, { document: zipBuffer, fileName: `blood-poison-${Date.now()}.zip`, mimetype: 'application/zip', caption: `🗜️ Zipped: ${fileName}\nOriginal size: ${(buffer.length / 1024).toFixed(2)} KB\nZipped size: ${(zipBuffer.length / 1024).toFixed(2)} KB\n🩸 BLOOD POISON - No adm-zip needed` }, { quoted: m })
      } catch (e) { await reply(`❌ Zip failed: ${e.message}`) }
    }
  },

  {
    name: "tounzip",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.documentMessage) return reply(`❌ Reply to a .zip file with .tounzip`)
      try {
        const buffer = await downloadBuffer(sock, m)
        if (!buffer) return reply(`❌ Could not download zip.`)
        const entries = listZipEntries(buffer)
        if (entries.length === 0) return reply(`❌ Zip is empty or invalid.`)
        let msg = `📂 *UNZIPPED - ${entries.length} files*\n\n`
        entries.forEach((e, i) => { msg += `${i + 1}. ${e.entryName} - ${(e.size / 1024).toFixed(2)} KB\n` })
        msg += `\nSending first file...\n🩸 BLOOD POISON`
        await reply(msg)
        const first = unzipSingleFile(buffer)
        await sock.sendMessage(from, { document: first.data, fileName: first.name, caption: `📂 Unzipped: ${first.name}` }, { quoted: m })
      } catch (e) { await reply(`❌ Unzip failed: ${e.message}`) }
    }
  },

  {
    name: "tojson",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .tojson <text>\nExample: .tojson name=John age=20`)
      const obj = {}
      text.split(/\s+/).forEach(pair => {
        const [k, v] = pair.split('=')
        if (k && v !== undefined) obj[k] = isNaN(v) ? v : Number(v)
        else if (k) obj[k] = true
      })
      if (Object.keys(obj).length === 0) obj.text = text
      obj.generatedBy = 'BLOOD POISON'
      obj.time = new Date().toISOString()
      await reply(`📦 *JSON*\n\n${JSON.stringify(obj, null, 2)}`)
    }
  },

  {
    name: "tobase64",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .tobase64 <text>\nExample: .tobase64 BLOOD POISON`)
      const encoded = Buffer.from(text, 'utf8').toString('base64')
      await reply(`🔐 *BASE64 ENCODED*\n\nOriginal: ${text}\nEncoded: ${encoded}`)
    }
  },

  {
    name: "frombase64",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .frombase64 <base64>\nExample: .frombase64 QkxPT0Q=`)
      try {
        const decoded = Buffer.from(text.trim(), 'base64').toString('utf8')
        if (!decoded) throw new Error('Empty')
        await reply(`🔓 *BASE64 DECODED*\n\nEncoded: ${text}\nDecoded: ${decoded}`)
      } catch { await reply(`❌ Invalid Base64 string.`) }
    }
  },

  {
    name: "tohex",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .tohex <text>\nExample: .tohex BLOOD`)
      const hex = Buffer.from(text, 'utf8').toString('hex')
      await reply(`🔢 *HEX ENCODED*\n\nOriginal: ${text}\nHex: ${hex}`)
    }
  },

  {
    name: "fromhex",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .fromhex <hex>\nExample: .fromhex 424c4f4f44`)
      try {
        const decoded = Buffer.from(text.trim(), 'hex').toString('utf8')
        if (!decoded) throw new Error('Empty')
        await reply(`🔓 *HEX DECODED*\n\nHex: ${text}\nDecoded: ${decoded}`)
      } catch { await reply(`❌ Invalid Hex string.`) }
    }
  },

  {
    name: "toqr",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .toqr <text or link>\nExample: .toqr https://google.com`)
      try {
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(text)}`
        const res = await axios.get(qrUrl, { responseType: 'arraybuffer' })
        await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `📷 *QR CODE*\n\nText: ${text}\n\nScan this QR code.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ QR failed: ${e.message}`) }
    }
  },

  {
    name: "towebp",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage) return reply(`❌ Reply to an image with .towebp`)
      try {
        const buffer = await downloadBuffer(sock, m)
        let Jimp
        try { Jimp = require('jimp') } catch { 
          await sock.sendMessage(from, { sticker: buffer, pack: "BLOOD POISON", author: "Faceless Tech" }, { quoted: m })
          return
        }
        const image = await Jimp.read(buffer)
        const out = await image.getBufferAsync(Jimp.MIME_JPEG)
        await sock.sendMessage(from, { sticker: out, pack: "WEBP", author: "BLOOD POISON" }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "topng",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage && !quoted?.stickerMessage) return reply(`❌ Reply to an image or sticker with .topng`)
      try {
        const buffer = await downloadBuffer(sock, m)
        let Jimp
        try { Jimp = require('jimp') } catch {
          await sock.sendMessage(from, { image: buffer, caption: `🖼️ Sent as PNG (original).\n🩸 BLOOD POISON` }, { quoted: m })
          return
        }
        const image = await Jimp.read(buffer)
        const out = await image.getBufferAsync(Jimp.MIME_PNG)
        await sock.sendMessage(from, { image: out, caption: `🖼️ Converted to PNG.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "tojpg",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !m.message?.imageMessage && !quoted?.stickerMessage) return reply(`❌ Reply to an image or sticker with .tojpg`)
      try {
        const buffer = await downloadBuffer(sock, m)
        let Jimp
        try { Jimp = require('jimp') } catch {
          await sock.sendMessage(from, { image: buffer, caption: `🖼️ Sent as JPG (original).\n🩸 BLOOD POISON` }, { quoted: m })
          return
        }
        const image = await Jimp.read(buffer)
        const out = await image.getBufferAsync(Jimp.MIME_JPEG)
        await sock.sendMessage(from, { image: out, caption: `🖼️ Converted to JPG.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "togif",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.videoMessage && !m.message?.videoMessage) return reply(`❌ Reply to a video with .togif`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { video: buffer, gifPlayback: true, caption: `🎞️ Converted to GIF.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "toaudio2",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.videoMessage) return reply(`❌ Reply to a video with .toaudio2`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { audio: buffer, mimetype: 'audio/mp4', ptt: true }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "tomp32",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.audioMessage && !quoted?.videoMessage) return reply(`❌ Reply to audio or video with .tomp32`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { document: buffer, fileName: `blood-${Date.now()}.mp3`, mimetype: 'audio/mpeg', caption: `🎵 MP3 file.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "tomp42",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.imageMessage && !quoted?.videoMessage) return reply(`❌ Reply to image or video with .tomp42`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { document: buffer, fileName: `blood-${Date.now()}.mp4`, mimetype: 'video/mp4', caption: `🎥 MP4 file.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "toimage",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.stickerMessage) return reply(`❌ Reply to a sticker with .toimage`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { image: buffer, caption: `🖼️ Sticker converted to image.\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "audiosticker",
    alias: ["tosticker", "stickerwithaudio", "audios", "voicesticker"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (quoted?.audioMessage) {
        try {
          const audioBuffer = await downloadBuffer(sock, m)
          const stickerUrl = "https://i.postimg.cc/7LKjtbhy/cabc87650d2345668ca4c5d5708f728c.jpg"
          const res = await axios.get(stickerUrl, { responseType: 'arraybuffer' })
          await sock.sendMessage(from, { sticker: Buffer.from(res.data), pack: text || "BLOOD POISON 🩸", author: "Faceless Tech" }, { quoted: m })
          await sock.sendMessage(from, { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m })
          await reply(`✅ Audio Sticker sent.\n\nSticker + Voice Note delivered together.\nWhatsApp stickers have no sound, so bot sends sticker + voice note as pair.\n🩸 BLOOD POISON`)
          return
        } catch (e) { return reply(`❌ Audio Sticker failed: ${e.message}`) }
      }
      if (quoted?.imageMessage) {
        try {
          const imgBuffer = await downloadBuffer(sock, m)
          await sock.sendMessage(from, { sticker: imgBuffer, pack: text || "BLOOD POISON 🩸", author: "Faceless Tech" }, { quoted: m })
          await reply(`✅ Sticker created from image.\n\nTo add audio: Reply to an AUDIO with .audiosticker\n🩸 BLOOD POISON`)
          return
        } catch (e) { return reply(`❌ Failed: ${e.message}`) }
      }
      if (m.message?.audioMessage) {
        try {
          const audioBuffer = await downloadBuffer(sock, m)
          const stickerUrl = "https://i.postimg.cc/7LKjtbhy/cabc87650d2345668ca4c5d5708f728c.jpg"
          const res = await axios.get(stickerUrl, { responseType: 'arraybuffer' })
          await sock.sendMessage(from, { sticker: Buffer.from(res.data), pack: text || "BLOOD POISON 🩸", author: "Faceless Tech" }, { quoted: m })
          await sock.sendMessage(from, { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m })
          await reply(`✅ Audio Sticker sent.\n🩸 BLOOD POISON`)
          return
        } catch (e) { return reply(`❌ Failed: ${e.message}`) }
      }
      return reply(`❌ How to use AUDIO TO STICKER:\n\n1. Reply to an AUDIO / VOICE NOTE with:\n.audiosticker\n\n2. Reply to an IMAGE with:\n.audiosticker\n\nBot will send Sticker + Voice Note together.\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "stickertoaudio",
    alias: ["stickeraudio", "tovoice"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.stickerMessage && !m.message?.stickerMessage) return reply(`❌ Reply to a sticker with .stickertoaudio\nBot will send it back as sticker + voice note placeholder audio`)
      try {
        const stickerBuffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { sticker: stickerBuffer, pack: "BLOOD POISON 🩸", author: "Faceless Tech" }, { quoted: m })
        await reply(`✅ Sticker re-sent.\n\nNote: Stickers have no audio track to extract.\nTo add your own audio, reply to an audio with .audiosticker\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "audiotoptt",
    alias: ["toptt", "tovoicenote"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      if (!quoted?.audioMessage && !m.message?.audioMessage && !quoted?.videoMessage) return reply(`❌ Reply to an audio or video with .audiotoptt`)
      try {
        const buffer = await downloadBuffer(sock, m)
        await sock.sendMessage(from, { audio: buffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m })
        await reply(`✅ Converted to Voice Note (PTT).\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

]
