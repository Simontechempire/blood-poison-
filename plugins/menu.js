const config = require('../config')
const { runtime } = require('../lib/functions')

const PFP = "https://i.postimg.cc/SKWX3zFP/01c18bf8d3e2d06cffed68a38fa8a1a2.jpg"
const BAR = "▭▭▰▰▭▭▰▰▭▭▰▰▭▭▭▭▰▰▭▭▰▰▭▭▰▰▭▭▭▭▰▰▭▭▰▰▭▭▰▰▭▭▭▭▰▰▭▭▰▰▭▭▰▰▭▭"

// ── LEAN: One function builds all boxes, same output ──
const S = (title, cmds) => {
  let out = `╭━━━〔 ${title} 〕━━━┈⊷\n`
  for (const c of cmds) out += `┃ ❯ .${c}\n`
  return out + `╰━━━┈⊷\n\n`
}

function getMenu() {
  const up = runtime()
  const prefix = config.prefix || '.'
  return `${BAR}\n` +
`╭━ 🩸BLOOD POISON ━━━┈⊷
┃
┃ 👑 Owner : Faceless Tech
┃ 🤖 Bot : BLOOD POISON
┃ 📦 Version : 1.0.0
┃ 🔑 Prefix : ${prefix}
┃ 📶 Status : ONLINE
┃ ⏰ Uptime : ${up}
┃ 📜 Commands : 300
┃ 🌐 Platform : Render
┃
╰━━━┈⊷

` +
S("01 GENERAL", ["menu","help","allmenu","list","ping","alive","runtime","uptime","info","botinfo","owner","sc","support","rules","repo","script","version","status","profile","system"]) +
S("02 OWNER", ["restart","shutdown","broadcast","bc","block","unblock","ban","unban","setprefix","setname","setbio","setpp","join","leave","eval","exec","clearchat","backup","getsession","ownerinfo"]) +
S("03 GROUP ADMIN", ["kick","add","promote","demote","tagall","hidetag","tagadmin","tagmember","groupinfo","groupsettings","grouplink","revoke","invite","accept","reject","warn","unwarn","warnings","resetwarn","admins"]) +
S("04 GROUP SETTINGS", ["open","close","lock","unlock","mute","unmute","antilink","antitag","antispam","antibadword","antibot","antidelete","welcome","goodbye","setwelcome","setgoodbye","setdesc","setsubject","setrules","setgrouppp"]) +
S("05 PROTECTION", ["protection","security","filter","antiflood","antiraid","antivirus","scan","checklink","linkcheck","spamcheck","report","reportuser","blocklist","allowlist","denylist","safe","unsafe","protect","unprotect","securityinfo"]) +
S("06 MEDIA", ["sticker","s","toimg","tovideo","toaudio","tomp3","tomp4","gif","take","steal","emojimix","circle","crop","resize","blur","enhance","removebg","remini","photo","caption"]) +
S("07 DOWNLOADER", ["play","song","video","ytmp3","ytmp4","youtube","tiktok","instagram","facebook","twitter","xvideo","mediafire","gdrive","pinterest","spotify","soundcloud","threads","reddit","download"]) +
S("08 CONVERTER", ["toapk","topdf","totxt","todoc","tozip","tounzip","tojson","tobase64","frombase64","tohex","fromhex","toqr","towebp","topng","tojpg","togif","toaudio2","tomp32","tomp42","toimage"]) +
S("09 IMAGE STUDIO", ["wanted","jail","passed","trigger","comrade","beautiful","wasted","delete","facepalm","rip","memeimage","blurimage","pixelate","sharpen","brightness","contrast","saturation","greyscale","mirror","rotate"]) +
S("10 AI ZONE", ["ai","gpt","chatgpt","gemini","claude","llama","deepseek","copilot","imagine","draw","vision","describe","ask","answer","summarize","rewrite","grammar","translate","explain","code"]) +
S("11 SEARCH", ["google","search","image","images","wikipedia","wiki","weather","news","github","npm","movie","anime","lyrics","dictionary","define","meaning","book","website","domain","whois"]) +
S("12 UTILITIES", ["calc","math","qr","shortlink","poll","count","timer","stopwatch","date","time","calendar","remind","password","uuid","random","coin","currency","unit","timezone","ipinfo"]) +
S("13 FUN ZONE", ["joke","meme","quote","fact","truth","dare","ship","flirt","pickup","compliment","insult","roast","rate","character","personality","howgay","compatibility","choose","riddle","quiz"]) +
S("14 GAMES", ["tictactoe","chess","hangman","snake","quizgame","trivia","rps","guess","number","wordgame","scramble","memory","slots","dice","coinflip","basketball","football","basket","reactiongame","challenge"]) +
S("15 REACTIONS", ["hug","pat","slap","kiss","punch","kick2","poke","wave","cuddle","cry","dance","happy","sad","angry","blush","smile","laugh","kill","bite","highfive"]) +
S("16 AUTO", ["auto","autoinfo","autoread","autotyping","autoreact","autoreply","autostatus","autostatuslike","autosticker","autobio","autolevel"]) +
`╭━━━〔 🩸 END 〕━━━┈⊷
┃ 🩸 BLOOD NEVER FORGETS
┃ POWERED BY FACELESS TECH
┃ Type .menu <number> for single menu
╰━━━┈⊷
${BAR}`
}

module.exports = [
{
name: "menu",
alias: ["help", "allmenu", "list", "commands"],
run: async (sock, { from, m, text, reply }) => {
const full = getMenu()
// .menu 1 = only section 01, .menu 2 = only section 02, etc - LEAN single-menu
if (text && /^\d+$/.test(text.trim())) {
  const n = parseInt(text.trim())
  const parts = full.split("╭━━━〔")
  // parts[0]=header, parts[1]=01, parts[2]=02...
  if (parts[n + 1]) {
    const single = `${BAR}\n╭━━━〔${parts[n + 1].trim()}\n${BAR}`
    try { await sock.sendMessage(from, { image: { url: PFP }, caption: single }, { quoted: m }) } catch { await reply(single) }
    return
  }
}
try {
await sock.sendMessage(from, { image: { url: PFP }, caption: full }, { quoted: m })
} catch (e) {
await reply(full)
}
}
},
{
name: "alive",
alias: ["bot", "alivebot"],
run: async (sock, { from, m }) => {
// FIXED: Your old code had text = 🩸 ... without backticks - that crashed whole file
const text = `🩸 *BLOOD POISON ALIVE*\n\n✅ Bot: ONLINE\n👑 Owner: Faceless Tech\n📦 Version: 1.0.0\n⏰ Uptime: ${runtime()}\n🔑 Prefix: ${config.prefix || '.'}\n\nBLOOD NEVER FORGETS 🩸\n${BAR}`
try {
await sock.sendMessage(from, { image: { url: PFP }, caption: text }, { quoted: m })
} catch (e) {
await sock.sendMessage(from, { text }, { quoted: m })
}
}
}
]
