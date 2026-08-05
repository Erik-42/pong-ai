/**
 * Mini jar cookies pour NextAuth (Node sans dépendance).
 */
class CookieJar {
  constructor() {
    /** @type {Map<string, string>} */
    this.cookies = new Map()
  }

  /**
   * @param {string} url
   * @param {RequestInit} [init]
   */
  async fetch(url, init = {}) {
    const headers = new Headers(init.headers || {})
    if (this.cookies.size > 0) {
      headers.set(
        'cookie',
        [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
      )
    }
    const res = await fetch(url, { ...init, headers })
    const raw = res.headers.getSetCookie?.() || []
    // Node < 20 fallback
    const setCookie = raw.length
      ? raw
      : res.headers.get('set-cookie')
        ? [res.headers.get('set-cookie')]
        : []
    for (const line of setCookie) {
      if (!line) continue
      const part = line.split(';')[0]
      const eq = part.indexOf('=')
      if (eq === -1) continue
      const name = part.slice(0, eq).trim()
      const value = part.slice(eq + 1).trim()
      this.cookies.set(name, value)
    }
    return res
  }
}

module.exports = { CookieJar }
