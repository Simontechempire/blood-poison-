const fs = require('fs')
const crypto = require('crypto')

// ── TIME ──
function runtime() {
  const s = Math.floor(process.uptime())
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (d > 0) return `${d}d ${h}h ${m}m ${sec}s`
  if (h > 0) return `${h}h ${m}m ${sec}s`
  if (m > 0) return `${m}m ${sec}s`
  return `${sec}s`
}

function formatUptime(seconds) {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  return `${d}d ${h}h ${m}m ${s}s`
}

function formatDate(date = new Date()) {
  return date.toLocaleDateString('en-NG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

function formatTime(date = new Date()) {
  return date.toLocaleTimeString('en-NG', { hour12: false })
}

// ── NUMBERS ──
function formatNum(n) {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function randomNum(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomPercent() {
  return Math.floor(Math.random() * 101)
}

// ── ARRAY / TEXT ──
function getRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function capitalize(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

function truncate(str, length = 100) {
  if (!str) return ''
  if (str.length <= length) return str
  return str.slice(0, length) + '...'
}

function cleanJid(jid) {
  if (!jid) return ''
  return jid.split('@')[0].split(':')[0]
}

function isValidNumber(str) {
  const num = str.replace(/[^0-9]/g, '')
  return num.length >= 10 && num.length <= 15 ? num : null
}

function extractNumber(text) {
  if (!text) return null
  const match = text.match(/(\d{10,15})/)
  return match ? match[1] : null
}

// ── LINKS ──
function isUrl(str) {
  return /^https?:\/\/.+/i.test(str)
}

function extractUrl(text) {
  if (!text) return null
  const match = text.match(/(https?:\/\/[^\s]+)/i)
  return match ? match[1] : null
}

function isGroupLink(text) {
  return /chat\.whatsapp\.com\/[A-Za-z0-9]+/i.test(text)
}

// ── ENCODING ──
function toBase64(str) {
  return Buffer.from(str, 'utf8').toString('base64')
}

function fromBase64(b64) {
  try { return Buffer.from(b64, 'base64').toString('utf8') } catch { return '' }
}

function toHex(str) {
  return Buffer.from(str, 'utf8').toString('hex')
}

function fromHex(hex) {
  try { return Buffer.from(hex, 'hex').toString('utf8') } catch { return '' }
}

function md5(str) {
  return crypto.createHash('md5').update(str).digest('hex')
}

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex')
}

function generateId(length = 10) {
  return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length)
}

function generatePassword(length = 12) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
  let pass = ''
  for (let i = 0; i < length; i++) pass += chars[Math.floor(Math.random() * chars.length)]
  return pass
}

function generateUUID() {
  return crypto.randomUUID()
}

// ── LEVEL / XP ──
function getLevel(messages) {
  return Math.floor(messages / 50) + 1
}

function getXP(messages) {
  return messages * 10
}

function getProgressToNextLevel(messages) {
  const current = messages % 50
  const percent = Math.floor((current / 50) * 100)
  const bar = '█'.repeat(Math.floor(percent / 10)) + '░'.repeat(10 - Math.floor(percent / 10))
  return { current, needed: 50 - current, percent, bar }
}

// ── SHIP / RATE ──
function getCompatibility(name1, name2) {
  const combined = (name1 + name2).toLowerCase()
  let hash = 0
  for (let i = 0; i < combined.length; i++) hash = (hash * 31 + combined.charCodeAt(i)) % 100
  // Add randomness so same pair can get different result sometimes, but mostly stable
  const random = Math.floor(Math.random() * 30)
  return Math.min(100, Math.max(0, hash + random - 15))
}

function getBar(percent, length = 10) {
  const filled = Math.floor((percent / 100) * length)
  return '█'.repeat(filled) + '░'.repeat(length - filled)
}

// ── FILE ──
function fileExists(path) {
  return fs.existsSync(path)
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

function getFileSize(file) {
  try {
    const stats = fs.statSync(file)
    return formatBytes(stats.size)
  } catch { return 'Unknown' }
}

// ── WHATSAPP HELPERS ──
function getSender(m) {
  return m.key.participant || m.key.remoteJid
}

function getBody(m) {
  return m.message?.conversation
    || m.message?.extendedTextMessage?.text
    || m.message?.imageMessage?.caption
    || m.message?.videoMessage?.caption
    || m.message?.documentMessage?.caption
    || ""
}

function getQuoted(m) {
  return m.message?.extendedTextMessage?.contextInfo?.quotedMessage || null
}

function getMentioned(m) {
  return m.message?.extendedTextMessage?.contextInfo?.mentionedJid || []
}

function isGroupMsg(m) {
  return m.key.remoteJid.endsWith('@g.us')
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

module.exports = {
  runtime,
  formatUptime,
  formatDate,
  formatTime,
  formatNum,
  formatBytes,
  randomNum,
  randomPercent,
  getRandom,
  shuffle,
  capitalize,
  truncate,
  cleanJid,
  isValidNumber,
  extractNumber,
  isUrl,
  extractUrl,
  isGroupLink,
  toBase64,
  fromBase64,
  toHex,
  fromHex,
  md5,
  sha256,
  generateId,
  generatePassword,
  generateUUID,
  getLevel,
  getXP,
  getProgressToNextLevel,
  getCompatibility,
  getBar,
  fileExists,
  ensureDir,
  getFileSize,
  getSender,
  getBody,
  getQuoted,
  getMentioned,
  isGroupMsg,
  sleep
}
