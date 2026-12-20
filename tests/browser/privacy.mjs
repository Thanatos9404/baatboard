import assert from 'node:assert/strict'
import { canary, controls, pathFor } from './support.mjs'

export async function privacy({ page: p, engine, context, origin, requests }) {
  const { tab, click, assertText, cmd, board } = controls(p)
  await p.locator('[data-offline=ready]').waitFor({ timeout: 45000 })
  await p.setViewportSize({ width: 320, height: 640 })
  const value = canary + ' नमस्ते <b>blue</b> & ?'
  const messages = []
  p.on('console', (msg) => messages.push(msg.text()))
  await tab('write')
  await p.locator('#own').fill(value)
  await click('.write-pane .primary')
  await assertText('.own', value)
  await click('.message-top button')
  assert.equal(await p.locator('.flipped .own').count(), 1)
  await click('.message-top button')
  assert.equal(await p.locator('.own b').count(), 0)
  assert.equal(await p.locator('[data-play]').count(), 0)
  await cmd('check')
  await cmd('correct')
  assert.equal(await p.locator('#own').inputValue(), value)
  await click('.write-pane .primary')
  await p.emulateMedia({ media: 'print' })
  assert.ok(await p.locator('.paper').isVisible())
  assert.ok(!(await p.locator('.app').isVisible()))
  assert.ok(!(await p.locator('body').innerText()).includes(canary))
  assert.equal(await p.locator('.paper-quick>div').count(), 5)
  assert.equal(await p.locator('.paper-cards>div').count(), 18)
  if (engine === 'chromium') {
    const bytes = await p.pdf({
      path: pathFor(engine, 'print.pdf'),
      preferCSSPageSize: true,
      printBackground: true,
    })
    assert.equal((bytes.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length, 1)
    assert.equal(bytes.includes(Buffer.from(canary)), false)
  }
  await p.emulateMedia({ media: 'screen' })
  assert.equal(p.url(), origin + '/')
  const persisted = await p.evaluate(async () => {
    const names = await caches.keys()
    const keys = []
    for (const name of names) {
      const cache = await caches.open(name)
      const entries = await cache.keys()
      keys.push(...entries.map((e) => e.url))
    }
    return {
      keys,
      names,
      local: localStorage.length,
      session: sessionStorage.length,
      databases: typeof indexedDB.databases === 'function' ? (await indexedDB.databases()).length : null,
      state: history.state,
      windowName: window.name,
    }
  })
  assert.equal(persisted.names.length, 1)
  assert.equal(persisted.local, 0)
  assert.equal(persisted.session, 0)
  if (persisted.databases !== null) assert.equal(persisted.databases, 0)
  for (const key of persisted.keys) {
    const url = new URL(key)
    assert.equal(url.origin, origin)
    assert.equal(url.search, '')
    assert.match(
      url.pathname,
      /^\/(?:assets\/[a-zA-Z0-9._-]+|audio\.bin|art\/[a-z]+\.webp|[a-z0-9.-]+\.(?:png|webmanifest|svg|pdf|txt))?$/,
    )
  }
  assert.equal(persisted.keys.filter((k) => k.endsWith('/audio.bin')).length, 1)
  assert.equal(JSON.stringify(persisted).includes(canary), false)
  assert.equal(JSON.stringify(await context.storageState()).includes(canary), false)
  assert.equal(messages.join('').includes(canary), false)
  assert.equal(
    requests.some((r) => r.url.includes(canary)),
    false,
  )
  await p.reload({ waitUntil: 'domcontentloaded' })
  await board()
  await tab('write')
  assert.equal(await p.locator('#own').inputValue(), '')
  assert.equal((await p.locator('body').innerText()).includes(canary), false)
  await click('.companion-links button:last-child')
  const shared = await p.locator('dialog input').inputValue()
  assert.equal(shared, 'https://baatboard.vercel.app/')
  return {
    cachedFiles: persisted.keys.length,
    indexedDBChecked: persisted.databases !== null,
    print: engine === 'chromium' ? 'CSS and PDF' : 'print CSS',
  }
}

export async function unavailable({ page: p, engine, fence }) {
  const { card, cmd, at } = controls(p)
  await p.locator('[data-offline=ready]').waitFor({ timeout: 45000 })
  const before = await p.evaluate(async () => {
    const key = (await caches.keys()).find((n) => n.startsWith('baatboard-files-'))
    const cache = await caches.open(key)
    return cache.delete('/audio.bin')
  })
  assert.ok(before)
  fence.failPath = '/audio.bin'
  try {
    await p.reload({ waitUntil: 'domcontentloaded' })
    await p.locator('[data-offline=unavailable]').waitFor()
    await card('pillow')
    await p.locator('[data-play=hi]').click()
    await p.locator('.audio-error').waitFor()
    assert.equal(await p.locator('.speech-line strong[lang=hi]').innerText(), 'मुझे तकिया चाहिए।')
    await cmd('check')
    await cmd('unclear')
    await at('unsure')
  } finally {
    fence.failPath = null
  }
  assert.ok(fence.denied.includes('/audio.bin'))
  const status = await p.evaluate(async () => (await fetch('/audio.bin')).status)
  assert.equal(status, 200)
  await p.reload({ waitUntil: 'domcontentloaded' })
  await p.locator('[data-offline=ready]').waitFor()
  return { engine, removed: 'audio bank', textFallback: true, recovered: true }
}

// This runs in a separate clean context so the service worker cannot hide a
// per-phrase network request on first use or in restricted browsers.
export async function coldAudio({ browser, origin }) {
  const isolated = await browser.newContext({ serviceWorkers: 'block' })
  try {
    const page = await isolated.newPage()
    const requests = []
    page.on('request', (r) => requests.push(new URL(r.url()).pathname))
    await page.goto(origin)
    const { card, cmd, click } = controls(page)
    await card('pain')
    await click('[data-play=hi]')
    await page.waitForTimeout(480)
    await cmd('clear')
    await card('pillow')
    await click('[data-play=en]')
    await page.waitForTimeout(480)
    assert.deepEqual(
      requests.filter((x) => /pain|pillow|\.mp3$/.test(x)),
      [],
      'Server requests must not identify the selected phrase, even with workers disabled',
    )
    assert.equal(requests.filter((x) => x === '/audio.bin').length, 1)
    return { withoutServiceWorker: true, phraseRequests: 0 }
  } finally {
    await isolated.close()
  }
}

// Imitate eviction of an asset that is only used later, away from the
// initial route. Reopening online should repair the complete static set.
export async function repair({ page: p, fence, context }) {
  const ready = () => p.locator('[data-offline=ready]').waitFor({ timeout: 12000 })
  await ready()
  const drop = await p.evaluate(async () => {
    const [name] = await caches.keys()
    const c = await caches.open(name)
    const size = (await c.keys()).length
    const deleted = await c.delete('/board.pdf')
    return { size, deleted }
  })
  assert.ok(drop.deleted)
  await p.reload({ waitUntil: 'load' })
  await p.locator('[data-offline=ready], [data-offline=unavailable]').waitFor()
  assert.equal(
    await p.locator('[data-offline]').getAttribute('data-offline'),
    'ready',
    'Online recovery must also restore the paper fallback',
  )
  await ready()
  fence.closed = true
  await context.setOffline(true)
  try {
    const restored = await p.evaluate(async () => {
      const [name] = await caches.keys()
      const c = await caches.open(name)
      const result = await fetch('/board.pdf')
      return { size: (await c.keys()).length, signature: await (await result.blob()).slice(0, 5).text() }
    })
    assert.deepEqual(restored, { size: drop.size, signature: '%PDF-' })
    return { removed: 'board.pdf', recoveredWithoutOpening: true, disconnectedRead: true }
  } finally {
    fence.closed = false
    await context.setOffline(false)
  }
}
