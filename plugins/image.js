const axios = require('axios')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const downloadBuffer = async (sock, m) => {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  let content = null
  if (quoted) {
    if (quoted.imageMessage) content = { message: { imageMessage: quoted.imageMessage }, key: m.key }
    if (quoted.stickerMessage) content = { message: { stickerMessage: quoted.stickerMessage }, key: m.key }
    if (quoted.videoMessage) content = { message: { videoMessage: quoted.videoMessage }, key: m.key }
  } else if (m.message?.imageMessage) {
    content = { message: m.message, key: m.key }
  }
  if (!content) return null
  const stream = await sock.downloadMediaMessage(content)
  return Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
}

const needImage = async (sock, from, m, reply, cmd) => {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  if (!quoted?.imageMessage && !quoted?.stickerMessage && !m.message?.imageMessage) {
    await reply(`❌ Reply to an image with .${cmd}\nExample: Reply to image + type .${cmd}`)
    return false
  }
  return true
}

// ── SAFE JIMP - No crash if jimp not installed ──
function loadJimp() {
  try { return require('jimp') } catch { return null }
}

const applyEffect = async (sock, from, m, reply, effectFn, caption) => {
  try {
    const Jimp = loadJimp()
    if (!Jimp) {
      // Fallback: send original image, don't crash
      const buffer = await downloadBuffer(sock, m)
      if (buffer) await sock.sendMessage(from, { image: buffer, caption: `${caption}\n\n⚠️ Image effects need jimp. Ask owner to add jimp to package.json\n🩸 BLOOD POISON` }, { quoted: m })
      else await reply(`❌ Could not download image.\n⚠️ Image effects need jimp package.`)
      return
    }
    const buffer = await downloadBuffer(sock, m)
    if (!buffer) return reply(`❌ Could not download image.`)
    const image = await Jimp.read(buffer)
    await effectFn(image, Jimp)
    const out = await image.getBufferAsync(Jimp.MIME_JPEG)
    await sock.sendMessage(from, { image: out, caption: `${caption}\n🩸 BLOOD POISON` }, { quoted: m })
  } catch (e) { await reply(`❌ Failed: ${e.message}`) }
}

module.exports = [

  {
    name: "wanted",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'wanted'))) return
      await applyEffect(sock, from, m, reply, async (img, Jimp) => {
        img.greyscale().contrast(0.3).brightness(-0.1)
        // FIXED: No _rgba hack - create new canvas and composite, then copy bitmap properly
        const w = img.bitmap.width, h = img.bitmap.height
        const border = new Jimp(w + 20, h + 80, '#8B0000')
        border.composite(img, 10, 70)
        // Copy border data back into img correctly
        img.bitmap.width = border.bitmap.width
        img.bitmap.height = border.bitmap.height
        img.bitmap.data = border.bitmap.data
      }, `🚨 *WANTED*\nReward: 1,000,000\nDead or Alive`)
    }
  },

  {
    name: "jail",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'jail'))) return
      await applyEffect(sock, from, m, reply, async (img, Jimp) => {
        img.greyscale().contrast(0.2)
        const w = img.bitmap.width, h = img.bitmap.height
        for (let i = 0; i < 5; i++) {
          const x = Math.floor((w / 5) * i + w / 10)
          for (let y = 0; y < h; y++) {
            for (let bw = 0; bw < 12; bw++) {
              if (x + bw < w) img.setPixelColor(Jimp.rgbaToInt(0, 0, 0, 255), x + bw, y)
            }
          }
        }
      }, `🔒 *JAIL*\nLocked up by BLOOD POISON`)
    }
  },

  {
    name: "passed",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'passed'))) return
      await applyEffect(sock, from, m, reply, async (img) => {
        img.greyscale().brightness(-0.2).contrast(0.2)
      }, `💀 *PASSED*\nRest In Peace`)
    }
  },

  {
    name: "trigger",
    alias: ["triggered"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'trigger'))) return
      await applyEffect(sock, from, m, reply, async (img) => {
        img.contrast(0.4).brightness(0.1)
        img.color([{ apply: 'red', params: [30] }])
      }, `😡 *TRIGGERED*`)
    }
  },

  {
    name: "comrade",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'comrade'))) return
      await applyEffect(sock, from, m, reply, async (img) => {
        img.color([{ apply: 'red', params: [40] }]).contrast(0.2)
      }, `🇷🇺 *COMRADE*\nFor Mother Russia`)
    }
  },

  {
    name: "beautiful",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'beautiful'))) return
      await applyEffect(sock, from, m, reply, async (img) => {
        img.brightness(0.15).contrast(0.1).color([{ apply: 'saturate', params: [20] }])
      }, `😍 *BEAUTIFUL*\nYou look amazing`)
    }
  },

  {
    name: "wasted",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'wasted'))) return
      await applyEffect(sock, from, m, reply, async (img) => {
        img.greyscale().brightness(-0.15).contrast(0.3)
      }, `💀 *WASTED*\nGame Over`)
    }
  },

  {
    name: "delete",
    alias: ["deleteimage"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'delete'))) return
      await applyEffect(sock, from, m, reply, async (img) => {
        img.pixelate(20).contrast(0.1)
      }, `🗑️ *DELETE*\nThis image has been deleted`)
    }
  },

  {
    name: "facepalm",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'facepalm'))) return
      await applyEffect(sock, from, m, reply, async (img) => {
        img.brightness(0.05).contrast(0.1)
      }, `🤦 *FACEPALM*`)
    }
  },

  {
    name: "rip",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'rip'))) return
      await applyEffect(sock, from, m, reply, async (img) => {
        img.greyscale().brightness(-0.25)
      }, `🪦 *RIP*\nRest In Peace`)
    }
  },

  {
    name: "memeimage",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'memeimage'))) return
      if (!text) return reply(`❌ Usage: .memeimage <top text> | <bottom text>\nExample: .memeimage When you see BLOOD | You run`)
      const [top, bottom] = text.split('|').map(s => (s || '').trim())
      await applyEffect(sock, from, m, reply, async (img, Jimp) => {
        const font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE)
        if (top) img.print(font, 10, 10, { text: top.toUpperCase(), alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER }, img.bitmap.width - 20)
        if (bottom) img.print(font, 10, img.bitmap.height - 50, { text: bottom.toUpperCase(), alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER }, img.bitmap.width - 20)
      }, `😂 *MEME*\nTop: ${top || ''}\nBottom: ${bottom || ''}`)
    }
  },

  {
    name: "blurimage",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'blurimage'))) return
      const level = parseInt(text) || 8
      await applyEffect(sock, from, m, reply, async (img) => { img.blur(level) }, `🫧 *BLURRED*\nLevel: ${level}`)
    }
  },

  {
    name: "pixelate",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'pixelate'))) return
      const level = parseInt(text) || 15
      await applyEffect(sock, from, m, reply, async (img) => { img.pixelate(level) }, `🧊 *PIXELATED*\nLevel: ${level}`)
    }
  },

  {
    name: "sharpen",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'sharpen'))) return
      await applyEffect(sock, from, m, reply, async (img) => { img.contrast(0.2).sharpen() }, `🔪 *SHARPENED*`)
    }
  },

  {
    name: "brightness",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'brightness'))) return
      const val = parseFloat(text) || 0.2
      const clamped = Math.max(-1, Math.min(1, val))
      await applyEffect(sock, from, m, reply, async (img) => { img.brightness(clamped) }, `💡 *BRIGHTNESS*\nValue: ${clamped}`)
    }
  },

  {
    name: "contrast",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'contrast'))) return
      const val = parseFloat(text) || 0.3
      const clamped = Math.max(-1, Math.min(1, val))
      await applyEffect(sock, from, m, reply, async (img) => { img.contrast(clamped) }, `🌓 *CONTRAST*\nValue: ${clamped}`)
    }
  },

  {
    name: "saturation",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'saturation'))) return
      const val = parseInt(text) || 30
      await applyEffect(sock, from, m, reply, async (img) => { img.color([{ apply: 'saturate', params: [val] }]) }, `🌈 *SATURATION*\nValue: ${val}`)
    }
  },

  {
    name: "greyscale",
    alias: ["grayscale", "blackwhite"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'greyscale'))) return
      await applyEffect(sock, from, m, reply, async (img) => { img.greyscale() }, `⬛ *GREYSCALE*`)
    }
  },

  {
    name: "mirror",
    alias: ["flip"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'mirror'))) return
      await applyEffect(sock, from, m, reply, async (img) => { img.flip(true, false) }, `🪞 *MIRRORED*`)
    }
  },

  {
    name: "rotate",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'rotate'))) return
      const deg = parseInt(text) || 90
      await applyEffect(sock, from, m, reply, async (img) => { img.rotate(deg) }, `🔄 *ROTATED*\nDegrees: ${deg}`)
    }
  },

  // ── NEW: ADDED MISSING ──
  {
    name: "invert",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'invert'))) return
      await applyEffect(sock, from, m, reply, async (img) => { img.invert() }, `🔄 *INVERTED*`)
    }
  },

  {
    name: "sepia",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'sepia'))) return
      await applyEffect(sock, from, m, reply, async (img) => { img.sepia() }, `📸 *SEPIA*`)
    }
  },

  {
    name: "vintage",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'vintage'))) return
      await applyEffect(sock, from, m, reply, async (img) => { img.sepia().brightness(-0.05).contrast(0.1) }, `📷 *VINTAGE*`)
    }
  },

  {
    name: "resize",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await needImage(sock, from, m, reply, 'resize'))) return
      const size = parseInt(text) || 512
      if (size < 50 || size > 2000) return reply(`❌ Size must be 50-2000.\nExample: .resize 512`)
      await applyEffect(sock, from, m, reply, async (img) => { img.resize(size, Jimp.AUTO) }, `📐 *RESIZED*\nWidth: ${size}px`)
    }
  },

]
