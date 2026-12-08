// ═══════════════════════════════════════════════════
// 🩸 BLOOD POISON BOT - CONFIG
// POWERED BY FACELESS TECH
// Main Owner: Faceless - 2348071569915
// Rule: Linker = Owner of HIS session. Main Owner = Owner of ALL.
// ═══════════════════════════════════════════════════

require('dotenv').config()

// ── MAIN OWNER - NEVER CHANGE, HARDCODED FALLBACK ──
// Even if .env / Render env is empty, bot still knows its Main Owner
const MAIN_OWNER = '2348071569915'
const MAIN_OWNER_NAME = 'Faceless Tech'

module.exports = {

  // ── BOT IDENTITY ────────────────────────────────
  botName: process.env.BOT_NAME || "BLOOD POISON",
  botNameShort: "BLOOD",
  botNameFull: "BLOOD POISON BOT",
  version: "1.0.0",
  versionCode: 100,
  description: "🩸 BLOOD POISON BOT - POWERED BY FACELESS TECH - 300 Commands, 15 Categories",
  tagline: "BLOOD NEVER FORGETS",
  slogan: "BLOOD NEVER FORGETS. POWERED BY FACELESS TECH",
  footer: "🩸 BLOOD POISON | POWERED BY FACELESS TECH",
  watermark: "🩸 BLOOD POISON",
  copyright: "© 2026 Faceless Tech - All Rights Reserved",

  // ── OWNER - MULTI-SESSION ───────────────────────
  // mainOwner = Super Owner, controls ALL sessions
  // ownerNumber / ownerNumbers = fallback for old code
  // sessionOwner = linker, set per-session in index.js (sock.sessionOwner)
  mainOwner: MAIN_OWNER,
  mainOwnerNumber: MAIN_OWNER,
  mainOwnerName: MAIN_OWNER_NAME,
  mainOwnerJid: MAIN_OWNER + '@s.whatsapp.net',
  ownerName: MAIN_OWNER_NAME,
  ownerNameShort: "Faceless",
  ownerNumber: process.env.OWNER_NUMBER || MAIN_OWNER,
  ownerNumbers: [
    MAIN_OWNER,
    process.env.OWNER_NUMBER || MAIN_OWNER,
  ],
  ownerJid: (process.env.OWNER_NUMBER || MAIN_OWNER) + "@s.whatsapp.net",
  ownerCountry: "Nigeria",
  ownerCity: "Lagos",
  ownerBio: "Faceless Tech | Creator of BLOOD POISON",
  ownerEmail: "facelesstech@gmail.com",
  ownerGithub: "https://github.com/facelesstech",
  ownerWebsite: "https://facelesstech.com",
  ownerChannel: "https://whatsapp.com/channel/bloodpoison",
  ownerGroup: "https://chat.whatsapp.com/bloodpoison",
  supportNumber: MAIN_OWNER,
  supportGroup: "https://chat.whatsapp.com/bloodpoison",

  // ── PREFIX & COMMAND ────────────────────────────
  prefix: process.env.PREFIX || ".",
  prefixes: [".", "!", "#", "/"],
  mainPrefix: ".",
  secondPrefix: "!",
  commandMode: "public",
  allowSelf: true,
  allowPublic: true,
  antiCall: false,
  autoRead: true,
  autoTyping: true,
  autoRecording: false,
  autoReact: true,
  autoStatusView: true,
  autoStatusLike: false,

  // ── BOT SETTINGS ────────────────────────────────
  botNumber: process.env.BOT_NUMBER || "",
  sessionName: "blood-poison",
  sessionFolder: "./sessions",
  sessionId: process.env.SESSION_ID || "",
  pairingNumber: process.env.PAIRING_NUMBER || "",
  usePairingCode: true,
  useQR: false,
  printQRInTerminal: false,
  reconnect: true,
  maxReconnect: 10,
  reconnectDelay: 5000,
  keepAlive: true,
  syncFullHistory: false,
  markOnlineOnConnect: true,
  generateHighQualityLinkPreview: true,
  defaultQueryTimeoutMs: 60000,
  emitOwnEvents: true,
  fireInitQueries: true,

  // ── PORT / SERVER ───────────────────────────────
  port: process.env.PORT || 3000,
  host: "0.0.0.0",
  dashboard: true,
  dashboardPort: 3000,
  pairingPage: true,
  apiEnabled: true,
  apiKey: process.env.API_KEY || "BLOOD-POISON-12345",

  // ── MENU PFPs - 4 RANDOM IMAGES ────────────────
  menuPics: [
    "https://i.postimg.cc/7LKjtbhy/cabc87650d2345668ca4c5d5708f728c.jpg",
    "https://i.postimg.cc/h4zNMDq6/9be83a9cc8e65d334e3c9bf77199bed7.jpg",
    "https://i.postimg.cc/Pq5RDh48/01c18bf8d3e2d06cffed68a38fa8a1a2.jpg",
    "https://i.postimg.cc/2yRG0f4h/2d4a028b3f34c8f746735f1a4dae64e6.jpg"
  ],
  menuPic: "https://i.postimg.cc/7LKjtbhy/cabc87650d2345668ca4c5d5708f728c.jpg",
  alivePic: "https://i.postimg.cc/h4zNMDq6/9be83a9cc8e65d334e3c9bf77199bed7.jpg",
  thumbPic: "https://i.postimg.cc/Pq5RDh48/01c18bf8d3e2d06cffed68a38fa8a1a2.jpg",
  ownerPic: "https://i.postimg.cc/2yRG0f4h/2d4a028b3f34c8f746735f1a4dae64e6.jpg",
  stickerPack: "BLOOD POISON",
  stickerAuthor: "Faceless Tech 🩸",

  // ── MENU DESIGN ─────────────────────────────────
  menuHeader: "╭━━━〔 🩸 BLOOD POISON 〕━━━┈⊷",
  menuFooter: "╰━━━┈⊷\n🩸 BLOOD NEVER FORGETS\nPOWERED BY FACELESS TECH",
  menuStyle: "box",
  menuPerLine: 1,
  menuShowCategoryCount: true,
  menuShowTotalCommands: true,
  menuShowUptime: true,
  menuShowOwner: true,
  menuShowVersion: true,
  menuShowStatus: true,
  menuShowUsers: true,

  // ── GROUP DEFAULTS ──────────────────────────────
  group: {
    antilink: true,
    antilinkAction: "kick",
    antispam: true,
    antibadword: true,
    antibot: true,
    antidelete: true,
    antiflood: true,
    antiraid: true,
    antivirus: true,
    welcome: true,
    goodbye: true,
    promoteDemote: true,
    detect: true,
    filter: true,
    warnLimit: 3,
    warnAction: "kick",
    muteDuration: 60000,
    tagallLimit: 100,
    hidetagLimit: 100,
    autoOpen: false,
    autoClose: false,
  },

  // ── PROTECTION ──────────────────────────────────
  protection: {
    enabled: true,
    antilink: true,
    antispam: true,
    antibot: true,
    antidelete: true,
    antiflood: true,
    antiraid: true,
    antivirus: true,
    antiCall: false,
    antiDelete: true,
    antiViewOnce: true,
    antiEdit: false,
    maxWarnings: 3,
    spamLimit: 5,
    spamTime: 10000,
    floodLimit: 5,
    floodTime: 5000,
    linkWhitelist: ["youtube.com", "youtu.be", "whatsapp.com"],
    badwords: ["fuck", "bitch", "shit", "dick", "pussy"],
  },

  // ── WELCOME / GOODBYE ───────────────────────────
  welcome: {
    enabled: true,
    message: "👋 Welcome @user to @group!\n🩸 BLOOD POISON welcomes you.\nType .menu to see commands",
    image: true,
    mention: true,
  },
  goodbye: {
    enabled: true,
    message: "👋 Goodbye @user, BLOOD will miss you 🩸",
    image: false,
    mention: true,
  },

  // ── DATABASE ────────────────────────────────────
  database: {
    usersFile: "./database/users.json",
    groupsFile: "./database/groups.json",
    settingsFile: "./database/settings.json",
    autoSave: true,
    autoSaveInterval: 5000,
    backup: true,
    backupInterval: 86400000,
  },

  // ── LIMITS ──────────────────────────────────────
  limits: {
    maxFileSize: 100 * 1024 * 1024,
    maxStickerSize: 1024 * 1024,
    maxVideoSize: 50 * 1024 * 1024,
    maxAudioSize: 20 * 1024 * 1024,
    maxImageSize: 10 * 1024 * 1024,
    downloadTimeout: 120000,
    commandCooldown: 2000,
    ownerCooldown: 0,
    maxBroadcast: 100,
    maxTagAll: 200,
  },

  // ── AI ──────────────────────────────────────────
  ai: {
    enabled: true,
    defaultModel: "gpt-4",
    models: ["gpt-4", "gemini", "claude", "llama", "deepseek"],
    apiKey: process.env.OPENAI_KEY || "",
    geminiKey: process.env.GEMINI_KEY || "",
    maxTokens: 1000,
    temperature: 0.7,
    systemPrompt: "You are BLOOD POISON, a powerful WhatsApp bot created by Faceless Tech. Be helpful, funny, and blood-themed.",
  },

  // ── DOWNLOADER ──────────────────────────────────
  downloader: {
    youtube: true,
    tiktok: true,
    instagram: true,
    facebook: true,
    twitter: true,
    spotify: true,
    pinterest: true,
    mediafire: true,
    gdrive: true,
    quality: "high",
  },

  // ── EMOJIS ──────────────────────────────────────
  emojis: {
    blood: "🩸",
    fire: "🔥",
    skull: "💀",
    crown: "👑",
    check: "✅",
    cross: "❌",
    warning: "⚠️",
    star: "⭐",
    heart: "❤️",
    owner: "👑",
    bot: "🤖",
    menu: "📜",
    group: "👥",
    user: "👤",
    settings: "⚙️",
  },

  // ── MESSAGES ────────────────────────────────────
  messages: {
    success: "✅ Done! 🩸",
    error: "❌ Error! Try again.",
    ownerOnly: "❌ This command is for Owner only! 👑 Faceless Tech",
    adminOnly: "❌ This command is for Admins only!",
    groupOnly: "❌ This command only works in groups!",
    privateOnly: "❌ This command only works in DM!",
    botAdmin: "❌ Bot must be Admin to do this!",
    userAdmin: "❌ You must be Admin to do this!",
    needText: "❌ Please provide text! Example: .ai Hello",
    needReply: "❌ Please reply to a message!",
    needImage: "❌ Please reply to an image!",
    needVideo: "❌ Please reply to a video!",
    needAudio: "❌ Please reply to an audio!",
    needLink: "❌ Please provide a valid link!",
    loading: "⏳ Loading... BLOOD POISON working...",
    downloading: "📥 Downloading... Please wait",
    uploading: "📤 Uploading...",
    processing: "⚙️ Processing...",
    notFound: "❌ Not found!",
    banned: "🚫 You are banned from using BLOOD POISON",
    cooldown: "⏳ Wait a bit, too fast!",
  },

  // ── TIMEZONE / LOCALE ───────────────────────────
  timezone: "Africa/Lagos",
  locale: "en-NG",
  country: "Nigeria",
  currency: "NGN",
  dateFormat: "DD/MM/YYYY",
  timeFormat: "HH:mm:ss",

  // ── LOGGING ─────────────────────────────────────
  logging: {
    enabled: true,
    level: "info",
    logCommands: true,
    logGroups: true,
    logErrors: true,
    logFile: "./logs/blood-poison.log",
    console: true,
    colors: true,
  },

  // ── THEME ───────────────────────────────────────
  theme: {
    primary: "#ff0000",
    secondary: "#0a0000",
    background: "#0a0000",
    card: "#1a0000",
    border: "#ff0000",
    text: "#ffffff",
    accent: "#ff5555",
    success: "#00ff00",
    error: "#ff0000",
    warning: "#ffff00",
  },

  // ── LINKS ───────────────────────────────────────
  links: {
    repo: "https://github.com/facelesstech/BLOOD-POISON-BOT",
    channel: "https://whatsapp.com/channel/bloodpoison",
    group: "https://chat.whatsapp.com/bloodpoison",
    support: "https://wa.me/2348071569915",
    website: "https://facelesstech.com",
    youtube: "https://youtube.com/@facelesstech",
    tiktok: "https://tiktok.com/@facelesstech",
    instagram: "https://instagram.com/facelesstech",
  },

  // ── FEATURE FLAGS ───────────────────────────────
  features: {
    menu: true,
    ai: true,
    downloader: true,
    sticker: true,
    games: true,
    fun: true,
    imageStudio: true,
    converter: true,
    search: true,
    tools: true,
    reactions: true,
    protection: true,
    antidelete: true,
    welcome: true,
    autoBio: false,
    autoStatus: false,
  },

  // ── STICKER / MEDIA ─────────────────────────────
  sticker: {
    pack: "BLOOD POISON 🩸",
    author: "Faceless Tech",
    quality: 80,
    size: 512,
  },

  // ── MISC ────────────────────────────────────────
  autoRestart: true,
  restartTime: 86400000,
  maxMemory: "512MB",
  debug: false,
  testMode: false,
  beta: false,
  maintenance: false,
  maintenanceMessage: "🩸 BLOOD POISON is under maintenance. Back soon!",
    }
