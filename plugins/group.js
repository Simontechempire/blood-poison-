const config = require('../config')
const fs = require('fs')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const clean = (id) => String(id || "").split('@')[0].replace(/[^0-9]/g, '').split(':')[0]

const isGroup = async (sock, from, m) => {
  if (!from.endsWith('@g.us')) {
    await sock.sendMessage(from, { text: `❌ This command only works in groups.` }, { quoted: m })
    return false
  }
  return true
}

// ── BEST: JID + LID ADMIN CHECK ──
// Checks participant.id, participant.jid, participant.lid, participantAlt, resolved sender
// Compares by CLEAN NUMBER so @lid vs @s.whatsapp.net vs :12 suffix don't break it
const isAdmin = async (sock, from, m) => {
  try {
    const meta = await sock.groupMetadata(from)
    const candidates = [
      m.key.participant,
      m.key.participantAlt,
      global.resolveSender ? global.resolveSender(m, sock) : null,
      m.key.remoteJid
    ].filter(Boolean).map(clean)
    // Also check mapped JID from LID
    if (sock._lidToJid) {
      for (const c of [...candidates]) {
        const mapped = sock._lidToJid.get(c + '@lid') || sock._lidToJid.get(c + '@s.whatsapp.net')
        if (mapped) candidates.push(clean(mapped))
      }
    }
    const p = meta.participants.find(x => {
      const ids = [x.id, x.jid, x.lid].filter(Boolean).map(clean)
      return ids.some(id => candidates.includes(id))
    })
    return p?.admin === 'admin' || p?.admin === 'superadmin'
  } catch { return false }
}

// ── BEST: BOT ADMIN CHECK - JID + LID ──
const getBotIds = (sock) => {
  const ids = []
  if (sock.user?.id) ids.push(sock.user.id)
  if (sock.user?.lid) ids.push(sock.user.lid)
  if (sock._ownerLid) ids.push(sock._ownerLid)
  if (sock._sessionId) ids.push(sock._sessionId)
  // If bot's LID is in map, add its JID too
  if (sock._lidToJid) {
    for (const [lid, jid] of sock._lidToJid.entries()) {
      if (ids.includes(lid)) ids.push(jid)
      if (ids.includes(jid)) ids.push(lid)
    }
  }
  return [...new Set(ids.map(clean))].filter(Boolean)
}

const isBotAdmin = async (sock, from) => {
  try {
    const meta = await sock.groupMetadata(from)
    const botNums = getBotIds(sock)
    // Debug in console so you can SEE why it fails
    // console.log(`[BOT ADMIN CHECK] BotNums: ${botNums} | Participants: ${meta.participants.map(p => p.id + ':' + p.admin).join(', ')}`)
    const p = meta.participants.find(x => {
      const ids = [x.id, x.jid, x.lid].filter(Boolean).map(clean)
      return ids.some(id => botNums.includes(id))
    })
    if (!p) return { isAdmin: false, found: false, botNums }
    return { isAdmin: p?.admin === 'admin' || p?.admin === 'superadmin', found: true, botNums, botEntry: p }
  } catch (e) { return { isAdmin: false, found: false, error: e.message } }
}

const getTarget = (m, args) => {
  // Returns FULL JID/LID as sent by WhatsApp - do NOT convert to @s.whatsapp.net blindly
  // groupParticipantsUpdate works with LID too
  const ctx = m.message?.extendedTextMessage?.contextInfo
  if (ctx?.participant) return ctx.participant
  if (ctx?.mentionedJid?.[0]) return ctx.mentionedJid[0]
  if (args[0]) {
    const num = args[0].replace(/[^0-9]/g, '')
    if (num) return num + '@s.whatsapp.net'
  }
  return null
}

const checkPerm = async (sock, from, m) => {
  if (!(await isGroup(sock, from, m))) return false
  const admin = await isAdmin(sock, from, m)
  if (!admin) {
    // Also allow Owner (Main + Bot Owner) even if not group admin
    const isOwner = (() => {
      try {
        const list = [m.key.participant, m.key.participantAlt, global.resolveSender ? global.resolveSender(m, sock) : null].filter(Boolean)
        if (typeof global.isMainOwner === 'function' && list.some(s => global.isMainOwner(s))) return true
        if (typeof global.isSessionOwner === 'function' && list.some(s => global.isSessionOwner(s, sock._sessionId, sock))) return true
        return false
      } catch { return false }
    })()
    if (!isOwner) {
      await sock.sendMessage(from, { text: `❌ You must be an Admin to use this command.` }, { quoted: m })
      return false
    }
  }
  const botCheck = await isBotAdmin(sock, from)
  if (!botCheck.isAdmin) {
    if (!botCheck.found) {
      await sock.sendMessage(from, { text: `❌ Bot is NOT in group participants list.\nBot numbers checked: ${botCheck.botNums.join(', ')}\n\nFix: Remove bot and re-add it, then make it admin.\nThis happens when bot's LID changed.\n🩸 BLOOD POISON` }, { quoted: m })
    } else {
      await sock.sendMessage(from, { text: `❌ Bot must be Admin to perform this action.\n\nBot is in group but NOT admin.\n👉 Ask a group admin to make BLOOD POISON an admin.\n\nBot entry: ${botCheck.botEntry?.id} - ${botCheck.botEntry?.admin || 'member'}\n🩸 BLOOD POISON` }, { quoted: m })
    }
    return false
  }
  return true
}

// Check bot admin only - for commands that don't need user admin (like .grouplink)
const checkBotAdminOnly = async (sock, from, m) => {
  if (!(await isGroup(sock, from, m))) return false
  const botCheck = await isBotAdmin(sock, from)
  if (!botCheck.isAdmin) {
    await sock.sendMessage(from, { text: `❌ Bot must be Admin to perform this action.\nMake BLOOD POISON an admin first.` }, { quoted: m })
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
      // Don't kick bot itself or owner
      if (getBotIds(sock).includes(clean(target))) return reply(`❌ Cannot kick bot itself.`)
      try {
        await sock.groupParticipantsUpdate(from, [target], 'remove')
        await reply(`✅ Kicked: @${clean(target)}`, { mentions: [target] })
      } catch (e) { await reply(`❌ Kick failed: ${e.message}\nMake sure bot is admin and target is not admin.`) }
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
      } catch (e) { await reply(`❌ Add failed: ${e.message}\nUser may have privacy settings blocking adds. Use .invite instead.`) }
    }
  },
  {
    name: "promote",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .promote @user`)
      try { await sock.groupParticipantsUpdate(from, [target], 'promote'); await reply(`✅ Promoted to Admin: @${clean(target)}`, { mentions: [target] }) } catch (e) { await reply(`❌ Promote failed: ${e.message}`) }
    }
  },
  {
    name: "demote",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const target = getTarget(m, args)
      if (!target) return reply(`❌ Usage: .demote @user`)
      try { await sock.groupParticipantsUpdate(from, [target], 'demote'); await reply(`✅ Demoted: @${clean(target)}`, { mentions: [target] }) } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "tagall",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const admin = await isAdmin(sock, from, m)
      if (!admin) return reply(`❌ Admins only.`)
      try {
        const meta = await sock.groupMetadata(from)
        const mentions = meta.participants.map(p => p.id)
        let msg = `📢 *TAG ALL*\n\n${text || 'Attention everyone'}\n\n`
        mentions.forEach((id) => { msg += `@${clean(id)} ` })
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
      const admin = await isAdmin(sock, from, m)
      if (!admin) return reply(`❌ Admins only.`)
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
        admins.forEach(id => { msg += `@${clean(id)} ` })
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
        members.forEach(id => { msg += `@${clean(id)} ` })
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
        const owner = meta.owner ? `@${clean(meta.owner)}` : 'Unknown'
        let pp = null
        try { pp = await sock.profilePictureUrl(from, 'image') } catch {}
        const botCheck = await isBotAdmin(sock, from)
        const text = `👥 *GROUP INFO*\n\nName: ${meta.subject}\nID: ${meta.id}\nOwner: ${owner}\nMembers: ${meta.participants.length}\nAdmins: ${admins}\nBot Admin: ${botCheck.isAdmin ? '✅ Yes' : '❌ No - Make bot admin'}\nCreated: ${new Date(meta.creation * 1000).toDateString()}\nDescription: ${meta.desc || 'No description'}\nAnnounce: ${meta.announce ? 'Closed' : 'Open'}\nRestrict: ${meta.restrict ? 'Locked' : 'Unlocked'}`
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
      // grouplink needs bot admin in WhatsApp
      if (!(await checkBotAdminOnly(sock, from, m))) return
      try {
        const code = await sock.groupInviteCode(from)
        await reply(`🔗 *GROUP LINK*\n\nhttps://chat.whatsapp.com/${code}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}\nBot must be admin to get invite code.`) }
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
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        if (!groups[from]) groups[from] = { warnings: {} }
        if (!groups[from].warnings) groups[from].warnings = {}
        // Use clean number as key so LID/JID don't create duplicate warnings
        const key = clean(target) + '@s.whatsapp.net'
        groups[from].warnings[key] = (groups[from].warnings[key] || 0) + 1
        const count = groups[from].warnings[key]
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        if (count >= 3) {
          await sock.groupParticipantsUpdate(from, [target], 'remove')
          delete groups[from].warnings[key]
          fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
          await reply(`🚨 @${clean(target)} reached 3 warnings and was kicked.`, { mentions: [target] })
        } else {
          await reply(`⚠️ Warned @${clean(target)}\nWarnings: ${count}/3`, { mentions: [target] })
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
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        const key = clean(target) + '@s.whatsapp.net'
        if (groups[from]?.warnings?.[key]) delete groups[from].warnings[key]
        // Also delete old LID key if exists
        if (groups[from]?.warnings?.[target]) delete groups[from].warnings[target]
        fs.writeFileSync('./database/groups.json', JSON.stringify(groups, null, 2))
        await reply(`✅ Warnings cleared for @${clean(target)}`, { mentions: [target] })
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },
  {
    name: "warnings",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      try {
        let groups = {}
        if (fs.existsSync('./database/groups.json')) groups = JSON.parse(fs.readFileSync('./database/groups.json'))
        const warns = groups[from]?.warnings || {}
        const entries = Object.entries(warns)
        if (entries.length === 0) return reply(`✅ No warnings in this group.`)
        let msg = `⚠️ *WARNINGS*\n\n`
        entries.forEach(([id, count]) => { msg += `@${clean(id)}: ${count}/3\n` })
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
        admins.forEach(p => { msg += `@${clean(p.id)} - ${p.admin}\n` })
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
    name: "welcome",
    run: async (sock, { from, m, args, reply }) => {
      await react(sock, from, m)
      if (!(await checkPerm(sock, from, m))) return
      const on = (args[0] || 'on').toLowerCase() === 'on'
      try {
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
  },
  {
    name: "checkadmin",
    alias: ["amadmin", "botadmin"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      if (!(await isGroup(sock, from, m))) return
      const userAdmin = await isAdmin(sock, from, m)
      const botCheck = await isBotAdmin(sock, from)
      const meta = await sock.groupMetadata(from)
      await reply(`🔍 *ADMIN CHECK - JID + LID*\n\nYou: ${userAdmin ? '✅ Admin' : '❌ Not Admin'}\nBot: ${botCheck.isAdmin ? '✅ Admin' : '❌ Not Admin'}\nBot found in participants: ${botCheck.found ? '✅ Yes' : '❌ No - Re-add bot'}\nBot numbers checked: ${botCheck.botNums.join(', ')}\nBot entry: ${botCheck.botEntry?.id || 'Not found'} - ${botCheck.botEntry?.admin || 'member'}\nTotal participants: ${meta.participants.length}\n\nIf bot is admin but shows ❌, remove bot and re-add it.\n🩸 BLOOD POISON`)
    }
  }
]

// Export for other plugins
module.exports.isAdmin = isAdmin
module.exports.isBotAdmin = isBotAdmin
module.exports.checkPerm = checkPerm
module.exports.clean = clean
