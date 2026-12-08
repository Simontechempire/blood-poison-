const axios = require('axios')

const react = async (sock, from, m) => {
  try { await sock.sendMessage(from, { react: { text: '🩸', key: m.key } }) } catch {}
}

const GROQ_KEY = process.env.GROQ_API_KEY || ""
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile"

async function groqChat(prompt, system = "You are BLOOD POISON, a helpful WhatsApp AI assistant created by Faceless Tech. Answer clearly, helpfully, in simple English. Keep answers short and useful.") {
  if (!GROQ_KEY) throw new Error("GROQ_API_KEY not set. Add GROQ_API_KEY to .env - Get free key from https://console.groq.com/keys")
  const res = await axios.post(GROQ_URL, {
    model: GROQ_MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: prompt }
    ],
    temperature: 0.7,
    max_tokens: 1000,
    top_p: 1,
  }, {
    headers: { "Authorization": `Bearer ${GROQ_KEY}`, "Content-Type": "application/json" },
    timeout: 30000
  })
  return res.data?.choices?.[0]?.message?.content?.trim() || "No response from Groq."
}

async function groqImage(prompt) {
  // Groq has no image generation, so use Pollinations free image API with Groq prompt enhancement
  const enhanced = prompt
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhanced)}?width=1024&height=1024&seed=${Math.floor(Math.random() * 999999)}&nologo=true`
  const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 })
  return Buffer.from(res.data)
}

module.exports = [

  {
    name: "ai",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .ai <question>\nExample: .ai What is Nigeria capital?`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(text)
        await reply(`🩸 *BLOOD AI*\n\n${ans}\n\n_Model: ${GROQ_MODEL} | Powered by Groq_`)
      } catch (e) { await reply(`❌ AI failed: ${e.message}`) }
    }
  },

  {
    name: "gpt",
    alias: ["chatgpt"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .gpt <question>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(text, "You are GPT-style assistant, part of BLOOD POISON bot. Answer like ChatGPT - clear, structured, helpful.")
        await reply(`🤖 *GPT*\n\n${ans}\n\n_Powered by Groq - BLOOD POISON_`)
      } catch (e) { await reply(`❌ GPT failed: ${e.message}`) }
    }
  },

  {
    name: "gemini",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .gemini <question>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(text, "You are Gemini-style assistant. Answer creatively, with bullet points and examples.")
        await reply(`✨ *GEMINI*\n\n${ans}\n\n_Powered by Groq - BLOOD POISON_`)
      } catch (e) { await reply(`❌ Gemini failed: ${e.message}`) }
    }
  },

  {
    name: "claude",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .claude <question>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(text, "You are Claude-style assistant. Answer thoughtfully, balanced, with reasoning.")
        await reply(`🧠 *CLAUDE*\n\n${ans}\n\n_Powered by Groq - BLOOD POISON_`)
      } catch (e) { await reply(`❌ Claude failed: ${e.message}`) }
    }
  },

  {
    name: "llama",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .llama <question>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(text, "You are Llama AI, open-source assistant. Answer directly and simply.")
        await reply(`🦙 *LLAMA*\n\n${ans}\n\n_Model: ${GROQ_MODEL}_`)
      } catch (e) { await reply(`❌ Llama failed: ${e.message}`) }
    }
  },

  {
    name: "deepseek",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .deepseek <question>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(text, "You are DeepSeek-style assistant. Think step by step, show reasoning, then give final answer.")
        await reply(`🔍 *DEEPSEEK*\n\n${ans}\n\n_Powered by Groq - BLOOD POISON_`)
      } catch (e) { await reply(`❌ DeepSeek failed: ${e.message}`) }
    }
  },

  {
    name: "copilot",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .copilot <coding question>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(text, "You are Copilot, a coding assistant. Give code with explanation, in simple steps.")
        await reply(`💻 *COPILOT*\n\n${ans}`)
      } catch (e) { await reply(`❌ Copilot failed: ${e.message}`) }
    }
  },

  {
    name: "imagine",
    alias: ["draw"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .imagine <describe image>\nExample: .imagine A red dragon with blood theme`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        await reply(`🎨 Generating image: ${text}...`)
        const img = await groqImage(text)
        await sock.sendMessage(from, { image: img, caption: `🎨 *IMAGINED*\n\nPrompt: ${text}\n🩸 BLOOD POISON` }, { quoted: m })
      } catch (e) { await reply(`❌ Imagine failed: ${e.message}`) }
    }
  },

  {
    name: "vision",
    alias: ["describe"],
    run: async (sock, { from, m, reply }) => {
      await react(sock, from, m)
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const hasImage = quoted?.imageMessage || m.message?.imageMessage
      if (!hasImage) return reply(`❌ Reply to an image with .vision\nBot will describe what is in the image.`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        // Groq vision model
        const GROQ_VISION = "llama-3.2-11b-vision-preview"
        if (!GROQ_KEY) return reply(`❌ GROQ_API_KEY not set. Add to .env`)
        const stream = await sock.downloadMediaMessage({ message: { imageMessage: quoted?.imageMessage || m.message.imageMessage }, key: m.key })
        const buffer = Buffer.isBuffer(stream) ? stream : Buffer.from(stream)
        const base64 = buffer.toString('base64')
        const res = await axios.post(GROQ_URL, {
          model: GROQ_VISION,
          messages: [{ role: "user", content: [{ type: "text", text: "Describe this image in detail: what is in it, colors, people, objects, mood." }, { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64}` } }] }],
          max_tokens: 500,
        }, { headers: { "Authorization": `Bearer ${GROQ_KEY}`, "Content-Type": "application/json" }, timeout: 30000 })
        const desc = res.data?.choices?.[0]?.message?.content || "Could not describe image."
        await reply(`👁️ *VISION*\n\n${desc}\n\n🩸 BLOOD POISON`)
      } catch (e) { await reply(`❌ Vision failed: ${e.message}`) }
    }
  },

  {
    name: "ask",
    alias: ["answer"],
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .ask <question>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(text)
        await reply(`❓ *ASK*\n\nQ: ${text}\n\nA: ${ans}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "summarize",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .summarize <long text>\nExample: .summarize <paste long text>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(`Summarize this text in short bullet points, keep main points only:\n\n${text}`, "You are a summarizer. Summarize clearly in bullet points.")
        await reply(`📝 *SUMMARY*\n\n${ans}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "rewrite",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .rewrite <text to rewrite>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(`Rewrite this text to make it clearer, better grammar, same meaning:\n\n${text}`, "You are a rewriting assistant. Rewrite clearly.")
        await reply(`✍️ *REWRITTEN*\n\n${ans}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "grammar",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .grammar <sentence to fix>`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(`Fix grammar, spelling and punctuation of this text. Show corrected version, then list what was fixed:\n\n${text}`, "You are a grammar checker.")
        await reply(`📝 *GRAMMAR CHECK*\n\n${ans}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "translate",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .translate <language> | <text>\nExample: .translate French | Hello how are you\nExample: .translate Yoruba | Good morning`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const parts = text.split('|')
        let lang = "English"
        let content = text
        if (parts.length >= 2) { lang = parts[0].trim(); content = parts.slice(1).join('|').trim() }
        const ans = await groqChat(`Translate this text to ${lang}. Only give translation, no explanation:\n\n${content}`, "You are a translator. Only output translation.")
        await reply(`🌐 *TRANSLATE to ${lang}*\n\nOriginal: ${content}\nTranslation: ${ans}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "explain",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .explain <topic>\nExample: .explain What is photosynthesis`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(`Explain this topic simply, like explaining to a 12 year old, with examples:\n\n${text}`, "You are a teacher. Explain simply with examples.")
        await reply(`📚 *EXPLAIN*\n\n${ans}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

  {
    name: "code",
    run: async (sock, { from, m, text, reply }) => {
      await react(sock, from, m)
      if (!text) return reply(`❌ Usage: .code <what to code>\nExample: .code Write Python function to add two numbers`)
      try {
        await sock.sendPresenceUpdate('composing', from)
        const ans = await groqChat(`Write code for this request. Give code in code block, then short explanation of how it works:\n\n${text}`, "You are a coding assistant. Give working code.")
        await reply(`💻 *CODE*\n\n${ans}`)
      } catch (e) { await reply(`❌ Failed: ${e.message}`) }
    }
  },

]
