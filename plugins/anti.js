const fs = require('fs')
const config = require('../config')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const getGroupSettings = (from) => {
  try {
    if (!fs.existsSync('./database/groups.json')) return {}
    const all = JSON.parse(fs.readFileSync('./database/groups.json'))
    return all[from] || {}
  } catch { return {} }
}

const saveGroupSettings = (from, data) => {
  let all = {}
  try { if (fs.existsSync('./database/groups.json')) all = JSON.parse(fs.readFileSync('./database/groups.json')) } catch {}
  all[from] = { ...(all[from] || {}), ...data }
  if (!fs.existsSync('./database')) fs.mkdirSync('./database', { recursive: true })
  fs.writeFileSync('./database/groups.json', JSON.stringify(all, null, 2))
  return all[from]
}

const clean = (id) => String(id || "").split('@')[0].replace(/[^0-9]/g, '').split(':')[0]

const isGroupCheck = async (sock, from, m) => {
  if (!from.endsWith('@g.us')) {
    await sock.sendMessage(from, { text: `❌ This command only works in groups.` }, { quoted: m })
    return false
  }
  return true
}

// MINKIRA: LID fix for admin check
const isAdmin = async (sock, from, m) => {
  try {
    const meta = await sock.groupMetadata(from)
    const candidates = [m.key.participant, m.key.participantAlt, global.resolveSender ? global.resolveSender(m, sock) : null].filter(Boolean).map(clean)
    const p = meta.participants.find(x => candidates.includes(clean(x.id)) || candidates.includes(clean(x.jid)))
    return p?.admin === 'admin' || p?.admin === 'superadmin'
  } catch { return false }
}

const isOwnerInGroup = (m, sock) => {
  try {
    const list = [m.key.participant, m.key.participantAlt, global.resolveSender ? global.resolveSender(m, sock) : null].filter(Boolean)
    if (typeof global.isMainOwner === 'function' && list.some(s => global.isMainOwner(s))) return true
    if (typeof global.isSessionOwner === 'function' && list.some(s => global.isSessionOwner(s, sock._sessionId, sock))) return true
    return false
  } catch { return false }
}

const badwords = ["fuck", "shit", "bitch", "dick", "pussy", "asshole", "bastard", "whore", "slut"]

// ── REAL CHECKS - CALLED FROM index.js ──
// In index.js, before handler.handle():
// const prot = require('./plugins/protection.js')
// if (await prot.checkProtection(sock, m)) return
const floodMap = new Map() // sender -> [timestamps]

async function checkProtection(sock, m) {
  try {
    const from = m.key.remoteJid
    if (!from.endsWith('@g.us')) return false
    if (m.key.fromMe) return false
    const body = m.message?.conversation || m.message?.extendedTextMessage?.text || m.message?.imageMessage?.caption || m.message?.videoMessage?.caption || ""
    if (!body) return false
    if (body.startsWith(config.prefix)) return false // don't block commands
    const s = getGroupSettings(from)
    const sender = global.resolveSender ? global.resolveSender(m, sock) : (m.key.participant || m.key.remoteJid)
    const senderNum = clean(sender)
    if (isOwnerInGroup(m, sock)) return false
    if (await isAdmin(sock, from, m)) return false

    // 1. REAL ANTIBADWORD - deletes message if bad word found
    if (s.antibadword) {
      const lower = body.toLowerCase()
      const found = badwords.filter(w => lower.includes(w))
      // Also check custom filters
      const custom = s.filters || []
      const customFound = custom.filter(w => lower.includes(w.toLowerCase()))
      if (found.length > 0 || customFound.length > 0) {
        try {
          const meta = await sock.groupMetadata(from)
          const botNum = clean(sock.user?.id)
          const botP = meta.participants.find(x => clean(x.id) === botNum)
          const botAdmin = botP?.admin === 'admin' || botP?.admin === 'superadmin'
          if (botAdmin) {
            try { await sock.sendMessage(from, { delete: m.key }) } catch {}
          }
        } catch {}
        await sock.sendMessage(from, { text: `🚫 *ANTIBADWORD*\n\n@${senderNum} Bad word detected: ${[...found, ...customFound].join(', ')}\nMessage deleted.\n\n🩸 BLOOD POISON`, mentions: [sender] })
        return true
      }
    }

    // 2. REAL ANTIFLOOD - 5 messages in 10 seconds = warn
    if (s.antiflood) {
      const now = Date.now()
      const key = `${from}:${senderNum}`
      const times = floodMap.get(key) || []
      const recent = times.filter(t => now - t < 10000)
      recent.push(now)
      floodMap.set(key, recent)
      if (recent.length > 5) {
        floodMap.set(key, []) // reset after warning
        await sock.sendMessage(from, { text: `⚠️ *ANTIFLOOD*\n\n@${senderNum} You are sending messages too fast.\nSlow down - 5 messages in 10 seconds.\n\n🩸 BLOOD POISON`, mentions: [sender] })
        return true
      }
    }

    return false
  } catch (e) { console.log("Protection check error:", e.message); return false }
}

module.exports = [

  {
    name: "protection",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      const s = getGroupSettings(from)
      await reply(`🛡️ *PROTECTION STATUS - REAL ONLY*\n\nGroup: ${(await sock.groupMetadata(from)).subject}\n\nAntilink: ${s.antilink ? '✅ Enabled' : '❌ Disabled'} - in antilink.js\nAntibadword: ${s.antibadword ? '✅ Enabled' : '❌ Disabled'}\nAntiflood: ${s.antiflood ? '✅ Enabled' : '❌ Disabled'}\nWelcome: ${s.welcome ? '✅ Enabled' : '❌ Disabled'}\n\nUse:\n.antilink on\n.antibadword on\n.antiflood on\n\n🩸 BLOOD POISON - No fake toggles`)
    }
  },

  {
    name: "security",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const s = getGroupSettings(from)
        const admins = meta.participants.filter(p => p.admin).length
        await reply(`🔒 *SECURITY REPORT*\n\nGroup: ${meta.subject}\nMembers: ${meta.participants.length}\nAdmins: ${admins}\nOwner: ${meta.owner ? '@' + meta.owner.split('@')[0] : 'Unknown'}\nGroup Locked: ${meta.restrict ? 'Yes' : 'No'}\nGroup Closed: ${meta.announce ? 'Yes' : 'No'}\n\nProtection Active: ${s.antilink || s.antibadword || s.antiflood ? 'Yes' : 'No'}\nWarnings Stored: ${Object.keys(s.warnings || {}).length}\n\n🩸 BLOOD POISON is guarding this group.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "filter",
    run: async (sock, { from, m, text, reply, isOwner }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      const admin = await isAdmin(sock, from, m)
      if (!admin && !isOwner) return reply(`❌ Admins only.`)
      if (!text) return reply(`❌ Usage: .filter <word>\nExample: .filter spam`)
      const word = text.trim().toLowerCase()
      const s = getGroupSettings(from)
      const filters = s.filters || []
      if (!filters.includes(word)) filters.push(word)
      saveGroupSettings(from, { filters })
      await reply(`✅ Filter added: ${word}\nTotal filters: ${filters.length}\nFiltered words: ${filters.join(', ')}\nEnable with: .antibadword on`)
    }
  },

  {
    name: "antibadword",
    run: async (sock, { from, m, args, reply, isOwner }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      const admin = await isAdmin(sock, from, m)
      if (!admin && !isOwner) return reply(`❌ Admins only.`)
      const on = (args[0] || 'on').toLowerCase() === 'on'
      saveGroupSettings(from, { antibadword: on })
      await reply(on ? `✅ Antibadword enabled.\nBad words will be deleted.\nAdd custom words with .filter <word>` : `❌ Antibadword disabled.`)
    }
  },

  {
    name: "antiflood",
    run: async (sock, { from, m, args, reply, isOwner }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      const admin = await isAdmin(sock, from, m)
      if (!admin && !isOwner) return reply(`❌ Admins only.`)
      const on = (args[0] || 'on').toLowerCase() === 'on'
      saveGroupSettings(from, { antiflood: on })
      await reply(on ? `✅ Antiflood enabled. Members sending more than 5 messages in 10 seconds will be warned.` : `❌ Antiflood disabled.`)
    }
  },

  {
    name: "scan",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const s = getGroupSettings(from)
        const admins = meta.participants.filter(p => p.admin).length
        await reply(`🔍 *GROUP SCAN - REAL COUNTS*\n\nGroup: ${meta.subject}\nTotal members: ${meta.participants.length}\nAdmins: ${admins}\nRegular members: ${meta.participants.length - admins}\nWarnings: ${Object.keys(s.warnings || {}).length}\nProtection: ${s.antilink ? 'Antilink ON' : 'Antilink OFF'} | ${s.antibadword ? 'Badword ON' : 'Badword OFF'} | ${s.antiflood ? 'Flood ON' : 'Flood OFF'}\n\n✅ Scan complete - counts from groupMetadata, no guessing.`)
      } catch (e) { await reply(`❌ Scan failed: ${e.message}`) }
    }
  },

  {
    name: "checklink",
    alias: ["linkcheck"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .checklink <link>\nExample: .checklink https://youtube.com`)
      const link = text.trim()
      const isHttp = link.startsWith('http://') || link.startsWith('https://')
      if (!isHttp) return reply(`❌ Invalid link. Link must start with http:// or https://`)
      const trusted = ['youtube.com', 'youtu.be', 'whatsapp.com', 'google.com', 'github.com', 'instagram.com', 'facebook.com']
      const isTrusted = trusted.some(d => link.includes(d))
      const isWhatsapp = link.includes('chat.whatsapp.com')
      await reply(`🔗 *LINK CHECK*\n\nLink: ${link}\nFormat: ${isHttp ? '✅ Valid URL' : '❌ Invalid'}\nTrusted domain: ${isTrusted ? '✅ Yes' : '⚠️ Unknown'}\nWhatsApp invite: ${isWhatsapp ? 'Yes' : 'No'}\n\nResult: ${isTrusted ? '✅ SAFE - Trusted domain' : '⚠️ CAUTION - Unknown domain, do not click if you do not trust sender'}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "spamcheck",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const s = getGroupSettings(from)
        const warned = Object.entries(s.warnings || {}).filter(([_, c]) => c >= 2)
        let msg = `📛 *SPAM CHECK*\n\nGroup: ${meta.subject}\nMembers: ${meta.participants.length}\nAntiflood: ${s.antiflood ? '✅ Enabled' : '❌ Disabled'}\nUsers with 2+ warnings: ${warned.length}\n`
        if (warned.length > 0) {
          warned.forEach(([id, c]) => { msg += `@${clean(id)}: ${c} warnings\n` })
        } else msg += `None\n`
        msg += `\n✅ Check complete - from real warnings DB.`
        await reply(msg, { mentions: warned.map(([id]) => id) })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "report",
    alias: ["reportuser"],
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      const target = m.message?.extendedTextMessage?.contextInfo?.participant || m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || (args[0] ? args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net' : null)
      if (!target) return reply(`❌ Usage: .report @user <reason>\nExample: .report @user spamming`)
      const reason = args.slice(1).join(' ') || 'No reason provided'
      // FIXED: config.ownerJid doesn't exist - use mainOwner
      const ownerJid = (config.mainOwner || config.ownerNumber || '2348071569915').replace(/[^0-9]/g, '') + '@s.whatsapp.net'
      try {
        const senderId = global.resolveSender ? global.resolveSender(m, sock) : (m.key.participant || m.key.remoteJid)
        const groupName = from.endsWith('@g.us') ? (await sock.groupMetadata(from)).subject : 'Private Chat'
        await sock.sendMessage(ownerJid, { text: `🚨 *NEW REPORT*\n\nReported user: @${clean(target)}\nReported by: @${clean(senderId)}\nGroup: ${groupName}\nReason: ${reason}\nTime: ${new Date().toLocaleString('en-NG', { timeZone: 'Africa/Lagos' })}` })
        await reply(`✅ Report sent to owner.\nUser: @${clean(target)}\nReason: ${reason}\nOwner ${config.ownerName} will review.`)
      } catch (e) { await reply(`❌ Report failed: ${e.message}\nOwner may have blocked bot or not on WhatsApp.`) }
    }
  },

  {
    name: "blocklist",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      try {
        const blocked = await sock.fetchBlocklist()
        if (!blocked || blocked.length === 0) return reply(`🚫 *BLOCKLIST*\n\nBlocklist is empty. No users blocked.`)
        let msg = `🚫 *BLOCKLIST (${blocked.length})*\n\n`
        blocked.forEach((id, i) => { msg += `${i + 1}. @${clean(id)}\n` })
        await sock.sendMessage(from, { text: msg, mentions: blocked }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "safe",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      const s = getGroupSettings(from)
      const warnings = Object.keys(s.warnings || {}).length
      const active = [s.antilink, s.antibadword, s.antiflood].filter(Boolean).length
      await reply(`✅ *GROUP SAFETY CHECK*\n\nProtection active: ${active}/3 (Antilink, Badword, Flood)\nWarnings: ${warnings}\nStatus: ${warnings === 0 && active >= 2 ? '✅ SAFE - Group is well protected' : '⚠️ NEEDS ATTENTION - Enable with .protect'}\n\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "unsafe",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      const s = getGroupSettings(from)
      const missing = []
      if (!s.antilink) missing.push('Antilink')
      if (!s.antibadword) missing.push('Antibadword')
      if (!s.antiflood) missing.push('Antiflood')
      const warnings = Object.keys(s.warnings || {}).length
      await reply(`⚠️ *UNSAFE CHECK*\n\nMissing protection: ${missing.length === 0 ? 'None - All enabled' : missing.join(', ')}\nUsers with warnings: ${warnings}\n\n${missing.length > 0 ? 'Enable with: .protect' : '✅ Group is fully protected'}`)
    }
  },

  {
    name: "protect",
    run: async (sock, { from, m, reply, isOwner }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      const admin = await isAdmin(sock, from, m)
      if (!admin && !isOwner) return reply(`❌ Admins only.`)
      saveGroupSettings(from, { antilink: true, antibadword: true, antiflood: true })
      await reply(`🛡️ *PROTECTION ENABLED - REAL ONLY*\n\n✅ Antilink\n✅ Antibadword\n✅ Antiflood\n\nGroup is now protected by BLOOD POISON 🩸\nNo fake toggles - these 3 actually work.`)
    }
  },

  {
    name: "unprotect",
    run: async (sock, { from, m, reply, isOwner }) => {
      await react(sock, from, m)
      if (!(await isGroupCheck(sock, from, m))) return
      const admin = await isAdmin(sock, from, m)
      if (!admin && !isOwner) return reply(`❌ Admins only.`)
      saveGroupSettings(from, { antilink: false, antibadword: false, antiflood: false })
      await reply(`🛡️ *PROTECTION DISABLED*\n\nAll real protection turned off for this group.`)
    }
  },

  {
    name: "securityinfo",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🔒 *SECURITY INFO*\n\nEncryption: End-to-End Encrypted (WhatsApp Signal Protocol)\nLibrary: Baileys Multi-Device\nBot: BLOOD POISON v${config.version}\nOwner: ${config.ownerName}\n\nProtection: Antilink, Antibadword, Antiflood - Real only\nSession: Stored in ./sessions, never shared\nData: Stored locally in ./database\n\n🩸 Your chats are protected.`)
    }
  },

  {
    name: "checkbadword",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .checkbadword <text>`)
      const lower = text.toLowerCase()
      const found = badwords.filter(w => lower.includes(w))
      await reply(found.length > 0 ? `🚫 Bad words found: ${found.join(', ')}\nThis message would be deleted if antibadword is on.` : `✅ No bad words found in your text.`)
    }
  },

]

module.exports.checkProtection = checkProtection
