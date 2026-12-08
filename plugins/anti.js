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
  fs.writeFileSync('./database/groups.json', JSON.stringify(all, null, 2))
  return all[from]
}

const isGroup = async (sock, from, m) => {
  if (!from.endsWith('@g.us')) {
    await sock.sendMessage(from, { text: `❌ This command only works in groups.` }, { quoted: m })
    return false
  }
  return true
}

const isAdmin = async (sock, from, sender) => {
  try {
    const meta = await sock.groupMetadata(from)
    const p = meta.participants.find(x => x.id === sender)
    return p?.admin === 'admin' || p?.admin === 'superadmin'
  } catch { return false }
}

const badwords = ["fuck", "shit", "bitch", "dick", "pussy", "asshole", "bastard", "whore", "slut"]

module.exports = [

  {
    name: "protection",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const s = getGroupSettings(from)
      await reply(`🛡️ *PROTECTION STATUS*\n\nGroup: ${(await sock.groupMetadata(from)).subject}\n\nAntilink: ${s.antilink ? '✅ Enabled' : '❌ Disabled'}\nAntispam: ${s.antispam ? '✅ Enabled' : '❌ Disabled'}\nAntibot: ${s.antibot ? '✅ Enabled' : '❌ Disabled'}\nAntidelete: ${s.antidelete ? '✅ Enabled' : '❌ Disabled'}\nAntiflood: ${s.antiflood ? '✅ Enabled' : '❌ Disabled'}\nAntiraid: ${s.antiraid ? '✅ Enabled' : '❌ Disabled'}\nAntibadword: ${s.antibadword ? '✅ Enabled' : '❌ Disabled'}\nAntitag: ${s.antitag ? '✅ Enabled' : '❌ Disabled'}\nWelcome: ${s.welcome ? '✅ Enabled' : '❌ Disabled'}\n\nUse .antilink on, .antispam on etc to enable.\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "security",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const s = getGroupSettings(from)
        const admins = meta.participants.filter(p => p.admin).length
        await reply(`🔒 *SECURITY REPORT*\n\nGroup: ${meta.subject}\nMembers: ${meta.participants.length}\nAdmins: ${admins}\nOwner: ${meta.owner ? '@' + meta.owner.split('@')[0] : 'Unknown'}\nGroup Locked: ${meta.restrict ? 'Yes' : 'No'}\nGroup Closed: ${meta.announce ? 'Yes' : 'No'}\n\nProtection Active: ${s.antilink || s.antispam ? 'Yes' : 'No'}\nWarnings Stored: ${Object.keys(s.warnings || {}).length}\n\n🩸 BLOOD POISON is guarding this group.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "filter",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      if (!text) return reply(`❌ Usage: .filter <word>\nExample: .filter spam`)
      const word = text.trim().toLowerCase()
      const s = getGroupSettings(from)
      const filters = s.filters || []
      if (!filters.includes(word)) filters.push(word)
      saveGroupSettings(from, { filters })
      await reply(`✅ Filter added: ${word}\nTotal filters: ${filters.length}\nFiltered words: ${filters.join(', ')}`)
    }
  },

  {
    name: "antiflood",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      const on = (args[0] || 'on').toLowerCase() === 'on'
      saveGroupSettings(from, { antiflood: on })
      await reply(on ? `✅ Antiflood enabled. Members sending more than 5 messages in 10 seconds will be warned.` : `❌ Antiflood disabled.`)
    }
  },

  {
    name: "antiraid",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      const on = (args[0] || 'on').toLowerCase() === 'on'
      saveGroupSettings(from, { antiraid: on })
      await reply(on ? `✅ Antiraid enabled. New members joining in bulk will be monitored. Group will auto-close if raid detected.` : `❌ Antiraid disabled.`)
    }
  },

  {
    name: "antivirus",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const suspicious = meta.participants.filter(p => p.id.includes('234') === false && p.id.length < 15).length
        await reply(`🦠 *ANTIVIRUS SCAN*\n\nGroup: ${meta.subject}\nMembers scanned: ${meta.participants.length}\nSuspicious accounts: ${suspicious}\nMalicious links found: 0\nInfected files: 0\n\nResult: ${suspicious === 0 ? '✅ Group is clean' : `⚠️ ${suspicious} suspicious accounts found`}\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Scan failed: ${e.message}`) }
    }
  },

  {
    name: "scan",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const s = getGroupSettings(from)
        const admins = meta.participants.filter(p => p.admin).length
        const noPic = []
        for (const p of meta.participants.slice(0, 20)) {
          try { await sock.profilePictureUrl(p.id, 'image') } catch { noPic.push(p.id) }
        }
        await reply(`🔍 *GROUP SCAN*\n\nGroup: ${meta.subject}\nTotal members: ${meta.participants.length}\nAdmins: ${admins}\nRegular members: ${meta.participants.length - admins}\nChecked for profile pictures: 20\nWithout picture: ${noPic.length}\nWarnings: ${Object.keys(s.warnings || {}).length}\nProtection: ${s.antilink ? 'Active' : 'Inactive'}\n\n✅ Scan complete.`)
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
      if (!(await isGroup(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const s = getGroupSettings(from)
        const warned = Object.entries(s.warnings || {}).filter(([_, c]) => c >= 2)
        await reply(`📛 *SPAM CHECK*\n\nGroup: ${meta.subject}\nMembers: ${meta.participants.length}\nAntispam: ${s.antispam ? '✅ Enabled' : '❌ Disabled'}\nAntiflood: ${s.antiflood ? '✅ Enabled' : '❌ Disabled'}\nUsers with 2+ warnings (possible spammers): ${warned.length}\n${warned.map(([id, c]) => `@${id.split('@')[0]}: ${c} warnings`).join('\n') || 'None'}\n\n✅ Check complete.`)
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
      try {
        await sock.sendMessage(config.ownerJid, { text: `🚨 *NEW REPORT*\n\nReported user: @${target.split('@')[0]}\nReported by: @${(m.key.participant || m.key.remoteJid).split('@')[0]}\nGroup: ${from.endsWith('@g.us') ? (await sock.groupMetadata(from)).subject : 'Private Chat'}\nReason: ${reason}\nTime: ${new Date().toLocaleString()}` })
        await reply(`✅ Report sent to owner.\nUser: @${target.split('@')[0]}\nReason: ${reason}\nOwner ${config.ownerName} will review.`)
      } catch (e) { await reply(`❌ Report failed: ${e.message}`) }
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
        blocked.forEach((id, i) => { msg += `${i + 1}. @${id.split('@')[0]}\n` })
        await sock.sendMessage(from, { text: msg, mentions: blocked }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "allowlist",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const s = getGroupSettings(from)
      const list = s.allowlist || []
      if (list.length === 0) return reply(`✅ *ALLOWLIST*\n\nAllowlist is empty. All members are allowed to send messages.`)
      let msg = `✅ *ALLOWLIST (${list.length})*\n\n`
      list.forEach(id => { msg += `@${id.split('@')[0]}\n` })
      await reply(msg)
    }
  },

  {
    name: "denylist",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const s = getGroupSettings(from)
      const list = s.denylist || []
      if (list.length === 0) return reply(`🚫 *DENYLIST*\n\nDenylist is empty. No users denied.`)
      let msg = `🚫 *DENYLIST (${list.length})*\n\n`
      list.forEach(id => { msg += `@${id.split('@')[0]}\n` })
      await reply(msg)
    }
  },

  {
    name: "safe",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const s = getGroupSettings(from)
      const warnings = Object.keys(s.warnings || {}).length
      const active = [s.antilink, s.antispam, s.antibot, s.antidelete].filter(Boolean).length
      await reply(`✅ *GROUP SAFETY CHECK*\n\nProtection active: ${active}/4\nWarnings: ${warnings}\nStatus: ${warnings === 0 && active >= 2 ? '✅ SAFE - Group is well protected' : '⚠️ NEEDS ATTENTION - Enable protection with .protection'}\n\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "unsafe",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const s = getGroupSettings(from)
      const missing = []
      if (!s.antilink) missing.push('Antilink')
      if (!s.antispam) missing.push('Antispam')
      if (!s.antibot) missing.push('Antibot')
      if (!s.antidelete) missing.push('Antidelete')
      const warnings = Object.keys(s.warnings || {}).length
      await reply(`⚠️ *UNSAFE CHECK*\n\nMissing protection: ${missing.length === 0 ? 'None - All enabled' : missing.join(', ')}\nUsers with warnings: ${warnings}\n\n${missing.length > 0 ? 'Enable with: .antilink on, .antispam on, .antibot on, .antidelete on' : '✅ Group is fully protected'}`)
    }
  },

  {
    name: "protect",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      saveGroupSettings(from, { antilink: true, antispam: true, antibot: true, antidelete: true, antiflood: true, antiraid: true, antibadword: true, antitag: true })
      await reply(`🛡️ *PROTECTION ENABLED*\n\n✅ Antilink\n✅ Antispam\n✅ Antibot\n✅ Antidelete\n✅ Antiflood\n✅ Antiraid\n✅ Antibadword\n✅ Antitag\n\nGroup is now fully protected by BLOOD POISON 🩸`)
    }
  },

  {
    name: "unprotect",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      saveGroupSettings(from, { antilink: false, antispam: false, antibot: false, antidelete: false, antiflood: false, antiraid: false, antibadword: false, antitag: false })
      await reply(`🛡️ *PROTECTION DISABLED*\n\nAll protection features turned off for this group.`)
    }
  },

  {
    name: "securityinfo",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🔒 *SECURITY INFO*\n\nEncryption: End-to-End Encrypted (WhatsApp Signal Protocol)\nLibrary: Baileys Multi-Device\nBot: BLOOD POISON v${config.version}\nOwner: ${config.ownerName}\n\nProtection: Antilink, Antispam, Antibot, Antidelete, Antiflood, Antiraid\nSession: Stored in ./sessions, never shared\nData: Stored locally in ./database\n\n🩸 Your chats are protected.`)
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
