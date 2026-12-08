const axios = require('axios')
const crypto = require('crypto')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

// Real stopwatch storage - per chat
const stopwatches = new Map()

module.exports = [

  {
    name: "calc",
    alias: ["math"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .calc <expression>\nExample: .calc 2+2*5`)
      const expr = text.trim()
      if (!/^[0-9+\-*/().\s%^]+$/.test(expr)) return reply(`❌ Invalid characters. Only numbers and + - * / ( ) % allowed.`)
      try {
        const safe = expr.replace(/\^/g, '**').replace(/%/g, '/100*')
        const result = Function(`"use strict"; return (${safe})`)()
        if (typeof result !== 'number' || !isFinite(result)) throw new Error('Invalid result')
        await reply(`🧮 *CALCULATOR*\n\nExpression: ${expr}\nResult: ${result}\n🩸 BLOOD POISON`)
      } catch { await reply(`❌ Invalid expression: ${expr}\nExample: .calc (10+5)*2`) }
    }
  },

  {
    name: "qr",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .qr <text or link>\nExample: .qr Hello world`)
      try {
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(text)}`
        const res = await axios.get(qrUrl, { responseType: 'arraybuffer' })
        await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `📷 *QR CODE*\n\nText: ${text}\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ QR failed: ${e.message}`) }
    }
  },

  {
    name: "shortlink",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !text.startsWith('http')) return reply(`❌ Usage: .shortlink <long link>\nExample: .shortlink https://google.com/very/long/link`)
      try {
        const res = await axios.get(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(text)}`, { timeout: 10000 })
        const short = res.data?.toString().trim()
        if (!short || !short.startsWith('http')) throw new Error('Failed')
        await reply(`🔗 *SHORTLINK*\n\nOriginal: ${text}\nShort: ${short}\n\n🩸 BLOOD POISON`)
      } catch {
        try {
          const res2 = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(text)}`, { timeout: 10000 })
          await reply(`🔗 *SHORTLINK*\n\nOriginal: ${text}\nShort: ${res2.data}\n🩸 BLOOD POISON`)
        } catch (e) { await reply(`❌ Shortlink failed: ${e.message}`) }
      }
    }
  },

  {
    name: "poll",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .poll <question> | <option1> | <option2>\nExample: .poll Best food? | Rice | Beans | Yam`)
      const parts = text.split('|').map(s => s.trim()).filter(Boolean)
      if (parts.length < 3) return reply(`❌ Need question + at least 2 options.\nExample: .poll Best food? | Rice | Beans`)
      const question = parts[0]
      const options = parts.slice(1)
      try {
        await sock.sendMessage(from, { poll: { name: `🩸 ${question}`, values: options, selectableCount: 1 } }, { quoted: m })
      } catch (e) { await reply(`❌ Poll failed: ${e.message}`) }
    }
  },

  {
    name: "count",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .count <text>\nExample: .count Hello world`)
      const chars = text.length
      const charsNoSpace = text.replace(/\s/g, '').length
      const words = text.trim().split(/\s+/).length
      const lines = text.split('\n').length
      const vowels = (text.match(/[aeiou]/gi) || []).length
      const consonants = (text.match(/[bcdfghjklmnpqrstvwxyz]/gi) || []).length
      const digits = (text.match(/[0-9]/g) || []).length
      await reply(`🔢 *COUNT*\n\nText: ${text.slice(0, 100)}${text.length > 100 ? '...' : ''}\n\nCharacters: ${chars}\nCharacters (no spaces): ${charsNoSpace}\nWords: ${words}\nLines: ${lines}\nVowels: ${vowels}\nConsonants: ${consonants}\nDigits: ${digits}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "timer",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const input = (text || "10s").trim().toLowerCase()
      const match = input.match(/^(\d+)(s|m|h)?/)
      if (!match) return reply(`❌ Usage: .timer <time>\nExample: .timer 10s, .timer 5m, .timer 1h`)
      const num = parseInt(match[1])
      const unit = match[2] || 's'
      const ms = unit === 'h' ? num * 3600000 : unit === 'm' ? num * 60000 : num * 1000
      if (ms > 3600000) return reply(`❌ Max timer is 1 hour.`)
      await reply(`⏰ Timer set for ${num}${unit}. I will remind you.`)
      setTimeout(async () => {
        try { await sock.sendMessage(from, { text: `⏰ *TIMER DONE*\n\nYour ${num}${unit} timer has finished.\n🩸 BLOOD POISON` }, { quoted: m }) } catch {}
      }, ms)
    }
  },

  {
    name: "stopwatch",
    alias: ["sw"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const arg = (text || "").trim().toLowerCase()
      const key = from
      if (arg === "stop" || arg === "end") {
        const start = stopwatches.get(key)
        if (!start) return reply(`❌ No stopwatch running.\nUse: .stopwatch start`)
        const elapsed = Date.now() - start
        stopwatches.delete(key)
        const secs = (elapsed / 1000).toFixed(2)
        return reply(`⏱️ *STOPWATCH STOPPED*\n\nElapsed: ${secs}s (${elapsed}ms)\n🩸 BLOOD POISON`)
      }
      if (arg === "check" || arg === "time") {
        const start = stopwatches.get(key)
        if (!start) return reply(`❌ No stopwatch running.\nUse: .stopwatch start`)
        const elapsed = Date.now() - start
        return reply(`⏱️ *STOPWATCH RUNNING*\n\nElapsed: ${(elapsed/1000).toFixed(2)}s\nSend .stopwatch stop to stop.\n🩸 BLOOD POISON`)
      }
      // start
      stopwatches.set(key, Date.now())
      await reply(`⏱️ *STOPWATCH STARTED*\n\nStarted at: ${new Date().toLocaleTimeString('en-NG', { timeZone: 'Africa/Lagos' })}\nSend .stopwatch stop to stop.\nSend .stopwatch check to see elapsed.\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "date",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' }))
      const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
      const months = ['January','February','March','April','May','June','July','August','September','October','November','December']
      await reply(`📅 *DATE*\n\nDay: ${days[now.getDay()]}\nDate: ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}\nFull: ${now.toDateString()}\nISO: ${now.toISOString().split('T')[0]}\nTimezone: Africa/Lagos\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "time",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const now = new Date()
      const lagos = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Lagos' }))
      const utc = now.toISOString().split('T')[1].split('.')[0]
      await reply(`⏰ *TIME*\n\nLagos (WAT): ${lagos.toLocaleTimeString('en-NG')} GMT+1\nUTC: ${utc}\nDate: ${lagos.toDateString()}\nTimestamp: ${now.getTime()}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "calendar",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' }))
      const year = now.getFullYear()
      const month = now.getMonth()
      const months = ['January','February','March','April','May','June','July','August','September','October','November','December']
      const first = new Date(year, month, 1)
      const last = new Date(year, month + 1, 0)
      const daysInMonth = last.getDate()
      const startDay = first.getDay()
      let cal = `📅 *CALENDAR - ${months[month]} ${year}*\n\nSu Mo Tu We Th Fr Sa\n`
      let line = '   '.repeat(startDay)
      for (let d = 1; d <= daysInMonth; d++) {
        const mark = d === now.getDate() ? `[${d}]` : d.toString().padStart(2, ' ')
        line += mark + ' '
        if ((startDay + d) % 7 === 0) { cal += line.trimEnd() + '\n'; line = '' }
      }
      if (line.trim()) cal += line.trimEnd() + '\n'
      cal += `\nToday: ${now.toDateString()}\nDays in month: ${daysInMonth}\n🩸 BLOOD POISON`
      await reply(cal)
    }
  },

  {
    name: "remind",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .remind <time> | <message>\nExample: .remind 10s | Drink water\nExample: .remind 5m | Call mom`)
      const parts = text.split('|')
      if (parts.length < 2) return reply(`❌ Use format: .remind 10s | Your message`)
      const timeStr = parts[0].trim().toLowerCase()
      const msg = parts.slice(1).join('|').trim()
      const match = timeStr.match(/^(\d+)(s|m|h)?/)
      if (!match) return reply(`❌ Invalid time. Use 10s, 5m, 1h`)
      const num = parseInt(match[1])
      const unit = match[2] || 's'
      const ms = unit === 'h' ? num * 3600000 : unit === 'm' ? num * 60000 : num * 1000
      if (ms > 3600000) return reply(`❌ Max reminder is 1 hour.`)
      await reply(`⏰ Reminder set for ${num}${unit}:\n"${msg}"\nI will remind you.`)
      setTimeout(async () => {
        try { await sock.sendMessage(from, { text: `⏰ *REMINDER*\n\n${msg}\n\nSet ${num}${unit} ago.\n🩸 BLOOD POISON` }, { quoted: m }) } catch {}
      }, ms)
    }
  },

  {
    name: "password",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const length = parseInt(text) || 12
      if (length < 6 || length > 32) return reply(`❌ Password length must be 6 to 32.\nExample: .password 16`)
      const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
      const lower = 'abcdefghijklmnopqrstuvwxyz'
      const nums = '0123456789'
      const symbols = '!@#$%^&*'
      const all = upper + lower + nums + symbols
      let pass = ''
      pass += upper[Math.floor(Math.random() * upper.length)]
      pass += lower[Math.floor(Math.random() * lower.length)]
      pass += nums[Math.floor(Math.random() * nums.length)]
      pass += symbols[Math.floor(Math.random() * symbols.length)]
      for (let i = 4; i < length; i++) pass += all[Math.floor(Math.random() * all.length)]
      pass = pass.split('').sort(() => Math.random() - 0.5).join('')
      await reply(`🔐 *PASSWORD GENERATED*\n\nPassword: ${pass}\nLength: ${length}\nStrength: Strong - Contains upper, lower, number, symbol\n\n⚠️ Do not share this password.\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "uuid",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const uuid = crypto.randomUUID()
      const short = crypto.randomBytes(8).toString('hex')
      const timestamp = Date.now()
      await reply(`🆔 *UUID*\n\nFull UUID: ${uuid}\nShort ID: ${short}\nTimestamp: ${timestamp}\n\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "random",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) {
        const num = Math.floor(Math.random() * 100) + 1
        return reply(`🎲 *RANDOM*\n\nRandom number (1-100): ${num}\n🩸 BLOOD POISON`)
      }
      const parts = text.split('-').map(s => parseInt(s.trim()))
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        const min = Math.min(parts[0], parts[1])
        const max = Math.max(parts[0], parts[1])
        const num = Math.floor(Math.random() * (max - min + 1)) + min
        return reply(`🎲 *RANDOM*\n\nRange: ${min} - ${max}\nRandom: ${num}\n🩸 BLOOD POISON`)
      }
      return reply(`❌ Usage: .random or .random 1-100`)
    }
  },

  {
    name: "coin",
    alias: ["coinflip"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const result = Math.random() > 0.5 ? "Heads" : "Tails"
      const emoji = result === "Heads" ? "👑" : "🪙"
      await reply(`🪙 *COIN FLIP*\n\nResult: ${emoji} ${result}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "currency",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .currency <amount> <from> to <to>\nExample: .currency 100 USD to NGN\nExample: .currency 50 USD to EUR`)
      const match = text.match(/(\d+(?:\.\d+)?)\s*([A-Za-z]{3})\s*(?:to)?\s*([A-Za-z]{3})/i)
      if (!match) return reply(`❌ Invalid format.\nExample: .currency 100 USD to NGN`)
      const amount = parseFloat(match[1])
      const fromCur = match[2].toUpperCase()
      const toCur = match[3].toUpperCase()
      try {
        const res = await axios.get(`https://open.er-api.com/v6/latest/${fromCur}`, { timeout: 10000 })
        const rate = res.data?.rates?.[toCur]
        if (!rate) return reply(`❌ Currency not found: ${toCur}`)
        const converted = (amount * rate).toFixed(2)
        await reply(`💱 *CURRENCY*\n\n${amount} ${fromCur} = ${converted} ${toCur}\nRate: 1 ${fromCur} = ${rate} ${toCur}\nUpdated: ${res.data?.time_last_update_utc || 'Today'}\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Currency failed: ${e.message}`) }
    }
  },

  {
    name: "unit",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .unit <value> <from> to <to>\nExample: .unit 1 km to m\nExample: .unit 5 kg to g\nExample: .unit 100 c to f`)
      const match = text.match(/(\d+(?:\.\d+)?)\s*([a-zA-Z]+)\s*(?:to)?\s*([a-zA-Z]+)/)
      if (!match) return reply(`❌ Invalid format.\nExample: .unit 1 km to m`)
      const val = parseFloat(match[1])
      const fromU = match[2].toLowerCase()
      const toU = match[3].toLowerCase()
      const conversions = {
        'km-m': v => v * 1000, 'm-km': v => v / 1000, 'm-cm': v => v * 100, 'cm-m': v => v / 100,
        'kg-g': v => v * 1000, 'g-kg': v => v / 1000, 'kg-lb': v => v * 2.20462, 'lb-kg': v => v / 2.20462,
        'c-f': v => (v * 9/5) + 32, 'f-c': v => (v - 32) * 5/9, 'c-k': v => v + 273.15, 'k-c': v => v - 273.15,
        'l-ml': v => v * 1000, 'ml-l': v => v / 1000, 'h-min': v => v * 60, 'min-h': v => v / 60,
        'm-ft': v => v * 3.28084, 'ft-m': v => v / 3.28084, 'inch-cm': v => v * 2.54, 'cm-inch': v => v / 2.54,
      }
      const key = `${fromU}-${toU}`
      const fn = conversions[key]
      if (!fn) return reply(`❌ Conversion not supported: ${fromU} to ${toU}\nSupported: km-m, m-km, kg-g, g-kg, c-f, f-c, m-ft, ft-m, inch-cm, cm-inch, l-ml, h-min`)
      const result = fn(val)
      await reply(`📏 *UNIT CONVERTER*\n\n${val} ${fromU} = ${result.toFixed(4)} ${toU}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "timezone",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const zones = {
        'lagos': 'Africa/Lagos', 'nigeria': 'Africa/Lagos', 'london': 'Europe/London', 'newyork': 'America/New_York',
        'dubai': 'Asia/Dubai', 'tokyo': 'Asia/Tokyo', 'paris': 'Europe/Paris', 'berlin': 'Europe/Berlin',
        'toronto': 'America/Toronto', 'sydney': 'Australia/Sydney', 'mumbai': 'Asia/Kolkata', 'beijing': 'Asia/Shanghai'
      }
      const city = (text || 'lagos').toLowerCase().replace(/\s/g, '')
      const zone = zones[city] || 'Africa/Lagos'
      try {
        const time = new Date().toLocaleString('en-US', { timeZone: zone, hour12: false })
        await reply(`🌍 *TIMEZONE*\n\nCity: ${text || 'Lagos'}\nTimezone: ${zone}\nTime: ${time}\n\nSupported: Lagos, London, NewYork, Dubai, Tokyo, Paris, Berlin, Toronto, Sydney, Mumbai, Beijing\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "ipinfo",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .ipinfo <ip address>\nExample: .ipinfo 8.8.8.8`)
      const ip = text.trim()
      if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) return reply(`❌ Invalid IP address.\nExample: .ipinfo 8.8.8.8`)
      try {
        const res = await axios.get(`http://ip-api.com/json/${ip}`, { timeout: 10000 })
        const d = res.data
        if (d.status === 'fail') return reply(`❌ IP lookup failed: ${d.message}`)
        await reply(`🌐 *IP INFO - ${ip}*\n\nCountry: ${d.country} (${d.countryCode})\nRegion: ${d.regionName}\nCity: ${d.city}\nZIP: ${d.zip}\nTimezone: ${d.timezone}\nISP: ${d.isp}\nOrg: ${d.org}\nLat/Lon: ${d.lat}, ${d.lon}\n\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ IP lookup failed: ${e.message}`) }
    }
  },

  // ── NEW: ADDED MISSING CMDS - REAL, NO PLACEHOLDER ──

  {
    name: "encode",
    alias: ["base64", "tobase64"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .encode <text>\nExample: .encode Hello world`)
      const encoded = Buffer.from(text, 'utf8').toString('base64')
      await reply(`🔐 *BASE64 ENCODE*\n\nOriginal: ${text}\nEncoded: ${encoded}\n\nDecode with: .decode ${encoded}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "decode",
    alias: ["frombase64"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .decode <base64>\nExample: .decode SGVsbG8=`)
      try {
        const decoded = Buffer.from(text.trim(), 'base64').toString('utf8')
        if (!decoded) throw new Error('Empty')
        await reply(`🔓 *BASE64 DECODE*\n\nEncoded: ${text}\nDecoded: ${decoded}\n🩸 BLOOD POISON`)
      } catch { await reply(`❌ Invalid Base64.\nExample: .decode SGVsbG8=`) }
    }
  },

  {
    name: "reverse",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .reverse <text>\nExample: .reverse Hello`)
      await reply(`🔄 *REVERSE*\n\nOriginal: ${text}\nReversed: ${text.split('').reverse().join('')}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "uppercase",
    alias: ["upper"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .uppercase <text>`)
      await reply(`🔠 *UPPERCASE*\n\n${text.toUpperCase()}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "lowercase",
    alias: ["lower"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .lowercase <text>`)
      await reply(`🔡 *LOWERCASE*\n\n${text.toLowerCase()}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "age",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .age <birth year>\nExample: .age 2005\nExample: .age 15/06/2005`)
      const match = text.match(/(\d{4})/)
      if (!match) return reply(`❌ Invalid year.\nExample: .age 2005`)
      const birthYear = parseInt(match[1])
      const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' }))
      const age = now.getFullYear() - birthYear
      if (age < 0 || age > 120) return reply(`❌ Invalid birth year: ${birthYear}`)
      await reply(`🎂 *AGE CALCULATOR*\n\nBirth Year: ${birthYear}\nCurrent Year: ${now.getFullYear()}\nAge: ${age} years old\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "bmi",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .bmi <weight kg> <height cm>\nExample: .bmi 70 175`)
      const parts = text.trim().split(/[\s,]+/)
      if (parts.length < 2) return reply(`❌ Usage: .bmi 70 175`)
      const weight = parseFloat(parts[0])
      const heightCm = parseFloat(parts[1])
      if (!weight || !heightCm) return reply(`❌ Invalid numbers.\nExample: .bmi 70 175`)
      const heightM = heightCm / 100
      const bmi = weight / (heightM * heightM)
      let cat = ""
      if (bmi < 18.5) cat = "Underweight"
      else if (bmi < 25) cat = "Normal"
      else if (bmi < 30) cat = "Overweight"
      else cat = "Obese"
      await reply(`⚖️ *BMI CALCULATOR*\n\nWeight: ${weight} kg\nHeight: ${heightCm} cm\nBMI: ${bmi.toFixed(2)}\nCategory: ${cat}\n\nHealthy range: 18.5 - 24.9\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "emojify",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .emojify <text>\nExample: .emojify hello`)
      const map = { a: '🅰️', b: '🅱️', c: '©️', d: '🇩', e: '📧', f: '🇫', g: '🇬', h: '♓', i: 'ℹ️', j: '🇯', k: '🇰', l: '🇱', m: 'Ⓜ️', n: '🇳', o: '🅾️', p: '🅿️', q: '🇶', r: '🇷', s: '💲', t: '✝️', u: '⛎', v: '✅', w: '〰️', x: '❌', y: '🇾', z: '💤', ' ': '   ' }
      const out = text.toLowerCase().split('').map(ch => map[ch] || ch).join(' ')
      await reply(`😀 *EMOJIFY*\n\nOriginal: ${text}\nEmojified:\n${out}\n🩸 BLOOD POISON`)
    }
  },

]
