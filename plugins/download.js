const axios = require('axios')
const fs = require('fs')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const isValidUrl = (s) => /^https?:\/\/.+/i.test(s)

module.exports = [

  {
    name: "play",
    alias: ["song"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .play <song name>\nExample: .play Asake Lonely At The Top`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/search/ytsearch?query=${encodeURIComponent(text)}`, { timeout: 15000 })
        const result = res.data?.result?.[0] || res.data?.data?.[0]
        if (!result) return reply(`❌ No result found for: ${text}`)
        const title = result.title || result.name
        const url = result.url || result.link
        const thumb = result.thumbnail || result.thumb
        const duration = result.duration || result.timestamp || 'Unknown'
        const caption = `🎵 *FOUND*\n\nTitle: ${title}\nDuration: ${duration}\nLink: ${url}\n\nDownloading audio...\nUse .ytmp3 ${url} for direct download.\n🩸 BLOOD POISON`
        if (thumb) await sock.sendMessage(from, { image: { url: thumb }, caption }, { quoted: m })
        else await reply(caption)
        // Try direct mp3
        try {
          const dl = await axios.get(`https://api.zenzxz.my.id/api/downloader/ytmp3?url=${encodeURIComponent(url)}`, { timeout: 30000 })
          const audioUrl = dl.data?.result?.download || dl.data?.download || dl.data?.url
          if (audioUrl) await sock.sendMessage(from, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: `${title}.mp3` }, { quoted: m })
        } catch {}
      } catch (e) { await reply(`❌ Play failed: ${e.message}\nTry .ytmp3 with direct YouTube link.`) }
    }
  },

  {
    name: "video",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .video <video name or YouTube link>\nExample: .video Burna Boy City Boys`)
      if (isValidUrl(text)) {
        return sock.sendMessage(from, { text: `🎥 Downloading video from link...\nUse .ytmp4 ${text}` }, { quoted: m })
      }
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/search/ytsearch?query=${encodeURIComponent(text)}`, { timeout: 15000 })
        const result = res.data?.result?.[0] || res.data?.data?.[0]
        if (!result) return reply(`❌ No result for: ${text}`)
        await reply(`🎥 *FOUND*\n\nTitle: ${result.title}\nDuration: ${result.duration || 'Unknown'}\nLink: ${result.url}\n\nUse .ytmp4 ${result.url} to download video.\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "ytmp3",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .ytmp3 <youtube link>\nExample: .ytmp3 https://youtube.com/watch?v=...`)
      await reply(`⏳ Downloading MP3...\nLink: ${text}`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/ytmp3?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const audioUrl = data?.download || data?.url || data?.audio
        const title = data?.title || 'YouTube Audio'
        if (!audioUrl) return reply(`❌ Could not get download link. Try another video.`)
        await sock.sendMessage(from, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: `${title}.mp3` }, { quoted: m })
      } catch (e) { await reply(`❌ YTMP3 failed: ${e.message}`) }
    }
  },

  {
    name: "ytmp4",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .ytmp4 <youtube link>\nExample: .ytmp4 https://youtube.com/watch?v=...`)
      await reply(`⏳ Downloading MP4...\nLink: ${text}`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/ytmp4?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const videoUrl = data?.download || data?.url || data?.video
        const title = data?.title || 'YouTube Video'
        if (!videoUrl) return reply(`❌ Could not get download link. Try another video.`)
        await sock.sendMessage(from, { video: { url: videoUrl }, caption: `🎥 ${title}\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ YTMP4 failed: ${e.message}`) }
    }
  },

  {
    name: "youtube",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .youtube <search or link>`)
      if (isValidUrl(text)) return reply(`▶️ YouTube link received.\nUse .ytmp3 ${text} for audio\nUse .ytmp4 ${text} for video`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/search/ytsearch?query=${encodeURIComponent(text)}`, { timeout: 15000 })
        const list = res.data?.result || res.data?.data || []
        if (list.length === 0) return reply(`❌ No results for: ${text}`)
        let msg = `▶️ *YOUTUBE SEARCH - ${text}*\n\n`
        list.slice(0, 5).forEach((v, i) => { msg += `${i + 1}. ${v.title}\n   ⏱️ ${v.duration || 'Unknown'} | 🔗 ${v.url}\n\n` })
        msg += `Use .ytmp3 <link> or .ytmp4 <link>\n🩸 BLOOD POISON`
        await reply(msg)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "tiktok",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .tiktok <tiktok link>\nExample: .tiktok https://www.tiktok.com/@user/video/...`)
      await reply(`⏳ Downloading TikTok...`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/tiktok?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const videoUrl = data?.video || data?.download || data?.play || data?.url
        const title = data?.title || data?.desc || 'TikTok Video'
        const author = data?.author?.nickname || data?.author || ''
        if (!videoUrl) return reply(`❌ Could not download this TikTok. Link may be private or invalid.`)
        await sock.sendMessage(from, { video: { url: videoUrl }, caption: `🎵 ${title}\n👤 Author: ${author}\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ TikTok failed: ${e.message}`) }
    }
  },

  {
    name: "instagram",
    alias: ["ig"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .instagram <instagram link>\nExample: .instagram https://www.instagram.com/reel/...`)
      await reply(`⏳ Downloading Instagram...`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/instagram?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const list = Array.isArray(data) ? data : [data]
        const media = list[0]
        const url = media?.url || media?.download || media?.video || media?.image
        if (!url) return reply(`❌ Could not download. Link may be private.`)
        const isVideo = url.includes('.mp4') || media?.type === 'video'
        if (isVideo) await sock.sendMessage(from, { video: { url }, caption: `📸 Instagram video\n🩸 BLOOD POISON` }, { quoted: m })
        else await sock.sendMessage(from, { image: { url }, caption: `📸 Instagram image\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Instagram failed: ${e.message}`) }
    }
  },

  {
    name: "facebook",
    alias: ["fb"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .facebook <facebook link>`)
      await reply(`⏳ Downloading Facebook video...`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/facebook?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const url = data?.download || data?.url || data?.video || data?.hd || data?.sd
        if (!url) return reply(`❌ Could not download. Link may be private.`)
        await sock.sendMessage(from, { video: { url }, caption: `📘 Facebook video\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Facebook failed: ${e.message}`) }
    }
  },

  {
    name: "twitter",
    alias: ["xvideo", "x"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .twitter <twitter/x link>`)
      await reply(`⏳ Downloading Twitter/X video...`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/twitter?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const url = data?.download || data?.url || data?.video
        if (!url) return reply(`❌ Could not download. Link may be private.`)
        await sock.sendMessage(from, { video: { url }, caption: `🐦 Twitter/X video\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Twitter failed: ${e.message}`) }
    }
  },

  {
    name: "mediafire",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .mediafire <mediafire link>`)
      await reply(`⏳ Fetching Mediafire file...`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/mediafire?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const url = data?.link || data?.download || data?.url
        const filename = data?.filename || data?.name || 'mediafire-file'
        const size = data?.size || 'Unknown'
        if (!url) return reply(`❌ Could not fetch file.`)
        await reply(`📁 *MEDIAFIRE*\n\nFile: ${filename}\nSize: ${size}\nLink: ${url}\n\nClick link to download.\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Mediafire failed: ${e.message}`) }
    }
  },

  {
    name: "gdrive",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .gdrive <google drive link>`)
      const idMatch = text.match(/\/d\/([A-Za-z0-9_-]+)/) || text.match(/id=([A-Za-z0-9_-]+)/)
      if (!idMatch) return reply(`❌ Invalid Google Drive link.`)
      const fileId = idMatch[1]
      const direct = `https://drive.google.com/uc?export=download&id=${fileId}`
      await reply(`💾 *GOOGLE DRIVE*\n\nFile ID: ${fileId}\nDirect link: ${direct}\n\nClick link to download.\n🩸 BLOOD POISON`)
    }
  },

  {
    name: "pinterest",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .pinterest <pinterest link>`)
      await reply(`⏳ Downloading Pinterest...`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/pinterest?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const url = data?.url || data?.download || data?.image
        if (!url) return reply(`❌ Could not download.`)
        await sock.sendMessage(from, { image: { url }, caption: `📌 Pinterest image\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Pinterest failed: ${e.message}`) }
    }
  },

  {
    name: "spotify",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .spotify <spotify link or song name>\nExample: .spotify Asake Lonely`)
      if (isValidUrl(text)) {
        await reply(`⏳ Downloading Spotify track...\nLink: ${text}`)
        try {
          const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/spotify?url=${encodeURIComponent(text)}`, { timeout: 60000 })
          const data = res.data?.result || res.data
          const audioUrl = data?.download || data?.url || data?.audio
          if (!audioUrl) return reply(`❌ Could not download Spotify track.`)
          await sock.sendMessage(from, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: `${data?.title || 'spotify'}.mp3` }, { quoted: m })
        } catch (e) { await reply(`❌ Spotify failed: ${e.message}`) }
      } else {
        await reply(`🎧 Searching Spotify for: ${text}\nUse .spotify with direct Spotify link to download.`)
      }
    }
  },

  {
    name: "soundcloud",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .soundcloud <soundcloud link>`)
      await reply(`⏳ Downloading SoundCloud...`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/soundcloud?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const audioUrl = data?.download || data?.url
        if (!audioUrl) return reply(`❌ Could not download.`)
        await sock.sendMessage(from, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: `${data?.title || 'soundcloud'}.mp3` }, { quoted: m })
      } catch (e) { await reply(`❌ SoundCloud failed: ${e.message}`) }
    }
  },

  {
    name: "threads",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .threads <threads link>`)
      await reply(`⏳ Downloading Threads...`)
      try {
        const res = await axios.get(`https://api.zenzxz.my.id/api/downloader/threads?url=${encodeURIComponent(text)}`, { timeout: 60000 })
        const data = res.data?.result || res.data
        const url = data?.url || data?.download || data?.video || data?.image
        if (!url) return reply(`❌ Could not download.`)
        if (url.includes('.mp4')) await sock.sendMessage(from, { video: { url }, caption: `🧵 Threads video\n🩸 BLOOD POISON` }, { quoted: m })
        else await sock.sendMessage(from, { image: { url }, caption: `🧵 Threads image\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Threads failed: ${e.message}`) }
    }
  },

  {
    name: "reddit",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .reddit <reddit link>`)
      try {
        const jsonUrl = text.replace(/\/$/, '') + '.json'
        const res = await axios.get(jsonUrl, { headers: { 'User-Agent': 'BLOOD-POISON-BOT' }, timeout: 15000 })
        const post = res.data?.[0]?.data?.children?.[0]?.data
        if (!post) return reply(`❌ Could not fetch Reddit post.`)
        const mediaUrl = post.url_overridden_by_dest || post.url
        await reply(`👽 *REDDIT*\n\nTitle: ${post.title}\nAuthor: u/${post.author}\nUpvotes: ${post.ups}\nComments: ${post.num_comments}\nMedia: ${mediaUrl}\n\n🩸 BLOOD POISON`)
        if (mediaUrl.includes('.jpg') || mediaUrl.includes('.png')) await sock.sendMessage(from, { image: { url: mediaUrl }, caption: post.title }, { quoted: m })
        else if (mediaUrl.includes('.mp4')) await sock.sendMessage(from, { video: { url: mediaUrl }, caption: post.title }, { quoted: m })
      } catch (e) { await reply(`❌ Reddit failed: ${e.message}`) }
    }
  },

  {
    name: "download",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text || !isValidUrl(text)) return reply(`❌ Usage: .download <direct file link>\nExample: .download https://example.com/file.pdf`)
      try {
        const head = await axios.head(text, { timeout: 10000 })
        const size = head.headers['content-length'] ? (parseInt(head.headers['content-length']) / 1024 / 1024).toFixed(2) + ' MB' : 'Unknown'
        const type = head.headers['content-type'] || 'Unknown'
        await reply(`📥 *DOWNLOAD INFO*\n\nLink: ${text}\nType: ${type}\nSize: ${size}\n\nDownloading...`)
        const res = await axios.get(text, { responseType: 'arraybuffer', timeout: 60000 })
        const buffer = Buffer.from(res.data)
        const filename = text.split('/').pop().split('?')[0] || `download-${Date.now()}`
        await sock.sendMessage(from, { document: buffer, fileName: filename, mimetype: type, caption: `📥 Downloaded: ${filename}\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Download failed: ${e.message}`) }
    }
  },

]
