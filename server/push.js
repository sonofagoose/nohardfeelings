// A tap on somebody's phone when the page is closed.
// The message is locked with that phone's own key, so whoever carries it there can't read it.
// RFC 8291 is how it's locked, RFC 8292 is how we say who we are.
const enc = new TextEncoder(), curve = { name: 'ECDH', namedCurve: 'P-256' }, signing = { name: 'ECDSA', namedCurve: 'P-256' }
export const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
export const un64 = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
const join = (...parts) => { const a = parts.map((x) => (typeof x === 'string' ? enc.encode(x) : new Uint8Array(x))), out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { out.set(x, i); i += x.length } return out }
const stretch = async (salt, key, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits']), n * 8))

export async function lock(text, to, { salt = crypto.getRandomValues(new Uint8Array(16)), pair } = {}) {
  const theirs = un64(to.p256dh); pair ||= await crypto.subtle.generateKey(curve, true, ['deriveBits'])
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, curve, false, []) }, pair.privateKey, 256)
  const key = await stretch(un64(to.auth), shared, join('WebPush: info\0', theirs, ours), 32)
  const box = await crypto.subtle.importKey('raw', await stretch(salt, key, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt'])
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: await stretch(salt, key, enc.encode('Content-Encoding: nonce\0'), 12) }, box, join(text, [2]))
  return join(salt, [0, 0, 16, 0, ours.length], ours, body)
}

// The only places a phone can ask us to knock: Google's, Mozilla's, Apple's and Microsoft's.
const CARRIERS = ['.googleapis.com', 'jmt17.google.com', '.push.services.mozilla.com', '.push.apple.com', '.notify.windows.com']
export function goodPlace(to, testing) {
  try {
    const u = new URL(to.endpoint)
    if (String(to.endpoint).length > 900 || un64(to.p256dh).length !== 65 || un64(to.auth).length !== 16) return null
    if (!(testing && u.hostname === '127.0.0.1') && (u.protocol !== 'https:' || u.port || u.username || !CARRIERS.some((c) => (c[0] === '.' ? u.hostname.endsWith(c) : u.hostname === c)))) return null
    return { endpoint: u.href, p256dh: String(to.p256dh), auth: String(to.auth) }
  } catch { return null }
}

export const newPair = async () => { const p = await crypto.subtle.generateKey(signing, true, ['sign', 'verify']); return { pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)), priv: await crypto.subtle.exportKey('jwk', p.privateKey) } }
// A pass that gets us through one carrier's door for half a day.
export async function pass(pair, where, site, now) {
  const part = (o) => b64(enc.encode(JSON.stringify(o))), claim = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: where, exp: Math.floor(now / 1000) + 12 * 3600, sub: site })
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('jwk', pair.priv, signing, false, ['sign']), enc.encode(claim))
  return `vapid t=${claim}.${b64(sig)}, k=${pair.pub}`
}

// Knock once. True if that phone's still there.
export async function knock(to, note, thePass) {
  const { ttl, tag, ...n } = note
  // written the plain way too, so an iPhone can show it even if it's thrown our page's helper away
  const body = await lock(JSON.stringify({ web_push: 8030, notification: { ...n, tag, lang: 'en', dir: 'ltr' }, app_badge: '1' }), to)
  const res = await fetch(to.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(9000), headers: { authorization: thePass, ttl: String(ttl), urgency: 'high', topic: b64(enc.encode(tag)).slice(0, 32), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream' }, body })
  await res.body?.cancel()
  if (!res.ok) console.warn('a tap was refused', new URL(to.endpoint).hostname, res.status)
  return ![403, 404, 410].includes(res.status)
}
