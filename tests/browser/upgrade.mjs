import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { controls } from './support.mjs'

// Only the ephemeral test origin serves these controlled variants.
export function changeRelease(fence, req, res) {
  if (!fence.release) return false
  if (req.url === '/sw.js') {
    const original = readFileSync('dist/sw.js', 'utf8')
    const worker = original.replace(
      /const name = prefix \+ '[0-9a-f]+'/,
      "const name = prefix + '" + fence.release + "'",
    )
    assert.notEqual(original, worker)
    res.setHeader('Content-Type', 'text/javascript')
    res.setHeader('Cache-Control', 'no-store')
    res.end(worker)
    return true
  }
  if (fence.release === 'mixed' && req.url === '/board.pdf') {
    fence.mixed++
    res.setHeader('Content-Type', 'application/pdf')
    res.end('A completely different release')
    return true
  }
  return false
}
export async function upgrade({ context, page: p, origin, fence }) {
  const { card, assertText } = controls(p)
  await p.locator('[data-offline=ready]').waitFor({ timeout: 35000 })
  const original = await p.evaluate(() => caches.keys())
  assert.equal(original.length, 1)
  await card('pillow')
  const refresh = () =>
    p.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration()
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('No worker lifecycle event')), 15000)
        registration.addEventListener(
          'updatefound',
          () => {
            const version = registration.installing
            const check = () => {
              if (version.state === 'installed' || version.state === 'redundant') {
                clearTimeout(timer)
                resolve(version.state)
              }
            }
            version.addEventListener('statechange', check)
            check()
          },
          { once: true },
        )
        registration.update().catch(reject)
      })
    })
  try {
    fence.release = 'mixed'
    assert.equal(await refresh(), 'redundant')
    await p.waitForFunction(async () => {
      const r = await navigator.serviceWorker.getRegistration()
      return !r.installing && !r.waiting
    })
    assert.ok(fence.mixed > 0, 'the broken version must reach the browser')
    assert.deepEqual(await p.evaluate(() => caches.keys()), original)
    await assertText('.speech-line strong', 'I need a pillow.')
    fence.release = 'replacement'
    assert.equal(await refresh(), 'installed')
    await p.waitForFunction(
      async () => (await navigator.serviceWorker.getRegistration()).waiting !== null,
    )
    await p.locator('[data-offline=update]').waitFor()
    const candidates = await p.evaluate(() => caches.keys())
    assert.ok(candidates.includes('baatboard-files-replacement') && candidates.includes(original[0]))
    await assertText('.speech-line strong', 'I need a pillow.')
    await p.close()
    const reopened = await context.newPage()
    await reopened.goto(origin)
    await reopened.locator('[data-offline=ready]').waitFor()
    await reopened.waitForFunction(async () => (await caches.keys()).length === 1)
    assert.deepEqual(await reopened.evaluate(() => caches.keys()), ['baatboard-files-replacement'])
    assert.equal(await reopened.locator('.speech-line').count(), 0)
    await reopened.close()
    return { rejectedMixedRelease: true, protectedOpenMessage: true, oldCacheCleared: true }
  } finally {
    fence.release = null
  }
}
