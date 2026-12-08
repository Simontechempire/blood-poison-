const fs = require('fs')
const path = require('path')

const DB_DIR = './database'
const USERS_FILE = path.join(DB_DIR, 'users.json')
const GROUPS_FILE = path.join(DB_DIR, 'groups.json')
const SETTINGS_FILE = path.join(DB_DIR, 'settings.json')

// Ensure database folder + files exist
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true })
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '{}')
if (!fs.existsSync(GROUPS_FILE)) fs.writeFileSync(GROUPS_FILE, '{}')
if (!fs.existsSync(SETTINGS_FILE)) fs.writeFileSync(SETTINGS_FILE, JSON.stringify({
  antilink: true,
  antispam: true,
  antibot: true,
  antidelete: true,
  antiflood: true,
  antiraid: true,
  welcome: true,
  goodbye: true,
  autoRead: true,
  autoTyping: true,
  autoReact: false,
  autoReply: false,
  autoStatusView: false,
  autoStatusLike: false,
  autoSticker: false,
  autoBio: false,
  prefix: "."
}, null, 2))

function load(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback
    const data = fs.readFileSync(file, 'utf8')
    if (!data.trim()) return fallback
    return JSON.parse(data)
  } catch (e) {
    console.log(`❌ DB load failed ${file}: ${e.message}`)
    return fallback
  }
}

function save(file, data) {
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2))
    return true
  } catch (e) {
    console.log(`❌ DB save failed ${file}: ${e.message}`)
    return false
  }
}

// ── USERS ──
function getUsers() {
  return load(USERS_FILE, {})
}

function getUser(id) {
  const users = getUsers()
  return users[id] || null
}

function saveUser(id, data) {
  const users = getUsers()
  users[id] = { ...(users[id] || {}), ...data, lastSeen: Date.now() }
  save(USERS_FILE, users)
  return users[id]
}

function addUser(id, data = {}) {
  const users = getUsers()
  if (users[id]) return users[id]
  users[id] = {
    id,
    messages: 0,
    commands: 0,
    wins: 0,
    losses: 0,
    points: 0,
    banned: false,
    warnings: 0,
    level: 1,
    xp: 0,
    firstSeen: Date.now(),
    lastSeen: Date.now(),
    ...data
  }
  save(USERS_FILE, users)
  return users[id]
}

function banUser(id) {
  return saveUser(id, { banned: true, bannedAt: Date.now() })
}

function unbanUser(id) {
  return saveUser(id, { banned: false, bannedAt: null })
}

function isBanned(id) {
  const user = getUser(id)
  return user?.banned === true
}

function addPoints(id, points) {
  const users = getUsers()
  if (!users[id]) addUser(id)
  users[id].points = (users[id].points || 0) + points
  users[id].xp = (users[id].xp || 0) + points
  users[id].level = Math.floor((users[id].messages || 0) / 50) + 1
  save(USERS_FILE, users)
  return users[id]
}

function addWin(id) {
  const users = getUsers()
  if (!users[id]) addUser(id)
  users[id].wins = (users[id].wins || 0) + 1
  save(USERS_FILE, users)
  return users[id]
}

function addLoss(id) {
  const users = getUsers()
  if (!users[id]) addUser(id)
  users[id].losses = (users[id].losses || 0) + 1
  save(USERS_FILE, users)
  return users[id]
}

// ── GROUPS ──
function getGroups() {
  return load(GROUPS_FILE, {})
}

function getGroup(id) {
  const groups = getGroups()
  return groups[id] || null
}

function saveGroup(id, data) {
  const groups = getGroups()
  groups[id] = { ...(groups[id] || {}), ...data, updatedAt: Date.now() }
  save(GROUPS_FILE, groups)
  return groups[id]
}

function addGroup(id, data = {}) {
  const groups = getGroups()
  if (groups[id]) return groups[id]
  groups[id] = {
    id,
    antilink: false,
    antispam: false,
    antibot: false,
    antidelete: false,
    antiflood: false,
    antiraid: false,
    antibadword: false,
    antitag: false,
    welcome: true,
    goodbye: true,
    warnings: {},
    filters: [],
    allowlist: [],
    denylist: [],
    muted: false,
    createdAt: Date.now(),
    ...data
  }
  save(GROUPS_FILE, groups)
  return groups[id]
}

function addWarning(groupId, userId) {
  const groups = getGroups()
  if (!groups[groupId]) addGroup(groupId)
  if (!groups[groupId].warnings) groups[groupId].warnings = {}
  groups[groupId].warnings[userId] = (groups[groupId].warnings[userId] || 0) + 1
  const count = groups[groupId].warnings[userId]
  save(GROUPS_FILE, groups)
  return count
}

function clearWarning(groupId, userId) {
  const groups = getGroups()
  if (groups[groupId]?.warnings?.[userId]) {
    delete groups[groupId].warnings[userId]
    save(GROUPS_FILE, groups)
  }
  return true
}

function clearAllWarnings(groupId) {
  const groups = getGroups()
  if (groups[groupId]) {
    groups[groupId].warnings = {}
    save(GROUPS_FILE, groups)
  }
  return true
}

function getWarnings(groupId) {
  const groups = getGroups()
  return groups[groupId]?.warnings || {}
}

// ── SETTINGS ──
function getSettings() {
  return load(SETTINGS_FILE, {
    antilink: true,
    welcome: true,
    antidelete: true,
    prefix: "."
  })
}

function saveSettings(data) {
  const settings = getSettings()
  const updated = { ...settings, ...data }
  save(SETTINGS_FILE, updated)
  return updated
}

function getSetting(key, fallback = null) {
  const settings = getSettings()
  return settings[key] !== undefined ? settings[key] : fallback
}

function setSetting(key, value) {
  return saveSettings({ [key]: value })
}

// ── STATS ──
function getStats() {
  const users = getUsers()
  const groups = getGroups()
  const totalUsers = Object.keys(users).length
  const totalGroups = Object.keys(groups).length
  const totalMessages = Object.values(users).reduce((sum, u) => sum + (u.messages || 0), 0)
  const totalCommands = Object.values(users).reduce((sum, u) => sum + (u.commands || 0), 0)
  const banned = Object.values(users).filter(u => u.banned).length
  const totalWarnings = Object.values(groups).reduce((sum, g) => sum + Object.keys(g.warnings || {}).length, 0)
  return { totalUsers, totalGroups, totalMessages, totalCommands, banned, totalWarnings }
}

// ── BACKUP ──
function backup() {
  const users = getUsers()
  const groups = getGroups()
  const settings = getSettings()
  const backupData = {
    date: new Date().toISOString(),
    users,
    groups,
    settings
  }
  const file = `./tmp/backup-${Date.now()}.json`
  if (!fs.existsSync('./tmp')) fs.mkdirSync('./tmp', { recursive: true })
  fs.writeFileSync(file, JSON.stringify(backupData, null, 2))
  return file
}

function reset() {
  save(USERS_FILE, {})
  save(GROUPS_FILE, {})
  save(SETTINGS_FILE, { antilink: true, welcome: true, antidelete: true, prefix: "." })
  return true
}

module.exports = {
  // Generic
  load,
  save,
  getUsers,
  getUser,
  saveUser,
  addUser,
  banUser,
  unbanUser,
  isBanned,
  addPoints,
  addWin,
  addLoss,
  // Groups
  getGroups,
  getGroup,
  saveGroup,
  addGroup,
  addWarning,
  clearWarning,
  clearAllWarnings,
  getWarnings,
  // Settings
  getSettings,
  saveSettings,
  getSetting,
  setSetting,
  // Stats
  getStats,
  backup,
  reset,
  // Files
  USERS_FILE,
  GROUPS_FILE,
  SETTINGS_FILE
}
