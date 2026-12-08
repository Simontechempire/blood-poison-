const config = require('../config')
const { runtime } = require('../lib/functions')
const os = require('os')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

module.exports = [

  {
    name: "ping",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const start = Date.now()
      await sock.sendPresenceUpdate('available', from)
      const speed = Date.now() - start
      await reply(`🩸 *PING*\n\n⚡ Speed: ${speed}ms\n📶 Status: ONLINE\n⏰ Uptime: ${runtime()}\n🤖 Bot: BLOOD POISON\n👑 Owner: Faceless Tech`)
    }
  },

  {
    name: "alive",
    alias: ["alivecheck"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🩸 *BLOOD POISON IS ALIVE*\n\n✅ Bot is online\n✅ Connection stable\n⏰ Uptime: ${runtime()}\n📶 Prefix: ${config.prefix}\n👑 Owner: Faceless Tech\n\nType .menu to see commands.`)
    }
  },

  {
    name: "speed",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const start = Date.now()
      await sock.sendPresenceUpdate('available', from)
      const ms = Date.now() - start
      await reply(`⚡ *SPEED TEST*\n\nResponse: ${ms}ms\nStatus: ${ms < 200 ? 'Excellent 🚀' : ms < 500 ? 'Good ✅' : 'Slow 🐢'}\nUptime: ${runtime()}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "runtime",
    alias: ["uptime"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const up = process.uptime()
      const d = Math.floor(up / 86400)
      const h = Math.floor((up % 86400) / 3600)
      const min = Math.floor((up % 3600) / 60)
      const sec = Math.floor(up % 60)
      await reply(`⏰ *RUNTIME*\n\n📅 Days: ${d}\n🕐 Hours: ${h}\n⏱️ Minutes: ${min}\n⏳ Seconds: ${sec}\n\nTotal: ${runtime()}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "info",
    alias: ["botinfo"],
    run: async (sock, { from, m, reply, sessionOwner, mode }) => {
      await react(sock, from, m)
      const memUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
      const memTotal = (os.totalmem() / 1024 / 1024).toFixed(0)
      const cpu = os.cpus()[0].model
      const platform = os.platform()
      const arch = os.arch()
      // REAL count - not fake 300
      let cmdCount = 'Unknown'
      try {
        const handler = require('../lib/handler')
        // Plugins are loaded in index.js, can't count here - use global if available
        if (global._pluginCount) cmdCount = global._pluginCount
        else cmdCount = 'Loaded'
      } catch {}
      await reply(`🩸 *BLOOD POISON INFO*\n\n🤖 Bot Name: ${config.botName}\n📦 Version: ${config.version}\n👑 Main Owner: Faceless Tech - +${config.mainOwner || '2348071569915'}\n👑 Session Owner: +${sessionOwner || sock._sessionOwner || 'Unknown'}\n📞 Bot Number: ${sock.user?.id?.split('@')[0].split(':')[0] || 'Unknown'}\n🔑 Prefix: ${config.prefix}\n📊 Mode: ${mode || 'public'}\n⏰ Uptime: ${runtime()}\n\n💻 System:\nPlatform: ${platform} ${arch}\nCPU: ${cpu}\nRAM Used: ${memUsed} MB / ${memTotal} MB\nNode: ${process.version}\n\nBLOOD NEVER FORGETS`)
    }
  },

  {
    name: "owner",
    alias: ["creator", "faceless"],
    run: async (sock, { from, m, sessionOwner }) => {
      await react(sock, from, m)
      const mainNum = (config.mainOwner || '2348071569915').replace(/[^0-9]/g, '')
      const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${config.ownerName}\nORG:FACELESS TECH\nTEL;type=CELL;type=VOICE;waid=${mainNum}:+${mainNum}\nEND:VCARD`
      await sock.sendMessage(from, {
        contacts: { displayName: config.ownerName, contacts: [{ vcard }] }
      }, { quoted: m })
      await sock.sendMessage(from, { text: `👑 *OWNER*\n\nMain Owner: ${config.ownerName}\nNumber: +${mainNum}\nSession Owner (This Bot): +${(sessionOwner || sock._sessionOwner || mainNum).replace(/[^0-9]/g, '')}\nBot: BLOOD POISON\n\nMessage him for support.` }, { quoted: m })
    }
  },

  {
    name: "sc",
    alias: ["repo", "script", "source"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🩸 *SCRIPT*\n\n📦 Name: BLOOD POISON BOT\n📦 Version: ${config.version}\n👑 Owner: Faceless Tech\n🔗 Repo: ${config.links?.repo || 'Contact owner'}\n\n⚙️ Library: Baileys Multi-Device\n\nContact owner for full source.`)
    }
  },

  {
    name: "support",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🛠️ *SUPPORT*\n\n👑 Owner: ${config.ownerName}\n📞 Number: +${config.mainOwner || '2348071569915'}\n🔗 Group: ${config.links?.group || 'Ask owner'}\n🔗 Channel: ${config.links?.channel || 'Ask owner'}\n🌐 Website: ${config.links?.website || 'Ask owner'}\n\nType .owner to get owner contact.`)
    }
  },

  {
    name: "rules",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`📜 *BLOOD POISON RULES*\n\n1. Do not spam commands\n2. Do not send links in groups where antilink is active\n3. Do not insult owner or bot\n4. Do not use bot for illegal activities\n5. Respect admins and members\n6. Do not call the bot number\n7. Use .menu to see commands\n8. Report bugs to owner\n\nViolation leads to warn, kick or ban.\n🩸 BLOOD NEVER FORGETS`)
    }
  },

  {
    name: "version",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`📦 *VERSION*\n\nBot: ${config.botName}\nVersion: ${config.version}\nBuild: 1.0.0 Stable\nLibrary: @whiskeysockets/baileys\nNode: ${process.version}\nPlatform: ${os.platform()}\nUptime: ${runtime()}`)
    }
  },

  {
    name: "status",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const mem = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
      await reply(`📶 *STATUS*\n\nBot: ONLINE ✅\nConnection: Stable ✅\nUptime: ${runtime()}\nRAM: ${mem} MB\nPrefix: ${config.prefix}\nOwner: ${config.ownerName}`)
    }
  },

  {
    name: "profile",
    run: async (sock, { from, m, reply, sender }) => {
      await react(sock, from, m)
      // MINKIRA: sender is already resolved by handler (LID fix) - use it, not raw participant
      const resolved = sender || (global.resolveSender ? global.resolveSender(m, sock) : (m.key.participant || m.key.remoteJid))
      const number = String(resolved).split('@')[0].replace(/[^0-9]/g, '').split(':')[0]
      let pp = null
      try { pp = await sock.profilePictureUrl(resolved, 'image') } catch {}
      let name = number
      try { const contact = await sock.getContactById(resolved); if (contact?.notify) name = contact.notify } catch {}
      let status = "Not available"
      try { const s = await sock.fetchStatus(resolved); if (s?.status) status = s.status } catch {}
      const text = `👤 *PROFILE*\n\nName: ${name}\nNumber: +${number}\nJID: ${resolved}\nBio: ${status}\nChat Type: ${from.endsWith('@g.us') ? 'Group' : 'Private'}\nBot: BLOOD POISON`
      if (pp) {
        await sock.sendMessage(from, { image: { url: pp }, caption: text }, { quoted: m })
      } else {
        await reply(text)
      }
    }
  },

  {
    name: "system",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const totalMem = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2)
      const freeMem = (os.freemem() / 1024 / 1024 / 1024).toFixed(2)
      const usedMem = (totalMem - freeMem).toFixed(2)
      const cpus = os.cpus().length
      const load = os.loadavg()[0].toFixed(2)
      const uptimeSys = Math.floor(os.uptime() / 3600)
      await reply(`💻 *SYSTEM*\n\nOS: ${os.type()} ${os.release()}\nPlatform: ${os.platform()} ${os.arch()}\nHostname: ${os.hostname()}\nCPU Cores: ${cpus}\nCPU Load: ${load}\nRAM Total: ${totalMem} GB\nRAM Used: ${usedMem} GB\nRAM Free: ${freeMem} GB\nSystem Uptime: ${uptimeSys} hours\nNode: ${process.version}\nBot Uptime: ${runtime()}\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "list",
    alias: ["allmenu", "help"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      // FIXED: No circular require, no broken destructuring
      // Just tell user to use .menu - menu.js is the single source of truth
      await reply(`📜 *BLOOD POISON - ALL COMMANDS*\n\nType .menu to see full menu with all commands.\n\nQuick:\n.ping - Check speed\n.owner - Owner contact\n.info - Bot info\n.profile - Your profile\n.status - Bot status\n\n🩸 BLOOD POISON`)
    }
  },

]
