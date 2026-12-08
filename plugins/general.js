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
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const memUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
      const memTotal = (os.totalmem() / 1024 / 1024).toFixed(0)
      const cpu = os.cpus()[0].model
      const platform = os.platform()
      const arch = os.arch()
      await reply(`🩸 *BLOOD POISON INFO*\n\n🤖 Bot Name: ${config.botName}\n📦 Version: ${config.version}\n👑 Owner: ${config.ownerName}\n📞 Owner Number: ${config.ownerNumber}\n🔑 Prefix: ${config.prefix}\n⏰ Uptime: ${runtime()}\n\n💻 System:\nPlatform: ${platform} ${arch}\nCPU: ${cpu}\nRAM Used: ${memUsed} MB / ${memTotal} MB\nNode: ${process.version}\n\n📜 Commands: 300\n📁 Categories: 15\n🌐 Host: Render\n\nBLOOD NEVER FORGETS`)
    }
  },

  {
    name: "owner",
    alias: ["creator", "faceless"],
    run: async (sock, { from, m }) => {
      await react(sock, from, m)
      const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${config.ownerName}\nORG:FACELESS TECH\nTEL;type=CELL;type=VOICE;waid=${config.ownerNumber}:+${config.ownerNumber}\nEND:VCARD`
      await sock.sendMessage(from, {
        contacts: { displayName: config.ownerName, contacts: [{ vcard }] }
      }, { quoted: m })
      await sock.sendMessage(from, { text: `👑 *OWNER*\n\nName: ${config.ownerName}\nNumber: +${config.ownerNumber}\nBot: BLOOD POISON\n\nMessage him for support.` }, { quoted: m })
    }
  },

  {
    name: "sc",
    alias: ["repo", "script", "source"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🩸 *SCRIPT*\n\n📦 Name: BLOOD POISON BOT\n📦 Version: ${config.version}\n👑 Owner: Faceless Tech\n🔗 Repo: ${config.links.repo}\n\n📜 Commands: 300\n📁 Categories: 15\n⚙️ Library: Baileys Multi-Device\n\nContact owner for full source.`)
    }
  },

  {
    name: "support",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      await reply(`🛠️ *SUPPORT*\n\n👑 Owner: ${config.ownerName}\n📞 Number: +${config.ownerNumber}\n🔗 Group: ${config.links.group}\n🔗 Channel: ${config.links.channel}\n🌐 Website: ${config.links.website}\n\nType .owner to get owner contact.`)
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
      await reply(`📶 *STATUS*\n\nBot: ONLINE ✅\nConnection: Stable ✅\nUptime: ${runtime()}\nRAM: ${mem} MB\nPrefix: ${config.prefix}\nCommands: 300\nOwner: ${config.ownerName}`)
    }
  },

  {
    name: "profile",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const sender = m.key.participant || m.key.remoteJid
      const number = sender.split('@')[0]
      let pp = null
      try { pp = await sock.profilePictureUrl(sender, 'image') } catch {}
      let name = number
      try { const contact = await sock.getContactById(sender); if (contact?.notify) name = contact.notify } catch {}
      let status = "Not available"
      try { const s = await sock.fetchStatus(sender); if (s?.status) status = s.status } catch {}
      const text = `👤 *PROFILE*\n\nName: ${name}\nNumber: +${number}\nJID: ${sender}\nBio: ${status}\nChat Type: ${from.endsWith('@g.us') ? 'Group' : 'Private'}\nBot: BLOOD POISON`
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
    run: async (sock, { from, m }) => {
      await react(sock, from, m)
      const pic = config.menuPics[Math.floor(Math.random() * config.menuPics.length)]
      const { default: menuPlugin } = {}
      // Load menu text from menu.js logic - direct call
      const menuCmd = require('./menu.js').find(c => c.name === 'menu')
      await menuCmd.run(sock, { from, m, text: "", reply: async (t) => { await sock.sendMessage(from, { text: t }, { quoted: m }) } })
    }
  },

]
