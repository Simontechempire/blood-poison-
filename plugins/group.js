const config = require('../config')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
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

const isBotAdmin = async (sock, from) => {
  try {
    const meta = await sock.groupMetadata(from)
    const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net'
    const p = meta.participants.find(x => x.id === botId || x.id.includes(sock.user.id.split(':')[0]))
    return p?.admin === 'admin' || p?.admin === 'superadmin'
  } catch { return false }
}

const getTarget = (m, args) => {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.participant
  if (quoted) return quoted
  const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
  if (mentioned) return mentioned
  if (args[0]) {
    const num = args[0].replace(/[^0-9]/g, '')
    if (num) return num + '@s.whatsapp.net'
  }
  return null
}

const checkPerm = async (sock, from, m) => {
  if (!(await isGroup(sock, from, m))) return false
  const sender = m.key.participant || m.key.remoteJid
  if (!(await isAdmin(sock, from, sender))) {
    await sock.sendMessage(from, { text: `❌ You must be an Admin to use this command.` }, { quoted: m })
    return false
  }
  if (!(await isBotAdmin(sock, from))) {
    await sock.sendMessage(from, { text: `❌ Bot must be Admin to perform this action.` }, { quoted: m })
    return false
  }
  return true
}

module.exports = [
  {
    name: "kick",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .kick @user or reply to message`)
      try {
        await sock.groupParticipantsUpdate(from, [target], 'remove')
        await reply(`✅ Kicked: @${target.split('@')[0]}`)
      } catch (e) { await reply(`❌ Kick failed: ${e.message}`) }
    }
  },
  {
    name: "add",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const num = args[0]?.replace(/[^0-9]/g, '')
      if (!num) return reply(`❌ Usage: .add 2348012345678`)
      try {
        const res = await sock.groupParticipantsUpdate(from, [num + '@s.whatsapp.net'], 'add')
        await reply(`✅ Added: +${num}`)
      } catch (e) { await reply(`❌ Add failed: ${e.message}`) }
    }
  },
  {
    name: "promote",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .promote @user`)
      try { await sock.groupParticipantsUpdate(from, [target], 'promote'); await reply(`✅ Promoted to Admin: @${target.split('@')[0]}`) } catch (e) { await reply(`❌ Promote failed: ${e.message}`) }
    }
  },
  {
    name: "demote",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .demote @user`)
      try { await sock.groupParticipantsUpdate(from, [target], 'demote'); await reply(`✅ Demoted: @${target.split('@')[0]}`) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "tagall",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      try {
        const meta = await sock.groupMetadata(from)
        const mentions = meta.participants.map(p => p.id)
        let msg = `📢 *TAG ALL*\n\n${text || 'Attention everyone'}\n\n`
        mentions.forEach((id, i) => { msg += `@${id.split('@')[0]} ` })
        msg += `\n\n🩸 BLOOD POISON`
        await sock.sendMessage(from, { text: msg, mentions }, { quoted: m })
      } catch (e) { await reply(`❌ Tagall failed: ${e.message}`) }
    }
  },
  {
    name: "hidetag",
    alias: ["htag"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const sender = m.key.participant || m.key.remoteJid
      if (!(await isAdmin(sock, from, sender))) return reply(`❌ Admins only.`)
      try {
        const meta = await sock.groupMetadata(from)
        const mentions = meta.participants.map(p => p.id)
        await sock.sendMessage(from, { text: text || `🩸 Hidden tag from admin`, mentions }, { quoted: m })
      } catch (e) { await reply(`❌ Hidetag failed: ${e.message}`) }
    }
  },
  {
    name: "tagadmin",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const admins = meta.participants.filter(p => p.admin).map(p => p.id)
        let msg = `👑 *TAG ADMINS*\n\n${text || 'Admins needed'}\n\n`
        admins.forEach(id => { msg += `@${id.split('@')[0]} ` })
        await sock.sendMessage(from, { text: msg, mentions: admins }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "tagmember",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const members = meta.participants.filter(p => !p.admin).map(p => p.id)
        let msg = `👥 *TAG MEMBERS*\n\n${text || 'Members'}\n\n`
        members.forEach(id => { msg += `@${id.split('@')[0]} ` })
        await sock.sendMessage(from, { text: msg, mentions: members }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "groupinfo",
    alias: ["ginfo"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const admins = meta.participants.filter(p => p.admin).length
        const owner = meta.owner ? `@${meta.owner.split('@')[0]}` : 'Unknown'
        let pp = null
        try { pp = await sock.profilePictureUrl(from, 'image') } catch {}
        const text = `👥 *GROUP INFO*\n\nName: ${meta.subject}\nID: ${meta.id}\nOwner: ${owner}\nMembers: ${meta.participants.length}\nAdmins: ${admins}\nCreated: ${new Date(meta.creation * 1000).toDateString()}\nDescription: ${meta.desc || 'No description'}\nAnnounce: ${meta.announce ? 'Closed' : 'Open'}\nRestrict: ${meta.restrict ? 'Locked' : 'Unlocked'}`
        if (pp) await sock.sendMessage(from, { image: { url: pp }, caption: text }, { quoted: m })
        else await reply(text)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "groupsettings",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        await reply(`⚙️ *GROUP SETTINGS*\n\nName: ${meta.subject}\nAnnounce (Closed): ${meta.announce ? 'Yes' : 'No'}\nRestrict (Locked): ${meta.restrict ? 'Yes' : 'No'}\nMembers: ${meta.participants.length}\nEphemeral: ${meta.ephemeralDuration || 'Off'}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "grouplink",
    alias: ["link", "invitelink"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const code = await sock.groupInviteCode(from)
        await reply(`🔗 *GROUP LINK*\n\nhttps://chat.whatsapp.com/${code}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "revoke",
    alias: ["revokelink"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      try {
        const code = await sock.groupRevokeInvite(from)
        await reply(`✅ Link revoked.\nNew link: https://chat.whatsapp.com/${code}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "invite",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const num = args[0]?.replace(/[^0-9]/g, '')
      if (!num) return reply(`❌ Usage: .invite 2348012345678`)
      try {
        const code = await sock.groupInviteCode(from)
        await sock.sendMessage(num + '@s.whatsapp.net', { text: `🔗 You are invited to join a group by admin.\nhttps://chat.whatsapp.com/${code}` })
        await reply(`✅ Invite sent to +${num}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "accept",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      try {
        const reqs = await sock.groupRequestParticipantsList(from)
        if (!reqs || reqs.length === 0) return reply(`📭 No pending join requests.`)
        for (const r of reqs) { await sock.groupRequestParticipantsUpdate(from, [r.jid], 'approve') }
        await reply(`✅ Approved ${reqs.length} join requests.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "reject",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      try {
        const reqs = await sock.groupRequestParticipantsList(from)
        if (!reqs || reqs.length === 0) return reply(`📭 No pending join requests.`)
        for (const r of reqs) { await sock.groupRequestParticipantsUpdate(from, [r.jid], 'reject') }
        await reply(`✅ Rejected ${reqs.length} join requests.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "warn",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .warn @user`)
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = { warnings: {} }
        if (!groups[from].warnings) groups[from].warnings = {}
        groups[from].warnings[target] = (groups[from].warnings[target] || 0) + 1
        const count = groups[from].warnings[target]
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        if (count >= 3) {
          await sock.groupParticipantsUpdate(from, [target], 'remove')
          delete groups[from].warnings[target]
          fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
          await reply(`🚨 @${target.split('@')[0]} reached 3 warnings and was kicked.`)
        } else {
          await reply(`⚠️ Warned @${target.split('@')[0]}\nWarnings: ${count}/3`)
        }
      } catch (e) { await reply(`❌ Warn failed: ${e.message}`) }
    }
  },
  {
    name: "unwarn",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .unwarn @user`)
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (groups[from]?.warnings?.[target]) delete groups[from].warnings[target]
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(`✅ Warnings cleared for @${target.split('@')[0]}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "warnings",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        const warns = groups[from]?.warnings || {}
        const entries = Object.entries(warns)
        if (entries.length === 0) return reply(`✅ No warnings in this group.`)
        let msg = `⚠️ *WARNINGS*\n\n`
        entries.forEach(([id, count]) => { msg += `@${id.split('@')[0]}: ${count}/3\n` })
        await reply(msg)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "resetwarn",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (groups[from]) groups[from].warnings = {}
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(`✅ All warnings reset.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "admins",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const meta = await sock.groupMetadata(from)
        const admins = meta.participants.filter(p => p.admin)
        let msg = `👑 *ADMINS (${admins.length})*\n\n`
        admins.forEach(p => { msg += `@${p.id.split('@')[0]} - ${p.admin}\n` })
        await sock.sendMessage(from, { text: msg, mentions: admins.map(p => p.id) }, { quoted: m })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "open",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      try { await sock.groupSettingUpdate(from, 'not_announcement'); await reply(`🔓 Group opened. Everyone can send messages.`) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "close",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      try { await sock.groupSettingUpdate(from, 'announcement'); await reply(`🔒 Group closed. Only admins can send messages.`) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "lock",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      try { await sock.groupSettingUpdate(from, 'locked'); await reply(`🔒 Group locked. Only admins can edit info.`) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "unlock",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      try { await sock.groupSettingUpdate(from, 'unlocked'); await reply(`🔓 Group unlocked.`) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "mute",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const mins = parseInt(args[0]) || 60
      try { await sock.groupSettingUpdate(from, 'announcement'); await reply(`🔇 Group muted for ${mins} minutes.`) ; setTimeout(async () => { try { await sock.groupSettingUpdate(from, 'not_announcement') } catch {} }, mins * 60 * 1000) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "unmute",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      try { await sock.groupSettingUpdate(from, 'not_announcement'); await reply(`🔊 Group unmuted.`) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "antilink",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const mode = (args[0] || 'on').toLowerCase()
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].antilink = mode === 'on' || mode === 'enable' || mode === '1'
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(groups[from].antilink ? `✅ Antilink enabled. Links will be deleted.` : `❌ Antilink disabled.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "antitag",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const mode = (args[0] || 'on').toLowerCase()
      const on = mode === 'on'
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].antitag = on
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(on ? `✅ Antitag enabled.` : `❌ Antitag disabled.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "antispam",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const on = (args[0] || 'on').toLowerCase() === 'on'
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].antispam = on
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(on ? `✅ Antispam enabled.` : `❌ Antispam disabled.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "antibadword",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const on = (args[0] || 'on').toLowerCase() === 'on'
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].antibadword = on
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(on ? `✅ Antibadword enabled.` : `❌ Antibadword disabled.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "antibot",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const on = (args[0] || 'on').toLowerCase() === 'on'
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].antibot = on
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(on ? `✅ Antibot enabled.` : `❌ Antibot disabled.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "antidelete",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const on = (args[0] || 'on').toLowerCase() === 'on'
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].antidelete = on
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(on ? `✅ Antidelete enabled. Deleted messages will be recovered.` : `❌ Antidelete disabled.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "welcome",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const on = (args[0] || 'on').toLowerCase() === 'on'
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].welcome = on
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(on ? `✅ Welcome enabled.` : `❌ Welcome disabled.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "goodbye",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const on = (args[0] || 'on').toLowerCase() === 'on'
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].goodbye = on
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(on ? `✅ Goodbye enabled.` : `❌ Goodbye disabled.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "setwelcome",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      if (!text) return reply(`❌ Usage: .setwelcome <message>\nUse @user for mention, @group for group name.`)
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].welcomeMsg = text
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(`✅ Welcome message set to:\n${text}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "setgoodbye",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      if (!text) return reply(`❌ Usage: .setgoodbye <message>`)
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].goodbyeMsg = text
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(`✅ Goodbye message set to:\n${text}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "setdesc",
    alias: ["setdescription"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      if (!text) return reply(`❌ Usage: .setdesc <new description>`)
      try { await sock.groupUpdateDescription(from, text); await reply(`✅ Group description updated.`) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "setsubject",
    alias: ["setname", "setgroupname"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      if (!text) return reply(`❌ Usage: .setsubject <new group name>`)
      try { await sock.groupUpdateSubject(from, text); await reply(`✅ Group name changed to: ${text}`) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "setrules",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      if (!text) return reply(`❌ Usage: .setrules <rules>`)
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = {}
        groups[from].rules = text
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(`✅ Group rules set to:\n${text}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "rules",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        const fs = require('fs')
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        const rules = groups[from]?.rules
        if (!rules) return reply(`📜 No rules set. Admins: .setrules <rules>`)
        await reply(`📜 *GROUP RULES*\n\n${rules}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "setgrouppp",
    alias: ["setgrouppic"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const imgMsg = quoted?.imageMessage || m.message?.imageMessage
      if (!imgMsg) return reply(`❌ Reply to an image with .setgrouppp`)
      try {
        const stream = await sock.downloadMediaMessage({ message: { imageMessage: imgMsg }, key: m.key })
        const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
        await sock.updateProfilePicture(from, buffer)
        await reply(`✅ Group picture updated.`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  }
]
