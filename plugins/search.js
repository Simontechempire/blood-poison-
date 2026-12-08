const axios = require('axios')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

module.exports = [

  {
    name: "google",
    alias: ["search"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .google <search>\nExample: .google Who is Messi`)
      try {
        // DuckDuckGo Instant Answer - FREE, no key, no zenzxz
        const res = await axios.get(`https://api.duckduckgo.com/?q=${encodeURIComponent(text)}&format=json&no_html=1&skip_disambig=1`, { timeout: 15000 })
        const data = res.data
        let msg = `🔍 *GOOGLE - ${text}*\n\n`
        if (data?.AbstractText) {
          msg += `${data.AbstractText.slice(0, 600)}\n\nSource: ${data.AbstractSource || 'DuckDuckGo'}\n🔗 ${data.AbstractURL || ''}\n\n`
        }
        if (data?.RelatedTopics?.length > 0) {
          data.RelatedTopics.slice(0, 3).forEach((t, i) => {
            if (t.Text) msg += `${i + 1}. ${t.Text.slice(0, 150)}\n🔗 ${t.FirstURL || ''}\n\n`
          })
        }
        if (!data?.AbstractText && (!data?.RelatedTopics || data.RelatedTopics.length === 0)) {
          msg += `No direct answer found.\n`
        }
        msg += `Open Google: https://www.google.com/search?q=${encodeURIComponent(text)}\n🩸 BLOOD POISON`
        await reply(msg)
      } catch {
        await reply(`🔍 *GOOGLE - ${text}*\n\nOpen: https://www.google.com/search?q=${encodeURIComponent(text)}\n🩸 BLOOD POISON`)
      }
    }
  },

  {
    name: "image",
    alias: ["images"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .image <search>\nExample: .image cat`)
      try {
        // Wikimedia Commons - FREE, no key, real images
        const res = await axios.get(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(text)}&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=800&format=json`, { timeout: 15000 })
        const pages = res.data?.query?.pages ? Object.values(res.data.query.pages) : []
        const images = pages.filter(p => p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url)
        if (images.length === 0) {
          // Fallback: Unsplash source - direct image
          const unsplashUrl = `https://source.unsplash.com/800x600/?${encodeURIComponent(text)}`
          await sock.sendMessage(from, { image: { url: unsplashUrl }, caption: `🖼️ *IMAGE - ${text}*\nSource: Unsplash\n🩸 BLOOD POISON` }, { quoted: m })
          return
        }
        const img = images[Math.floor(Math.random() * images.length)]
        const url = img.imageinfo[0].thumburl || img.imageinfo[0].url
        await sock.sendMessage(from, { image: { url }, caption: `🖼️ *IMAGE - ${text}*\nTitle: ${img.title.replace('File:', '')}\nSource: Wikimedia Commons\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Image search failed: ${e.message}\nTry: https://www.google.com/search?tbm=isch&q=${encodeURIComponent(text)}`) }
    }
  },

  {
    name: "wikipedia",
    alias: ["wiki"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .wiki <topic>\nExample: .wiki Nigeria`)
      try {
        const res = await axios.get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(text)}`, { timeout: 15000 })
        const data = res.data
        if (!data || data.type === 'https://mediawiki.org/wiki/HyperSwitch/errors/not_found') return reply(`❌ No Wikipedia page found for: ${text}`)
        let msg = `📚 *WIKIPEDIA - ${data.title}*\n\n${data.extract || 'No description'}\n\n🔗 Read more: ${data.content_urls?.desktop?.page || 'https://en.wikipedia.org/wiki/' + encodeURIComponent(text)}\n🩸 BLOOD POISON`
        if (data.thumbnail?.source) {
          await sock.sendMessage(from, { image: { url: data.thumbnail.source }, caption: msg }, { quoted: m })
        } else {
          await reply(msg)
        }
      } catch (e) { await reply(`❌ Wikipedia failed: ${e.message}`) }
    }
  },

  {
    name: "weather",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const city = text || "Lagos"
      try {
        const res = await axios.get(`https://wttr.in/${encodeURIComponent(city)}?format=j1`, { timeout: 15000 })
        const current = res.data?.current_condition?.[0]
        const area = res.data?.nearest_area?.[0]
        if (!current) throw new Error('No data')
        const temp = current.temp_C
        const feels = current.FeelsLikeC
        const desc = current.weatherDesc?.[0]?.value || 'Unknown'
        const humidity = current.humidity
        const wind = current.windspeedKmph
        const windDir = current.winddir16Point
        const visibility = current.visibility
        const cityName = area?.areaName?.[0]?.value || city
        const country = area?.country?.[0]?.value || ''
        await reply(`🌤️ *WEATHER - ${cityName}, ${country}*\n\n🌡️ Temperature: ${temp}°C\n🤔 Feels Like: ${feels}°C\n☁️ Condition: ${desc}\n💧 Humidity: ${humidity}%\n💨 Wind: ${wind} km/h ${windDir}\n👁️ Visibility: ${visibility} km\n\nUpdated: ${new Date().toLocaleString()}\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Weather failed for ${city}. Check city name.\nExample: .weather Lagos`) }
    }
  },

  {
    name: "news",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      const topic = text || "Nigeria"
      try {
        const key = process.env.NEWS_API_KEY
        if (!key) {
          const res = await axios.get(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(topic)}&tags=story&hitsPerPage=5`, { timeout: 15000 })
          const hits = res.data?.hits || []
          if (hits.length === 0) return reply(`📰 No news found for: ${topic}`)
          let msg = `📰 *NEWS - ${topic}*\n\n`
          hits.forEach((h, i) => { msg += `${i + 1}. ${h.title}\n🔗 ${h.url || 'No link'}\n👤 By: ${h.author} | 💬 ${h.num_comments || 0} comments\n\n` })
          return reply(msg + `🩸 BLOOD POISON`)
        }
        const res = await axios.get(`https://newsapi.org/v2/everything?q=${encodeURIComponent(topic)}&sortBy=publishedAt&pageSize=5&apiKey=${key}`, { timeout: 15000 })
        const articles = res.data?.articles || []
        if (articles.length === 0) return reply(`📰 No news found for: ${topic}`)
        let msg = `📰 *NEWS - ${topic}*\n\n`
        articles.forEach((a, i) => { msg += `${i + 1}. *${a.title}*\n${a.description || ''}\n🔗 ${a.url}\n📰 Source: ${a.source?.name}\n\n` })
        await reply(msg + `🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ News failed: ${e.message}`) }
    }
  },

  {
    name: "github",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .github <search>\nExample: .github baileys`)
      try {
        const res = await axios.get(`https://api.github.com/search/repositories?q=${encodeURIComponent(text)}&per_page=5`, { headers: { 'User-Agent': 'BLOOD-POISON-BOT' }, timeout: 15000 })
        const repos = res.data?.items || []
        if (repos.length === 0) return reply(`❌ No GitHub repos found for: ${text}`)
        let msg = `🐙 *GITHUB - ${text}*\n\n`
        repos.forEach((r, i) => { msg += `${i + 1}. *${r.full_name}*\n${r.description || 'No description'}\n⭐ Stars: ${r.stargazers_count} | 🍴 Forks: ${r.forks_count} | 📝 Language: ${r.language || 'Unknown'}\n🔗 ${r.html_url}\n\n` })
        await reply(msg + `🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ GitHub failed: ${e.message}`) }
    }
  },

  {
    name: "npm",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .npm <package>\nExample: .npm baileys`)
      try {
        const res = await axios.get(`https://registry.npmjs.org/${encodeURIComponent(text)}`, { timeout: 15000 })
        const data = res.data
        const latest = data?.['dist-tags']?.latest
        const versionInfo = data?.versions?.[latest]
        await reply(`📦 *NPM - ${data.name}*\n\nVersion: ${latest}\nDescription: ${data.description || 'No description'}\nAuthor: ${data.author?.name || 'Unknown'}\nLicense: ${versionInfo?.license || 'Unknown'}\nHomepage: ${data.homepage || 'None'}\nDownloads: Check https://www.npmjs.com/package/${data.name}\n\nInstall: npm install ${data.name}\n🩸 BLOOD POISON`)
      } catch { await reply(`❌ Package not found: ${text}\nCheck: https://www.npmjs.com/package/${text}`) }
    }
  },

  {
    name: "movie",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .movie <movie name>\nExample: .movie Avatar`)
      try {
        const key = process.env.OMDB_KEY
        if (!key) {
          const res = await axios.get(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(text)}`, { timeout: 15000 })
          const show = res.data?.[0]?.show
          if (!show) return reply(`❌ No movie/show found for: ${text}`)
          const clean = (show.summary || '').replace(/<[^>]*>/g, '')
          await reply(`🎬 *MOVIE / SHOW - ${show.name}*\n\nRating: ${show.rating?.average || 'N/A'}\nGenres: ${(show.genres || []).join(', ') || 'Unknown'}\nLanguage: ${show.language || 'Unknown'}\nStatus: ${show.status || 'Unknown'}\nPremiered: ${show.premiered || 'Unknown'}\nSummary: ${clean.slice(0, 500)}\n🔗 ${show.url}\n🩸 BLOOD POISON`)
          return
        }
        const res = await axios.get(`https://www.omdbapi.com/?t=${encodeURIComponent(text)}&apikey=${key}`, { timeout: 15000 })
        if (res.data?.Response === 'False') return reply(`❌ Movie not found: ${text}`)
        const d = res.data
        await reply(`🎬 *MOVIE - ${d.Title}*\n\nYear: ${d.Year}\nRated: ${d.Rated}\nGenre: ${d.Genre}\nDirector: ${d.Director}\nActors: ${d.Actors}\nPlot: ${d.Plot}\nIMDB: ${d.imdbRating}/10\nLanguage: ${d.Language}\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Movie search failed: ${e.message}`) }
    }
  },

  {
    name: "anime",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .anime <anime name>\nExample: .anime Naruto`)
      try {
        const res = await axios.get(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(text)}&limit=3`, { timeout: 15000 })
        const list = res.data?.data || []
        if (list.length === 0) return reply(`❌ No anime found for: ${text}`)
        const a = list[0]
        let msg = `🍥 *ANIME - ${a.title}*\n\nEnglish: ${a.title_english || 'N/A'}\nEpisodes: ${a.episodes || 'Unknown'}\nStatus: ${a.status || 'Unknown'}\nScore: ${a.score || 'N/A'}/10\nGenres: ${(a.genres || []).map(g => g.name).join(', ')}\nSynopsis: ${(a.synopsis || '').slice(0, 400)}\n🔗 ${a.url}\n🩸 BLOOD POISON`
        if (a.images?.jpg?.image_url) await sock.sendMessage(from, { image: { url: a.images.jpg.image_url }, caption: msg }, { quoted: m })
        else await reply(msg)
      } catch (e) { await reply(`❌ Anime failed: ${e.message}`) }
    }
  },

  {
    name: "lyrics",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .lyrics <artist> - <song>\nExample: .lyrics Asake - Lonely At The Top`)
      try {
        const parts = text.split('-')
        let artist = '', title = text
        if (parts.length >= 2) { artist = parts[0].trim(); title = parts.slice(1).join('-').trim() }
        const res = await axios.get(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`, { timeout: 15000 })
        const lyrics = res.data?.lyrics
        if (!lyrics) return reply(`❌ Lyrics not found for: ${text}\nTry format: .lyrics Artist - Song`)
        await reply(`🎵 *LYRICS - ${artist} - ${title}*\n\n${lyrics.slice(0, 3500)}\n\n🩸 BLOOD POISON`)
      } catch { await reply(`❌ Lyrics not found for: ${text}\nTry: .lyrics Artist - Song`) }
    }
  },

  {
    name: "dictionary",
    alias: ["define", "meaning"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .dictionary <word>\nExample: .dictionary love`)
      const word = text.trim().split(' ')[0]
      try {
        const res = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { timeout: 15000 })
        const entry = res.data?.[0]
        if (!entry) return reply(`❌ No definition found for: ${word}`)
        const meaning = entry.meanings?.[0]
        const def = meaning?.definitions?.[0]
        const phonetic = entry.phonetic || entry.phonetics?.[0]?.text || 'N/A'
        const example = def?.example || 'No example'
        const synonyms = def?.synonyms?.slice(0, 3).join(', ') || 'None'
        await reply(`📖 *DICTIONARY - ${entry.word}*\n\nPronunciation: ${phonetic}\nPart of Speech: ${meaning?.partOfSpeech || 'Unknown'}\nDefinition: ${def?.definition || 'No definition'}\nExample: ${example}\nSynonyms: ${synonyms}\n\n🩸 BLOOD POISON`)
      } catch { await reply(`❌ Word not found: ${word}`) }
    }
  },

  {
    name: "book",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .book <book name>\nExample: .book Things Fall Apart`)
      try {
        const res = await axios.get(`https://openlibrary.org/search.json?q=${encodeURIComponent(text)}&limit=3`, { timeout: 15000 })
        const docs = res.data?.docs || []
        if (docs.length === 0) return reply(`❌ No book found for: ${text}`)
        let msg = `📚 *BOOK SEARCH - ${text}*\n\n`
        docs.forEach((b, i) => { msg += `${i + 1}. *${b.title}*\nAuthor: ${(b.author_name || []).join(', ') || 'Unknown'}\nYear: ${b.first_publish_year || 'Unknown'}\nISBN: ${(b.isbn || [])[0] || 'N/A'}\n\n` })
        await reply(msg + `🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Book search failed: ${e.message}`) }
    }
  },

  {
    name: "website",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .website <url>\nExample: .website google.com`)
      let url = text.trim()
      if (!url.startsWith('http')) url = 'https://' + url
      try {
        const res = await axios.get(url, { timeout: 10000, maxRedirects: 3 })
        const titleMatch = res.data?.toString().match(/<title>(.*?)<\/title>/i)
        const title = titleMatch ? titleMatch[1] : 'No title'
        await reply(`🌐 *WEBSITE*\n\nURL: ${url}\nTitle: ${title}\nStatus: ${res.status} OK\nContent Type: ${res.headers['content-type'] || 'Unknown'}\nSize: ${(JSON.stringify(res.data).length / 1024).toFixed(2)} KB\n\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Website check failed: ${e.message}\nURL: ${url}`) }
    }
  },

  {
    name: "domain",
    alias: ["whois"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .domain <domain>\nExample: .domain google.com`)
      const domain = text.trim().replace('https://', '').replace('http://', '').split('/')[0]
      try {
        const res = await axios.get(`https://rdap.org/domain/${encodeURIComponent(domain)}`, { timeout: 15000 })
        const d = res.data
        const registrar = d?.entities?.find(e => e.roles?.includes('registrar'))?.vcardArray?.[1]?.find(v => v[0] === 'fn')?.[3] || 'Unknown'
        const created = d?.events?.find(e => e.eventAction === 'registration')?.eventDate || 'Unknown'
        const expires = d?.events?.find(e => e.eventAction === 'expiration')?.eventDate || 'Unknown'
        const status = (d?.status || []).join(', ') || 'Unknown'
        await reply(`🌐 *DOMAIN - ${domain}*\n\nRegistrar: ${registrar}\nCreated: ${created}\nExpires: ${expires}\nStatus: ${status}\nNameservers: ${(d?.nameservers || []).map(n => n.ldhName).join(', ') || 'Unknown'}\n\n🩸 BLOOD POISON`)
      } catch { await reply(`❌ Domain info not found for: ${domain}\nCheck spelling and try again.`) }
    }
  },

  // ── NEW: ADDED MISSING ──
  {
    name: "quote",
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      try {
        const res = await axios.get(`https://api.quotable.io/random`, { timeout: 10000 })
        await reply(`💬 *QUOTE*\n\n"${res.data.content}"\n\n- ${res.data.author}\n🩸 BLOOD POISON`)
      } catch {
        // Fallback local quotes - no API needed
        const quotes = [
          { t: "Success is not final, failure is not fatal: it is the courage to continue that counts.", a: "Winston Churchill" },
          { t: "The best way to predict the future is to create it.", a: "Abraham Lincoln" },
          { t: "Do not wait to strike till the iron is hot; but make it hot by striking.", a: "W.B. Yeats" }
        ]
        const q = quotes[Math.floor(Math.random() * quotes.length)]
        await reply(`💬 *QUOTE*\n\n"${q.t}"\n\n- ${q.a}\n🩸 BLOOD POISON`)
      }
    }
  },

]
