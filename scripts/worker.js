/* The build replaces both placeholders. All paths are same-origin and root-relative. */
const hashes = __FILES__
const prefix = 'baatboard-files-'
const name = prefix + '__BUILD__'
const paths = Object.keys(hashes)
const absolute = (path) => new URL(path, self.location.origin).href

async function verified(path) {
  const response = await fetch(absolute(path), {
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  })
  if (response.status !== 200) throw Error('Missing offline asset ' + path)
  const bytes = await response.clone().arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const actual = btoa(String.fromCharCode(...new Uint8Array(digest)))
  if (actual !== hashes[path]) throw Error('Build changed before download completed')
  return response
}

// Populate an isolated version. An interrupted or mixed-version download cannot
// replace a working board. An open conversation keeps its original worker.
async function install() {
  const cache = await caches.open(name)
  try {
    for (let i = 0; i < paths.length; i += 8) {
      const part = paths.slice(i, i + 8)
      const responses = await Promise.all(part.map(verified))
      await Promise.all(part.map((path, index) => cache.put(absolute(path), responses[index])))
    }
  } catch (error) {
    await caches.delete(name)
    throw error
  }
}
self.addEventListener('install', (event) => event.waitUntil(install()))
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

async function absent(cache) {
  const urls = new Set((await cache.keys()).map((request) => request.url))
  return paths.filter((path) => !urls.has(absolute(path)))
}

// A browser can evict a rarely opened file, including the paper fallback.
// Restore only missing files from this exact build. Never replace a good
// entry with a newer version while someone is using the board.
let repairing
async function complete(online) {
  const cache = await caches.open(name)
  const missing = await absent(cache)
  if (!missing.length) return true
  if (!online) return false
  if (!repairing) {
    repairing = (async () => {
      for (const path of missing) {
        const response = await verified(path)
        await cache.put(absolute(path), response)
      }
    })().finally(() => {
      repairing = undefined
    })
  }
  await repairing
  return (await absent(cache)).length === 0
}
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'BAAT_STATUS' || !event.ports[0]) return
  event.waitUntil(
    complete(event.data.online === true)
      .catch(() => false)
      .then((ok) => {
        event.ports[0].postMessage({ complete: ok })
      }),
  )
})

// Offline viewers can request a range, for example while reading the paper PDF.
async function range(response, value) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(value)
  if (!match || (!match[1] && !match[2])) return response
  const bytes = await response.arrayBuffer()
  const size = bytes.byteLength
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1
  if (start > end || start >= size)
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } })
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
      'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Length': String(end - start + 1),
    },
  })
}

async function serve(path, requested) {
  const cache = await caches.open(name)
  const url = absolute(path)
  let response = await cache.match(url, { ignoreVary: true })
  if (!response) {
    try {
      response = await verified(path)
      await cache.put(url, response.clone()).catch(() => {})
    } catch {
      return new Response('This file is unavailable. Reconnect and reopen BaatBoard.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }
  }
  return requested ? range(response, requested) : response
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = url.pathname === '/index.html' ? '/' : url.pathname
  if (!Object.hasOwn(hashes, path)) return
  event.respondWith(serve(path, request.headers.get('Range')).catch(() => fetch(request)))
})
