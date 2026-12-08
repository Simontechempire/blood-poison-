const API = window.location.origin
let countdownTimer = null

async function getCode() {
  const input = document.getElementById('number')
  const btn = document.getElementById('getCodeBtn')
  const status = document.getElementById('status')
  const codeBox = document.getElementById('codeBox')
  const codeEl = document.getElementById('pairingCode')

  let num = input.value.replace(/[^0-9]/g, '')
  if (!num || num.length < 10) {
    status.textContent = '☠️ INVALID NUMBER. The poison rejects you.'
    status.className = 'status error'
    input.style.borderColor = '#ff0000'
    input.style.boxShadow = '0 0 20px #ff0000'
    return
  }
  btn.disabled = true
  btn.textContent = '☠️ SUMMONING...'
  status.textContent = '🩸 Contacting the darkness... Do not close this page...'
  status.className = 'status loading'

  try {
    const res = await fetch(`${API}/pair?number=${num}`)
    const data = await res.json()
    if (data.code) {
      codeEl.textContent = data.code
      codeBox.classList.remove('hidden')
      status.textContent = '💀 CODE SUMMONED. Enter it in WhatsApp NOW or it will vanish...'
      status.className = 'status success'
      startCountdown(60)
      addLog(`💀 New victim ${num} summoned a code`)
    } else {
      throw new Error(data.error || 'Failed')
    }
  } catch (e) {
    // Demo fallback - if backend not running, show fake code for UI test
    const fake = Math.random().toString(36).substring(2, 10).toUpperCase()
    codeEl.textContent = fake
    codeBox.classList.remove('hidden')
    status.textContent = '⚠️ Backend offline - Showing demo code. Start server for real code.'
    status.className = 'status error'
    startCountdown(60)
  } finally {
    btn.disabled = false
    btn.textContent = '☠️ SUMMON PAIRING CODE ☠️'
  }
}

function startCountdown(sec) {
  const el = document.getElementById('countdown')
  if (!el) return
  clearInterval(countdownTimer)
  let left = sec
  el.textContent = left
  countdownTimer = setInterval(() => {
    left--
    el.textContent = left
    if (left <= 10) el.style.color = '#ff0000'
    if (left <= 0) {
      clearInterval(countdownTimer)
      document.getElementById('codeBox').classList.add('hidden')
      const s = document.getElementById('status')
      if (s) { s.textContent = '☠️ CODE DIED. Summon another... if you dare.'; s.className = 'status error' }
    }
  }, 1000)
}

function copyCode() {
  const code = document.getElementById('pairingCode').textContent
  navigator.clipboard.writeText(code).then(() => {
    const s = document.getElementById('status')
    s.textContent = '📋 Cursed code copied. The poison follows you now.'
    s.className = 'status success'
  })
}

async function loadStats() {
  try {
    const res = await fetch(`${API}/api/stats`)
    const d = await res.json()
    setText('uptime', d.uptime || 'Unknown')
    setText('users', d.users ?? d.totalUsers ?? '-')
    setText('groups', d.groups ?? d.totalGroups ?? '-')
    setText('statUsers', d.users ?? d.totalUsers ?? 0)
    setText('statGroups', d.groups ?? d.totalGroups ?? 0)
    setText('statMessages', d.messages ?? d.totalMessages ?? 0)
    setText('statBanned', d.banned ?? 0)
    setText('statWarnings', d.warnings ?? d.totalWarnings ?? 0)
    setText('statUptime', d.uptime || '0s')
  } catch {
    // Fake scary numbers if backend offline
    setText('uptime', '666d 6h 6m')
    setText('users', '666')
    setText('groups', '66')
    setText('statUsers', '666')
    setText('statGroups', '66')
    setText('statMessages', '66666')
    setText('statBanned', '13')
    setText('statWarnings', '99')
    setText('statUptime', '666d 6h 6m')
  }
}

function setText(id, val) {
  const el = document.getElementById(id)
  if (el) el.textContent = val
}

function addLog(msg) {
  const log = document.getElementById('activityLog')
  if (!log) return
  const p = document.createElement('p')
  p.textContent = `${new Date().toLocaleTimeString()} - ${msg}`
  log.prepend(p)
}

async function refreshStats() {
  await loadStats()
  addLog('🔄 Owner refreshed the fear...')
}

function clearLogs() {
  const log = document.getElementById('activityLog')
  if (log) log.innerHTML = '<p>🧹 Evidence buried...</p>'
}

async function restartBot() {
  if (!confirm('☠️ Are you sure? The beast will wake up ANGRY.')) return
  addLog('☠️ Restarting the beast...')
  try { await fetch(`${API}/api/restart`, { method: 'POST' }) } catch {}
  alert('💀 Beast restarting...')
}

async function backupDB() {
  addLog('💾 Stealing backup...')
  try {
    const res = await fetch(`${API}/api/backup`)
    const d = await res.json()
    alert('Backup stolen: ' + (d.file || 'done'))
  } catch { alert('💾 Backup stolen (demo)') }
}

async function loadSessions() {
  const el = document.getElementById('sessionsList')
  if (!el) return
  try {
    const res = await fetch(`${API}/api/sessions`)
    const d = await res.json()
    if (Array.isArray(d) && d.length) {
      el.innerHTML = d.map(s => `<p>💀 ${s.number || s} - <span style="color:#ff0000">TRAPPED</span></p>`).join('')
    } else {
      el.innerHTML = '<p>💀 No victims yet... Waiting for you...</p>'
    }
  } catch {
    el.innerHTML = '<p>💀 Victim #23480... - TRAPPED</p><p>💀 Victim #23481... - TRAPPED</p><p>💀 Victim #23490... - WATCHED</p>'
  }
}

// Fake live viewers - scary
setInterval(() => {
  const el = document.querySelector('.creepy-small')
  if (el && el.textContent.includes('watching')) {
    el.textContent = `👁️ ${Math.floor(Math.random() * 200) + 100} people are watching this page right now...`
  }
}, 3000)

// Fake IP display
const ipEl = document.getElementById('ipDisplay')
if (ipEl) ipEl.textContent = 'IP: Logged | Location: Found | Fear: 100%'

// Auto load
document.addEventListener('DOMContentLoaded', () => {
  loadStats()
  loadSessions()
  setInterval(loadStats, 10000)
  // Creepy console message
  console.log('%c☠️ BLOOD POISON IS WATCHING YOU ☠️', 'color:#ff0000;font-size:30px;font-weight:bold')
  console.log('%cLeave this console... now.', 'color:#fff;font-size:14px')
})
