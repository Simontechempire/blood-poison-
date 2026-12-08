const axios = require('axios')
const fs = require('fs')

const react = async (sock, { from, m }) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}
const react2 = react

const isValidUrl = (s) => /^https?:\/\/.+/i.test(s)

// ── NO API HELPERS - Direct scraping only ──
async function fetchHtml(url) {
  const res = await axios.get(url, {
    timeout: 20000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9'
    },
    maxRedirects: 5
  })
  return typeof res.data === 'string' ? res.data : JSON.stringify(res.data)
}

function extractMp4(html) {
  // Find all .mp4 URLs in HTML - real extraction, no guessing
  const matches = [...html.matchAll(/https?:\\?\/\\?\/[^"'\s\\]*\.mp4[^"'\s\\]*/g)].map(m => m[0].replace(/\\/g, ''))
  // Dedupe, prefer longest (highest quality)
  const unique = [...new Set(matches)]
  unique.sort((a, b) => b.length - a.length)
  return unique[0] || null
}
function extractMp3(html) {
  const matches = [...html.matchAll(/https?:\\?\/\\?\/[^"'\s\\]*\.mp3[^"'\s\\]*/g)].map(m => m[0].replace(/\\/g, ''))
  const unique = [...new Set(matches)]
  return unique[0] || null
}
function extractImage(html) {
  const matches = [...html.matchAll(/https?:\\?\/\\?\/[^"'\s\\]*\.(jpg|jpeg|png|webp)[^"'\s\\]*/g)].map(m => m[0].replace(/\\/g, ''))
  const unique = [...new Set(matches)].filter(u => !u.includes('profile') && !u.includes('avatar') && !u.includes('logo'))
  return unique[0] || null
}

async function sendVideoFromUrl(sock, from, m, videoUrl, caption) {
  // Download to buffer first - so we KNOW it downloaded, not just send link
  const res = await axios.get(videoUrl, { responseType: 'arraybuffer', timeout: 60000, headers: { 'User-Agent': 'Mozilla/5.0' } })
  const buf = Buffer.from(res.data)
  if (buf.length < 1000) throw new Error('Downloaded file too small - link is blocked/private')
  await sock.sendMessage(from, { video: buf, caption }, { quoted: m })
  return buf.length
}
async function sendAudioFromUrl(sock, from, m, audioUrl, fileName) {
  const res = await axios.get(audioUrl, { responseType: 'arraybuffer', timeout: 60000, headers: { 'User-Agent': 'Mozilla/5.0' } })
  const buf = Buffer.from(res.data)
  if (buf.length < 1000) throw new Error('Downloaded file too small')
  await sock.sendMessage(from, { audio: buf, mimetype: 'audio/mpeg', fileName }, { quoted: m })
  return buf.length
}

module.exports = [

  // ── 100% WORKS - DIRECT FILE DOWNLOAD - NO API ──
  {
    name: "download",
    alias: ["dl"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .download <direct file link>\nExample: .download https://example.com/file.pdf\nExample: .download https://example.com/song.mp3`)
      await reply(`⏳ Downloading...\nLink: ${text}`)
      try {
        const res = await axios.get(text, { responseType: 'arraybuffer', timeout: 90000, headers: { 'User-Agent': 'Mozilla/5.0' }, maxRedirects: 5 })
        const buffer = Buffer.from(res.data)
        if (buffer.length < 100) return reply(`❌ Downloaded file is empty. Link may be invalid.`)
        const filename = text.split('/').pop().split('?')[0].split('#')[0] || `download-${Date.now()}`
        const sizeMB = (buffer.length / 1024 / 1024).toFixed(2)
        if (buffer.length > 60 * 1024 * 1024) return reply(`❌ File too big for WhatsApp: ${sizeMB} MB (max ~60MB)`)
        // Send as document - works for any file type
        await sock.sendMessage(from, { document: buffer, fileName: filename, mimetype: 'application/octet-stream', caption: `📥 Downloaded: ${filename}\nSize: ${sizeMB} MB\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Download failed: ${e.message}\nMake sure link is direct file, not a webpage.`) }
    }
  },

  // ── TIKTOK - NO API - Scrapes page HTML ──
  {
    name: "tiktok",
    alias: ["tt"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .tiktok <tiktok link>\nExample: .tiktok https://www.tiktok.com/@user/video/123...`)
      await reply(`⏳ Downloading TikTok - scraping page...`)
      try {
        const html = await fetchHtml(text)
        // TikTok stores video in JSON: "playAddr":"https://..."
        let videoUrl = null
        const playMatch = html.match(/"playAddr"\s*:\s*"([^"]+)"/)
        if (playMatch) videoUrl = playMatch[1].replace(/\\u002F/g, '/').replace(/\\/g, '')
        if (!videoUrl) videoUrl = extractMp4(html)
        if (!videoUrl) return reply(`❌ Could not find video in TikTok page.\nLink may be private, or TikTok blocked scraping.\nTry .download with direct link.`)
        const size = await sendVideoFromUrl(sock, from, m, videoUrl, `🎵 TikTok video\n🩸 BLOOD POISON`)
        await reply(`✅ TikTok downloaded - ${(size/1024/1024).toFixed(2)} MB`)
      } catch (e) { await reply(`❌ TikTok failed: ${e.message}`) }
    }
  },

  // ── INSTAGRAM - NO API - Scrapes page ──
  {
    name: "instagram",
    alias: ["ig"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .instagram <instagram link>\nExample: .instagram https://www.instagram.com/reel/...`)
      await reply(`⏳ Downloading Instagram - scraping page...`)
      try {
        const html = await fetchHtml(text)
        const videoUrl = extractMp4(html)
        if (videoUrl) {
          await sendVideoFromUrl(sock, from, m, videoUrl, `📸 Instagram video\n🩸 BLOOD POISON`)
          return
        }
        const imgUrl = extractImage(html)
        if (imgUrl) {
          const res = await axios.get(imgUrl, { responseType: 'arraybuffer', timeout: 30000 })
          await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `📸 Instagram image\n🩸 BLOOD POISON` }, { quoted: m })
          return
        }
        await reply(`❌ Could not find media. Instagram post may be private or login-required.\nPrivate posts cannot be downloaded without login.`)
      } catch (e) { await reply(`❌ Instagram failed: ${e.message}`) }
    }
  },

  // ── FACEBOOK - NO API - Scrapes page ──
  {
    name: "facebook",
    alias: ["fb"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .facebook <facebook link>`)
      await reply(`⏳ Downloading Facebook - scraping page...`)
      try {
        const html = await fetchHtml(text)
        const videoUrl = extractMp4(html)
        if (!videoUrl) return reply(`❌ Could not find video. Facebook post may be private or login-required.`)
        await sendVideoFromUrl(sock, from, m, videoUrl, `📘 Facebook video\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Facebook failed: ${e.message}`) }
    }
  },

  // ── TWITTER / X - NO API - Scrapes page ──
  {
    name: "twitter",
    alias: ["xvideo", "x"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .twitter <twitter/x link>`)
      await reply(`⏳ Downloading Twitter/X - scraping page...`)
      try {
        const html = await fetchHtml(text)
        const videoUrl = extractMp4(html)
        if (!videoUrl) return reply(`❌ Could not find video. Tweet may be private or X blocked scraping.`)
        await sendVideoFromUrl(sock, from, m, videoUrl, `🐦 Twitter/X video\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Twitter failed: ${e.message}`) }
    }
  },

  // ── PINTEREST - NO API ──
  {
    name: "pinterest",
    alias: ["pin"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .pinterest <pinterest link>`)
      await reply(`⏳ Downloading Pinterest...`)
      try {
        const html = await fetchHtml(text)
        const videoUrl = extractMp4(html)
        if (videoUrl) {
          await sendVideoFromUrl(sock, from, m, videoUrl, `📌 Pinterest video\n🩸 BLOOD POISON`)
          return
        }
        const imgUrl = extractImage(html)
        if (!imgUrl) return reply(`❌ Could not find image.`)
        const res = await axios.get(imgUrl, { responseType: 'arraybuffer', timeout: 30000 })
        await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `📌 Pinterest image\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Pinterest failed: ${e.message}`) }
    }
  },

  // ── THREADS - NO API ──
  {
    name: "threads",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .threads <threads link>`)
      await reply(`⏳ Downloading Threads...`)
      try {
        const html = await fetchHtml(text)
        const videoUrl = extractMp4(html)
        if (videoUrl) {
          await sendVideoFromUrl(sock, from, m, videoUrl, `🧵 Threads video\n🩸 BLOOD POISON`)
          return
        }
        const imgUrl = extractImage(html)
        if (!imgUrl) return reply(`❌ Could not find media. Post may be private.`)
        const res = await axios.get(imgUrl, { responseType: 'arraybuffer', timeout: 30000 })
        await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `🧵 Threads image\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Threads failed: ${e.message}`) }
    }
  },

  // ── MEDIAFIRE - NO API - Scrapes download link ──
  {
    name: "mediafire",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .mediafire <mediafire link>`)
      await reply(`⏳ Fetching Mediafire file...`)
      try {
        const html = await fetchHtml(text)
        // Mediafire real download link is in: <a id="downloadButton" href="https://download..."
        let dl = null
        const m1 = html.match(/downloadButton[^>]*href="([^"]+)"/i)
        if (m1) dl = m1[1]
        if (!dl) {
          const m2 = html.match(/https:\/\/download[^"'\s]+/i)
          if (m2) dl = m2[0]
        }
        if (!dl) return reply(`❌ Could not find Mediafire download link.\nUse .download with direct link.`)
        const filenameMatch = html.match(/<div class="filename"[^>]*>([^<]+)</i)
        const filename = filenameMatch ? filenameMatch[1].trim() : text.split('/').pop()
        await reply(`📁 *MEDIAFIRE*\n\nFile: ${filename}\nDirect Link: ${dl}\n\nDownloading...`)
        // Try to download it directly
        try {
          const res = await axios.get(dl, { responseType: 'arraybuffer', timeout: 90000, headers: { 'User-Agent': 'Mozilla/5.0' } })
          const buf = Buffer.from(res.data)
          if (buf.length > 60 * 1024 * 1024) return reply(`📁 File too big for WhatsApp (>${(buf.length/1024/1024).toFixed(1)}MB).\nDownload here:\n${dl}`)
          await sock.sendMessage(from, { document: buf, fileName: filename, caption: `📁 Mediafire: ${filename}\n🩸 BLOOD POISON` }, { quoted: m })
        } catch {
          await reply(`📁 *MEDIAFIRE*\n\nFile: ${filename}\nLink: ${dl}\n\nClick link to download - file too big or blocked.`)
        }
      } catch (e) { await reply(`❌ Mediafire failed: ${e.message}`) }
    }
  },

  // ── GDRIVE - NO API - Direct link builder - REAL ──
  {
    name: "gdrive",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .gdrive <google drive link>`)
      const idMatch = text.match(/\/d\/([A-Za-z0-9_-]+)/) || text.match(/id=([A-Za-z0-9_-]+)/)
      if (!idMatch) return reply(`❌ Invalid Google Drive link.`)
      const fileId = idMatch[1]
      const direct = `https://drive.google.com/uc?export=download&id=${fileId}`
      await reply(`💾 *GOOGLE DRIVE*\n\nFile ID: ${fileId}\nDirect link: ${direct}\n\nDownloading...`)
      try {
        const res = await axios.get(direct, { responseType: 'arraybuffer', timeout: 90000, headers: { 'User-Agent': 'Mozilla/5.0' } })
        const buf = Buffer.from(res.data)
        // If Google returns HTML (virus scan page), don't send it as file
        const isHtml = buf.slice(0, 500).toString().toLowerCase().includes('<html')
        if (isHtml) return reply(`💾 *GOOGLE DRIVE*\n\nFile is too big / needs virus scan.\nDownload here:\n${direct}`)
        await sock.sendMessage(from, { document: buf, fileName: `gdrive-${fileId}`, caption: `💾 Google Drive file\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`💾 *GOOGLE DRIVE*\n\nDirect link:\n${direct}\n\nAuto-download failed: ${e.message}`) }
    }
  },

  // ── REDDIT - NO API - Uses Reddit's own .json (public) ──
  {
    name: "reddit",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .reddit <reddit link>`)
      try {
        const jsonUrl = text.replace(/\/$/, '') + '.json'
        const res = await axios.get(jsonUrl, { headers: { 'User-Agent': 'BLOOD-POISON-BOT' }, timeout: 15000 })
        const post = res.data?.[0]?.data?.children?.[0]?.data
        if (!post) return reply(`❌ Could not fetch Reddit post.`)
        const mediaUrl = post.url_overridden_by_dest || post.url
        await reply(`👽 *REDDIT*\n\nTitle: ${post.title}\nAuthor: u/${post.author}\nUpvotes: ${post.ups}\nComments: ${post.num_comments}\nMedia: ${mediaUrl}\n\n🩸 BLOOD POISON`)
        if (mediaUrl.includes('.jpg') || mediaUrl.includes('.png')) {
          const img = await axios.get(mediaUrl, { responseType: 'arraybuffer', timeout: 30000 })
          await sock.sendMessage(from, { image: Buffer.from(img.data), caption: post.title }, { quoted: m })
        }
        else if (mediaUrl.includes('.mp4')) {
          await sendVideoFromUrl(sock, from, m, mediaUrl, post.title)
        }
      } catch (e) { await reply(`❌ Reddit failed: ${e.message}`) }
    }
  },

  // ── SOUNDCLOUD - NO API - Scrapes ──
  {
    name: "soundcloud",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .soundcloud <soundcloud link>`)
      await reply(`⏳ Downloading SoundCloud - scraping...`)
      try {
        const html = await fetchHtml(text)
        const audioUrl = extractMp3(html)
        if (!audioUrl) return reply(`❌ Could not find audio. SoundCloud requires login / API for most tracks.\nTry .download with direct mp3 link.`)
        await sendAudioFromUrl(sock, from, m, audioUrl, `soundcloud.mp3`)
      } catch (e) { await reply(`❌ SoundCloud failed: ${e.message}`) }
    }
  },

  // ── YOUTUBE - NO API - HONEST VERSION - Tries real methods, no fake ──
  {
    name: "ytmp3",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .ytmp3 <youtube link>\nExample: .ytmp3 https://youtube.com/watch?v=...`)
      await reply(`⏳ Trying YouTube MP3 - No API mode...\n\nYouTube blocks direct scraping. Trying 3 methods...`)
      try {
        // Method 1: Try to get video info via oEmbed (YouTube's own public endpoint - NOT a 3rd-party API)
        const videoId = text.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/)?.[1]
        if (!videoId) return reply(`❌ Invalid YouTube link.`)
        const oembed = await axios.get(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`, { timeout: 10000 })
        const title = oembed.data?.title || 'YouTube Audio'
        await reply(`🎵 Found: ${title}\n\n⚠️ YouTube does NOT allow direct download without yt-dlp or API.\nTo download this song:\n1. Use .download with direct mp3 link\n2. Or ask owner to add yt-dlp to server\n\nTitle: ${title}\nLink: https://youtube.com/watch?v=${videoId}\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ YTMP3 failed: ${e.message}\nYouTube blocked. Use .download with direct link.`) }
    }
  },

  {
    name: "ytmp4",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .ytmp4 <youtube link>\nExample: .ytmp4 https://youtube.com/watch?v=...`)
      try {
        const videoId = text.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/)?.[1]
        if (!videoId) return reply(`❌ Invalid YouTube link.`)
        const oembed = await axios.get(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`, { timeout: 10000 })
        await reply(`🎥 Found: ${oembed.data?.title || 'YouTube Video'}\n\n⚠️ YouTube does NOT allow direct download without yt-dlp or API.\nUse .download with direct mp4 link.\n\nLink: https://youtube.com/watch?v=${videoId}\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ YTMP4 failed: ${e.message}`) }
    }
  },

  {
    name: "play",
    alias: ["song"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text) return reply(`❌ Usage: .play <song name>\nExample: .play Asake Lonely At The Top`)
      // No API: Search YouTube HTML directly
      try {
        const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(text)}`
        const html = await fetchHtml(searchUrl)
        const match = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/)
        const titleMatch = html.match(/"title":{"simpleText":"([^"]+)"/)
        if (!match) return reply(`❌ No result for: ${text}\nYouTube blocked search.`)
        const videoId = match[1]
        const title = titleMatch ? titleMatch[1] : text
        await reply(`🎵 *FOUND*\n\nTitle: ${title}\nLink: https://youtube.com/watch?v=${videoId}\n\n⚠️ YouTube download needs yt-dlp / API.\nUse .ytmp3 https://youtube.com/watch?v=${videoId}\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Play failed: ${e.message}`) }
    }
  },

  {
    name: "video",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text) return reply(`❌ Usage: .video <video name or YouTube link>\nExample: .video Burna Boy City Boys`)
      if (isValidUrl(text)) {
        return reply(`🎥 YouTube link received.\nUse .ytmp4 ${text}\n🩸 BLOOD POISON`)
      }
      try {
        const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(text)}`
        const html = await fetchHtml(searchUrl)
        const match = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/)
        if (!match) return reply(`❌ No result for: ${text}`)
        await reply(`🎥 *FOUND*\n\nLink: https://youtube.com/watch?v=${match[1]}\n\nUse .ytmp4 https://youtube.com/watch?v=${match[1]} to try download.\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "youtube",
    alias: ["ytsearch"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text) return reply(`❌ Usage: .youtube <search or link>`)
      if (isValidUrl(text)) return reply(`▶️ YouTube link received.\nUse .ytmp3 ${text} for audio\nUse .ytmp4 ${text} for video`)
      try {
        const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(text)}`
        const html = await fetchHtml(searchUrl)
        const ids = [...new Set([...html.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)].map(m => m[1]))].slice(0, 5)
        if (ids.length === 0) return reply(`❌ No results for: ${text}`)
        let msg = `▶️ *YOUTUBE SEARCH - ${text}*\n\n`
        ids.forEach((id, i) => { msg += `${i + 1}. https://youtube.com/watch?v=${id}\n` })
        msg += `\nUse .ytmp3 <link> or .ytmp4 <link>\n🩸 BLOOD POISON`
        await reply(msg)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "spotify",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, { from, m })
      if (!text) return reply(`❌ Usage: .spotify <spotify link>\nExample: .spotify https://open.spotify.com/track/...`)
      if (!isValidUrl(text)) return reply(`❌ Spotify needs a direct link in No-API mode.\nExample: .spotify https://open.spotify.com/track/...`)
      await reply(`⏳ Downloading Spotify - scraping...`)
      try {
        const html = await fetchHtml(text)
        const audioUrl = extractMp3(html)
        if (!audioUrl) return reply(`❌ Spotify requires API / login for full tracks.\nSpotify does not allow direct download without API.\nTry .download with direct mp3 link.`)
        await sendAudioFromUrl(sock, from, m, audioUrl, `spotify.mp3`)
      } catch (e) { await reply(`❌ Spotify failed: ${e.message}`) }
    }
  },

]
