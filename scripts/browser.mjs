import { chromium, firefox, webkit } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { touch, partner, oneSwitch, offline } from '../tests/browser/journeys.mjs'
import { privacy, unavailable, coldAudio, repair } from '../tests/browser/privacy.mjs'
import { changeRelease, upgrade } from '../tests/browser/upgrade.mjs'
import { layout, accessibility } from '../tests/browser/access.mjs'
import { longPress, landscape, startWithSpace, tapSwitch } from '../tests/browser/switch.mjs'
import { walkthrough } from '../tests/browser/demo.mjs'
import { portable } from '../tests/browser/file.mjs'
import { canary, pathFor } from '../tests/browser/support.mjs'

const engines = { chromium, firefox, webkit }
const names = process.argv.includes('--all') ? Object.keys(engines) : [process.env.BROWSER || 'chromium']
const suites = {
  touch,
  partner,
  oneSwitch,
  longPress,
  landscape,
  startWithSpace,
  tapSwitch,
  offline,
  privacy,
  unavailable,
  repair,
  coldAudio,
  layout,
  accessibility,
  upgrade,
  portable,
  walkthrough,
}
const only = process.env.SCENARIOS?.split(',')
if (only) for (const scenario of only) assert.ok(scenario in suites, 'Unknown scenario ' + scenario)
// Some native media stacks and service workers can reach the network despite
// a page-level offline flag. Deny real requests at the local preview server too.
const fence = { closed: false, denied: [], seen: [], failPath: null }
const barrier = {
  name: 'test-origin',
  configurePreviewServer(app) {
    app.middlewares.use((req, res, next) => {
      fence.seen.push(req.url)
      if (fence.closed || req.url === fence.failPath) {
        fence.denied.push(req.url)
        res.setHeader('Cache-Control', 'no-store')
        res.statusCode = 503
        res.end('Test origin is unavailable')
        return
      }
      if (changeRelease(fence, req, res)) return
      next()
    })
  },
}
const server = process.env.BOARD_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0 }, plugins: [barrier] })
const origin = new URL(process.env.BOARD_URL || 'http://127.0.0.1:' + server.httpServer.address().port)
  .origin
await mkdir('test-results', { recursive: true })

async function run(engine) {
  const browser = await engines[engine].launch({
    executablePath: process.env[engine.toUpperCase() + '_PATH'] || undefined,
  })
  const results = { engine, version: browser.version(), origin, scenarios: [] }
  try {
    console.log('Testing ' + engine + ' ' + browser.version() + ' at ' + origin)
    for (const [name, test] of Object.entries(suites)) {
      if (only && !only.includes(name)) continue
      if (
        (!server && ['unavailable', 'repair', 'upgrade', 'portable'].includes(name)) ||
        (name === 'upgrade' && engine !== 'chromium')
      )
        continue
      fence.release = null
      fence.mixed = 0
      fence.closed = false
      fence.denied = []
      fence.seen = []
      fence.failPath = null
      const start = Date.now()
      const context = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        reducedMotion: 'reduce',
        hasTouch: name === 'tapSwitch',
      })
      const page = await context.newPage()
      page.setDefaultTimeout(9500)
      const faults = []
      const requests = []
      context.on('request', (r) => {
        const href = r.url()
        const url = new URL(href)
        if (
          url.origin !== origin ||
          r.method() !== 'GET' ||
          (href + (r.postData() ?? '')).includes(canary)
        )
          faults.push('Unexpected traffic to ' + url.origin)
        requests.push({ url: href, method: r.method() })
      })
      page.on('pageerror', (e) => faults.push(e.message))
      await page.addInitScript(() => {
        window.heard = []
        window.mediaFailure = []
        const original = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
          this.addEventListener(
            'playing',
            () => window.heard.push(new URL(this.currentSrc || this.src).protocol),
            {
              once: true,
            },
          )
          this.addEventListener(
            'error',
            () => window.mediaFailure.push([this.error?.code, this.error?.message]),
            { once: true },
          )
          return original.call(this).catch((error) => {
            window.mediaFailure.push([error.name, error.message])
            throw error
          })
        }
      })
      try {
        await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 40000 })
        await page.locator('.board').waitFor()
        const details = await test({ browser, engine, context, page, origin, requests, server, fence })
        assert.deepEqual(faults, [])
        assert.deepEqual(
          fence.seen.filter((url) => url.includes(canary) || url.includes('.mp3')),
          [],
        )
        const elapsed = Date.now() - start
        console.log('PASS ' + name + ' (' + elapsed + ' ms)')
        results.scenarios.push({ name, passed: true, elapsed, details })
      } catch (error) {
        console.error('FAIL ' + name + ': ' + error.stack?.slice(0, 1450))
        results.scenarios.push({ name, passed: false, error: error.message?.slice(0, 500) })
        process.exitCode = 1
        await page
          .screenshot({ path: pathFor(engine, name + '-failure.png'), fullPage: true, timeout: 5000 })
          .catch(() => {})
      } finally {
        await context.close()
      }
    }
  } finally {
    await writeFile(pathFor(engine, 'summary.json'), JSON.stringify(results, null, 2) + '\n')
    await browser.close()
    console.log('Closed ' + engine)
  }
}
try {
  for (const engine of names) await run(engine)
} finally {
  if (server) {
    const closing = server.close()
    server.httpServer.closeAllConnections()
    await closing
  }
}
