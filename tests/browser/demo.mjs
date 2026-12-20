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
    // Reading the transcript may have scrolled the film off screen.
    // Keep playback visible and test the movie with sound enabled.
    v.scrollIntoView({ block: 'center' })
    v.muted = false
    const lang = Array.from(v.textTracks).find((t) => t.language === 'hi')
    lang.mode = 'showing'
    await Promise.race([
      v.play(),
      new Promise((_, reject) => setTimeout(() => reject(Error('playback timeout')), 18000)),
    ])
  })
  try {
    await p.waitForFunction(
      () => {
        const v = document.querySelector('video')
        const lang = Array.from(v.textTracks).find((t) => t.language === 'hi')
        return v.currentTime > 2 && lang?.cues?.length === 30 && lang.activeCues.length > 0
      },
      null,
      { timeout: 16000 },
    )
  } catch {
    const info = await video.evaluate((v) => ({
      currentTime: v.currentTime,
      source: v.currentSrc,
      duration: v.duration,
      ready: v.readyState,
      paused: v.paused,
      error: v.error?.message,
      tracks: [...v.textTracks].map((t) => [t.language, t.mode, t.cues?.length]),
    }))
    // Keep the failed playback as a failure. Probe the alternative file on
    // its own to distinguish a codec problem from a silent runner.
    const other = await video.evaluate(async (v) => {
      const extension = v.currentSrc.endsWith('.mp4') ? 'webm' : 'mp4'
      v.pause()
      v.src = '/demo/BaatBoard-demo.' + extension
      try {
        await Promise.race([
          v.play(),
          new Promise((_, reject) => setTimeout(() => reject(Error('timeout')), 5000)),
        ])
        await new Promise((resolve) => setTimeout(resolve, 2600))
        return { extension, time: v.currentTime, state: v.readyState }
      } catch (e) {
        return { extension, error: e.name }
      }
    })
    throw Error(
      'Expected playback beyond two seconds with 30 Hindi captions and a visible cue. ' +
        JSON.stringify({ info, other }),
    )
  }
  const result = await video.evaluate((v) => {
    v.pause()
    return {
      seconds: v.duration,
      played: v.currentTime,
      soundEnabled: !v.muted && v.volume > 0,
      width: v.videoWidth,
      height: v.videoHeight,
      cssWidth: Math.floor(v.getBoundingClientRect().width),
      format: new URL(v.currentSrc).pathname.split('.').pop(),
    }
  })
  // Windows WebKit reports a decoded frame the size of the displayed
  // video (288px in this viewport). Check playback at the displayed size.
  assert.ok(result.width >= result.cssWidth && result.cssWidth >= 280, JSON.stringify(result))
  assert.ok(Math.abs(result.width / result.height - 16 / 9) < 0.025, JSON.stringify(result))
  assert.equal(result.soundEnabled, true)
  assert.ok(Math.abs(result.seconds - 87) < 0.4)
  // Release native media and pending range requests before closing the engine.
  await video.evaluate((v) => {
    v.replaceChildren()
    v.load()
  })
  await p.goto('about:blank')
  return { ...result, hindiCues: 30 }
}
