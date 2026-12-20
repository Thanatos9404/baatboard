import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { stat } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { controls, canary } from './support.mjs'

// A fresh browser context, no previous visit, no HTTP server, and the network off.
export async function portable({ browser, engine }) {
  const context = await browser.newContext({ offline: true, viewport: { width: 390, height: 844 } })
  const p = await context.newPage()
  p.setDefaultTimeout(12000)
  const remote = [],
    faults = []
  const path = resolve('release/BaatBoard.html')
  const expected = pathToFileURL(path).href
  context.on('request', (r) => {
    if (!r.url().startsWith('blob:') && r.url() !== expected && !r.url().startsWith('data:'))
      remote.push(r.url().slice(0, 180))
  })
  p.on('pageerror', (e) => faults.push(e.message.slice(0, 120)))
  p.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('Content Security Policy'))
      faults.push(m.text().slice(0, 180))
  })
  try {
    await p.goto(expected)
    const { cmd, card, click, assertText, tab, board } = controls(p)
    await p.locator('[data-offline=portable]').waitFor()
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(Array.from(document.images).map((img) => img.decode()))
    })
    await card('pillow')
    await assertText('.speech-line strong[lang=hi]', 'मुझे तकिया चाहिए।')
    if (engine === 'chromium') {
      await p.evaluate(() => {
        window.filePlayed = false
        const play = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
          this.addEventListener(
            'playing',
            () => {
              window.filePlayed = true
            },
            { once: true },
          )
          return play.call(this)
        }
      })
      await click('[data-play=hi]')
      await p.waitForFunction(() => window.filePlayed)
    }
    await cmd('check')
    await cmd('correct')
    await tab('write')
    await p.locator('#own').fill(canary)
    await click('.write-pane .primary')
    await assertText('.own', canary)
    await p.reload()
    await board()
    assert.equal((await p.locator('body').innerText()).includes(canary), false)
    await click('.companion-links button:first-child')
    assert.equal(
      await p
        .locator('dialog a[download]')
        .evaluate((a) => a.href.startsWith('data:application/pdf;base64,JVBERi0')),
      true,
    )
    assert.deepEqual(remote, [])
    assert.deepEqual(faults, [])
    return { bytes: (await stat(path)).size, remoteRequests: remote.length, firstOpenOffline: true }
  } finally {
    await context.close()
  }
}
