const fs = require('fs')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const getSettings = (from) => {
  try {
    if (!fs.existsSync('./database/groups.json')) return {}
    const all = JSON.parse(fs.readFileSync('./database/groups.json'))
    return all[from] || {}
  } catch { return {} }
}

const saveSettings = (from, data) => {
  let all = {}
  try { if (fs.existsSync('./database/groups.json')) all = JSON.parse(fs.readFileSync('./database/groups.json')) } catch {}
  all[from] = { ...(all[from] || {}), ...data }
  fs.writeFileSync('./database/groups.json', JSON.stringify(all, null, 2))
  return all[from]
}

const isAdmin = async (sock, from, sender) => {
  try {
    const meta = await sock.groupMetadata(from)
    const p = meta.participants.find(x => x.id === sender)
    return p?.admin === 'admin' || p?.admin === 'superadmin'
  } catch { return false }
}

const isBotAdmin = async (sock, from) => {
  try {
    const meta = await sock.groupMetadata(from)
    const botId = sock.user.id.split(':')[0]
    const p = meta.participants.find(x => x.id.includes(botId))
    return p?.admin === 'admin' || p?.admin === 'superadmin'
  } catch { return false }
}

const linkRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|chat\.whatsapp\.com\/[A-Za-z0-9]+|t\.me\/[^\s]+|discord\.gg\/[^\s]+|instagram\.com\/[^\s]+|youtube\.com\/[^\s]+|youtu\.be\/[^\s]+|tiktok\.com\/[^\s]+|facebook\.com\/[^\s]+|twitter\.com\/[^\s]+|x\.com\/[^\s]+)/i

const defaultWhitelist = ["youtube.com", "youtu.be", "whatsapp.com", "google.com"]

function containsLink(text) {
  if (!text) return false
  return linkRegex.test(text)
}

function extractLink(text) {
  const match = text.match(linkRegex)
  return match ? match[0] : null
}

function isWhitelisted(link, whitelist) {
  if (!link) return false
  return whitelist.some(d => link.toLowerCase().includes(d.toLowerCase()))
}

// ── THIS FUNCTION IS CALLED FROM index.js FOR EVERY MESSAGE ──
// Put this in index.js inside messages.upsert before handle():
// const { checkAntilink } = require('./plugins/antilink.js')
// const blocked = await checkAntilink(sock, m)
// if (blocked) continue
async function checkAntilink(sock, m) {
  try {
    const from = m.key.remoteJid
    if (!from.endsWith('@g.us')) return false
    if (m.key.fromMe) return false

    const settings = getSettings(from)
    if (!settings.antilink) return false

    const sender = m.key.participant || m.key.remoteJid
    if (await isAdmin(sock, from, sender)) return false

    const body = m.message?.conversation || m.message?.extendedTextMessage?.text || m.message?.imageMessage?.caption || m.message?.videoMessage?.caption || ""
    if (!containsLink(body)) return false

    const link = extractLink(body)
    const whitelist = settings.antilinkWhitelist || defaultWhitelist
    if (isWhitelisted(link, whitelist)) return false

    // Delete the link message
    if (await isBotAdmin(sock, from)) {
      try { await sock.sendMessage(from, { delete: m.key }) } catch {}
    }

    const action = settings.antilinkAction || 'warn'

    // Add warning
    let all = {}
    try { if (fs.existsSync('./database/groups.json')) all = JSON.parse(fs.readFileSync('./database/groups.json')) } catch {}
    if (!all[from]) all[from] = {}
    if (!all[from].warnings) all[from].warnings = {}
    all[from].warnings[sender] = (all[from].warnings[sender] || 0) + 1
    const count = all[from].warnings[sender]
    fs.writeFileSync('./database/groups.json', JSON.stringify(all, null, 2))

    if (action === 'kick' || count >= 3) {
      try {
        await sock.groupParticipantsUpdate(from, [sender], 'remove')
        delete all[from].warnings[sender]
        fs.writeFileSync('./database/groups.json', JSON.stringify(all, null, 2))
        await sock.sendMessage(from, { text: `🚫 *ANTILINK*\n\n@${sender.split('@')[0]} sent a link and was kicked.\nLink: ${link}\nWarnings: ${count}/3\n\n🩸 BLOOD POISON`, mentions: [sender] })
      } catch {
        await sock.sendMessage(from, { text: `⚠️ @${sender.split('@')[0]} sent a link but bot could not kick. Make bot admin.`, mentions: [sender] })
      }
      return true
    }

    await sock.sendMessage(from, { text: `⚠️ *ANTILINK*\n\n@${sender.split('@')[0]} Links are not allowed here.\nLink deleted: ${link}\nWarning: ${count}/3\nNext warning at 3 = Kick.\n\n🩸 BLOOD POISON`, mentions: [sender] })
    return true

  } catch (e) {
    console.log("Antilink check error:", e.message)
    return false
  }
}

module.exports = [

  {
    name: "antilink",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!from.endsWith('@g.us')) return reply(`❌ This command only works in groups.`)
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      const mode = (args[0] || 'on').toLowerCase()
      const on = mode === 'on' || mode === 'enable' || mode === '1'
      saveSettings(from, { antilink: on })
      await reply(on ? `✅ Antilink enabled.\n\n• Links will be deleted automatically\n• Sender gets warning\n• 3 warnings = Kick\n• Admins are exempt\n• Whitelisted domains still allowed\n\n🩸 BLOOD POISON` : `❌ Antilink disabled.\nMembers can now send links.`)
    }
  },

  {
    name: "antilinkaction",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!from.endsWith('@g.us')) return reply(`❌ This command only works in groups.`)
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      const action = (args[0] || '').toLowerCase()
      if (!['warn', 'kick', 'delete'].includes(action)) return reply(`❌ Usage: .antilinkaction <warn/kick/delete>\n\n• warn = Delete + Warn, kick at 3 warnings\n• kick = Delete + Kick immediately\n• delete = Delete only, no warning`)
      saveSettings(from, { antilinkAction: action })
      await reply(`✅ Antilink action set to: ${action}`)
    }
  },

  {
    name: "antilinkwhitelist",
    alias: ["linkwhitelist"],
    run: async (sock, { from, m, args, text, reply }) => {
      await react(sock, from, m)
      if (!from.endsWith('@g.us')) return reply(`❌ This command only works in groups.`)
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      const settings = getSettings(from)
      const list = settings.antilinkWhitelist || [...defaultWhitelist]
      if (!text) {
        return reply(`✅ *ANTILINK WHITELIST*\n\nAllowed domains:\n${list.map(d => `• ${d}`).join('\n')}\n\nUsage: .antilinkwhitelist add youtube.com\nUsage: .antilinkwhitelist remove youtube.com`)
      }
      const sub = (args[0] || '').toLowerCase()
      const domain = (args[1] || '').toLowerCase().replace('https://', '').replace('http://', '').replace('www.', '')
      if (sub === 'add' && domain) {
        if (!list.includes(domain)) list.push(domain)
        saveSettings(from, { antilinkWhitelist: list })
        return reply(`✅ Added to whitelist: ${domain}\nCurrent whitelist: ${list.join(', ')}`)
      }
      if (sub === 'remove' && domain) {
        const filtered = list.filter(d => d !== domain)
        saveSettings(from, { antilinkWhitelist: filtered })
        return reply(`✅ Removed from whitelist: ${domain}\nCurrent whitelist: ${filtered.join(', ')}`)
      }
      return reply(`❌ Usage: .antilinkwhitelist add <domain> or .antilinkwhitelist remove <domain>`)
    }
  },

  {
    name: "antilinkstatus",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!from.endsWith('@g.us')) return reply(`❌ This command only works in groups.`)
      const settings = getSettings(from)
      const whitelist = settings.antilinkWhitelist || defaultWhitelist
      const warnings = settings.warnings || {}
      const warnedCount = Object.keys(warnings).length
      await reply(`🔗 *ANTILINK STATUS*\n\nEnabled: ${settings.antilink ? '✅ Yes' : '❌ No'}\nAction: ${settings.antilinkAction || 'warn'}\nWhitelist: ${whitelist.join(', ')}\nUsers warned for links: ${warnedCount}\n\nAdmins exempt: Yes\nBot admin required: Yes\n\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "allowlink",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!from.endsWith('@g.us')) return reply(`❌ This command only works in groups.`)
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      const target = m.message?.extendedTextMessage?.contextInfo?.participant || m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || (args[0] ? args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net' : null)
      if (!target) return reply(`❌ Usage: .allowlink @user`)
      const settings = getSettings(from)
      const allowed = settings.antilinkAllowedUsers || []
      if (!allowed.includes(target)) allowed.push(target)
      saveSettings(from, { antilinkAllowedUsers: allowed })
      await reply(`✅ @${target.split('@')[0]} can now send links. Antilink will ignore this user.`)
    }
  },

]

// Export helper for index.js
module.exports.checkAntilink = checkAntilink
module.exports.containsLink = containsLink
module.exports.extractLink = extractLink
