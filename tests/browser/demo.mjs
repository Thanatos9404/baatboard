import assert from 'node:assert/strict'

// Watch is an optional second page. Never prefetch the film on a board visit.
export async function walkthrough({ page: p, origin, requests }) {
  await p.locator('[data-offline=ready]').waitFor({ timeout: 45000 })
  assert.deepEqual(
    requests.filter((r) => new URL(r.url).pathname.startsWith('/demo/')),
    [],
  )
  const cached = await p.evaluate(async () => {
    const [name] = await caches.keys()
    const cache = await caches.open(name)
    return (await cache.keys()).map((r) => new URL(r.url).pathname)
  })
  assert.equal(
    cached.some((path) => path.startsWith('/demo/')),
    false,
  )
  await p.setViewportSize({ width: 320, height: 650 })
  await p.goto(origin + '/demo/')
  await p.locator('details[lang=hi] summary').click()
  await p.locator('details[lang=hi] ol').waitFor()
  assert.equal(await p.locator('details[lang=hi] li').count(), 6)
  assert.equal(await p.locator('[href="/#hi-practice"]').count(), 1)
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const video = p.locator('video')
  await video.evaluate(async (v) => {
    v.muted = true
    v.textTracks[0].mode = 'showing'
    await Promise.race([
      v.play(),
      new Promise((_, reject) => setTimeout(() => reject(Error('playback timeout')), 18000)),
    ])
  })
  await p.waitForFunction(() => {
    const v = document.querySelector('video')
    return (
      v.currentTime > 0.2 && v.textTracks[0].language === 'hi' && v.textTracks[0].cues?.length === 30
    )
  })
  const result = await video.evaluate((v) => {
    v.pause()
    return {
      seconds: v.duration,
      width: v.videoWidth,
      height: v.videoHeight,
      cssWidth: Math.floor(v.getBoundingClientRect().width),
      format: new URL(v.currentSrc).pathname.split('.').pop(),
    }
  })
  // Windows WebKit reports a decoded frame the size of the displayed
  // video (288px in this viewport). Check legible playback at actual size.
  assert.ok(result.width >= result.cssWidth && result.cssWidth >= 280, JSON.stringify(result))
  assert.ok(Math.abs(result.width / result.height - 16 / 9) < 0.025, JSON.stringify(result))
  assert.ok(Math.abs(result.seconds - 87) < 0.4)
  return { ...result, hindiCues: 30 }
}
