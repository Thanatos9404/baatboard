import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { controls, waitForPlayback, openBookmark } from './support.mjs'

export async function touch({ page: p, origin }) {
  const { click, card, cmd, at, board, tab, assertText } = controls(p)
  await p.setViewportSize({ width: 390, height: 844 })
  await board()
  assert.equal(await p.locator('dialog[open]').count(), 0)
  assert.equal(await p.locator('.tile').count(), 6)
  assert.equal(await p.locator('.quick-limit').isVisible(), true)
  await click('.practice-cta')
  await p.locator('.suggested[data-id=blanket]').waitFor()
  await card('blanket')
  await assertText('.speech-line strong', 'I need a blanket.')
  await click('.message-top button')
  assert.equal(await p.locator('.flipped').count(), 1)
  await cmd('check')
  await at('ask')
  await assertText('.message h1', 'Is this what you meant?')
  assert.equal(await p.locator('.flipped').count(), 0)
  await cmd('correct')
  await p.locator('.suggested[data-id=pillow]').waitFor()
  await card('pillow')
  await assertText('.speech-line strong', 'I need a pillow.')
  await assertText('.speech-line strong[lang=hi]', 'मुझे तकिया चाहिए।')
  await cmd('check')
  // Same-tick click should not pass. A new deliberate action can.
  await p.locator('[data-command=accept]').evaluate((button) => button.click())
  await at('ask')
  await p.locator('.message .notice').waitFor()
  await p.waitForTimeout(710)
  await cmd('accept')
  await at('checked')
  assert.match(await p.locator('.practice-note').innerText(), /corrected the mix-up/)
  await cmd('clear')
  await board()
  assert.equal(await p.locator('.practice-note').count(), 0)
  await tab('people')
  await card('nurse')
  assert.match(await p.locator('.caution').innerText(), /No call/)
  await cmd('check')
  await cmd('unclear')
  await at('unsure')
  assert.equal(await p.locator('[data-command=accept]').count(), 0)
  await cmd('again')
  await card('stop')
  await at('immediate')
  await assertText('.speech-line strong', 'Please stop.')
  assert.equal(await p.locator('[data-command=check]').count(), 0)
  await card('help')
  await at('immediate')
  assert.match(await p.locator('.instruction').innerText(), /cannot call or alert/)
  await cmd('clear')
  await tab('feelings')
  await click('.utilities button:first-child')
  assert.equal(await p.locator('html').getAttribute('lang'), 'hi')
  await card('cold')
  await assertText('.speech-line strong', 'मुझे ठंड लग रही है।')
  await click('.utilities button:first-child')
  await assertText('.speech-line strong', 'I feel cold.')
  await p.keyboard.press('Escape')
  await board()
  await p.locator('[data-id=okay]').focus()
  await p.keyboard.press('Enter')
  await at('show')
  assert.equal(await p.evaluate(() => document.activeElement.tagName), 'H1')
  await cmd('clear')
  await click('.utilities button:last-child')
  await p.locator('dialog[open]').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('dialog').waitFor({ state: 'detached' })
  for (const hash of ['hi', 'practice', 'hi-practice', 'yes', 'switch-yes']) {
    await openBookmark(p, origin, hash)
    await board()
    assert.equal(
      await p.locator('html').getAttribute('lang'),
      hash === 'hi' || hash === 'hi-practice' ? 'hi' : 'en',
    )
    assert.equal(
      await p.locator('.practice-note').count(),
      hash === 'practice' || hash === 'hi-practice' ? 1 : 0,
    )
    assert.equal(await p.locator('.readout').count(), 0)
  }
}

export async function partner({ page: p }) {
  const { click, mode, cmd, at, nav, assertText } = controls(p)
  await p.setViewportSize({ width: 360, height: 740 })
  await mode('partner')
  assert.ok(await p.locator('.setup .primary').isDisabled())
  await p.getByRole('radio').nth(1).check()
  await click('.setup .primary')
  await at('groups')
  await p.waitForTimeout(900)
  assert.equal(await p.locator('.sequence .current').innerText(), 'Needs')
  await nav('pick')
  await at('items')
  await p.locator('[data-nav=pick]').evaluate((button) => button.click())
  await at('items')
  await p.locator('.guard-hint').waitFor()
  await nav('next')
  await nav('prev')
  const point = async (text) => {
    await p.locator('.sequence button').filter({ hasText: text }).first().click()
    await p.waitForTimeout(700)
    await nav('pick')
  }
  await point('Blanket')
  await assertText('.speech-line strong', 'I need a blanket.')
  await cmd('check')
  assert.match(await p.locator('.signal').innerText(), /Look up for yes/)
  await cmd('correct')
  await at('items')
  await point('Pillow')
  await assertText('.speech-line strong', 'I need a pillow.')
  await cmd('check')
  await p.keyboard.press('Escape')
  await p.locator('.pause-view').waitFor()
  assert.equal(await p.locator('.speech-line').count(), 0)
  await click('.pause-view .primary')
  await at('ask')
  await p.waitForTimeout(710)
  await cmd('accept')
  await at('checked')
  await cmd('clear')
  await at('groups')
  await point('Spell')
  await point('अ आ इ')
  await point('त थ')
  await point('न')
  await point('Back')
  await point('मात्राएँ')
  await point('◌ा')
  await point('◌ा')
  await assertText('[data-draft]', 'ना')
  await point('Show message')
  await assertText('.own', 'ना')
  assert.equal(await p.locator('.play').count(), 0)
  await cmd('correct')
  await assertText('[data-draft]', 'ना')
  await point('Undo')
  await assertText('[data-draft]', 'न')
  await point('Discard')
  await at('groups')
}

export async function oneSwitch({ page: p }) {
  const { mode, click, at, assertText } = controls(p)
  await p.setViewportSize({ width: 390, height: 844 })
  await mode('switch')
  await p.locator('.speed-set label').first().click()
  await click('.setup .primary')
  await at('groups')
  const active = () => p.locator('.switch-target b').innerText()
  const waitFor = async (name) =>
    p.waitForFunction(
      (expected) => document.querySelector('.switch-target b')?.textContent === expected,
      name,
      { timeout: 27000 },
    )
  await p.waitForTimeout(720)
  await p.keyboard.down('Space')
  await at('items')
  await p.keyboard.down('Space')
  await p.waitForTimeout(840)
  await p.keyboard.down('Space')
  await at('items')
  await p.keyboard.up('Space')
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await p.locator('.pause-view').waitFor()
  await p.waitForTimeout(1700)
  await p.keyboard.press('Space')
  await at('items')
  assert.equal(await active(), 'Pain')
  await p.keyboard.press('Space')
  await at('items')
  await waitFor('Thirsty')
  await p.keyboard.press('Space')
  await at('show')
  await assertText('.speech-line strong', "I'm thirsty.")
  await p.waitForTimeout(720)
  await p.keyboard.press('Space')
  await at('ask')
  await waitFor("Yes, that's right")
  // Leave the option highlighted for a whole interval without touching a key.
  await waitFor('Clear message')
  await at('ask')
  await waitFor('No, try again')
  await p.keyboard.press('Space')
  await at('items')
  await p.waitForTimeout(700)
  await p.keyboard.press('Space')
  await at('show')
  await assertText('.speech-line strong', "I'm in pain.")
  await p.waitForTimeout(700)
  await p.keyboard.press('Space')
  await at('ask')
  await waitFor("Yes, that's right")
  await p.keyboard.press('Space')
  await at('checked')
  await p.waitForTimeout(700)
  await p.keyboard.press('Space')
  await at('groups')
}

async function supportsLocalSpeech(p) {
  // Test the engine directly, with a known valid MP3 fixture and no app code.
  const bytes = Array.from(await readFile('recordings/yes-en.mp3'))
  return p.evaluate(async (data) => {
    const url = URL.createObjectURL(new Blob([Uint8Array.from(data)], { type: 'audio/mpeg' }))
    const element = new Audio(url)
    element.muted = true
    try {
      await element.play()
      return 'playable'
    } catch (e) {
      return e.name
    } finally {
      element.pause()
      URL.revokeObjectURL(url)
    }
  }, bytes)
}

export async function offline({ page: p, context, engine, fence, server }) {
  const { card, cmd, board, assertText, click } = controls(p)
  await p.locator('[data-offline=ready]').waitFor({ timeout: 48000 })
  const capability = await supportsLocalSpeech(p)
  const unsupported =
    process.platform === 'win32' && engine === 'webkit' && capability === 'NotSupportedError'
  if (!unsupported) assert.equal(capability, 'playable')
  fence.closed = true
  await context.setOffline(true)
  try {
    await p.reload({ waitUntil: 'domcontentloaded' })
    await board()
    await p.locator('[data-offline=offline]').waitFor()
    await card('pillow')
    await assertText('.speech-line strong[lang=hi]', 'मुझे तकिया चाहिए।')
    if (unsupported) {
      await click('[data-play=hi]')
      await p.locator('.audio-error').waitFor()
      await assertText('.speech-line strong', 'I need a pillow.')
      console.log(
        'LIMIT Windows WebKit failed the independent blob MP3 probe. Verified text fallback only.',
      )
    } else {
      await waitForPlayback(p, 'hi')
      await waitForPlayback(p, 'en')
    }
    await cmd('clear')
    await click('.companion-links button:first-child')
    await p.locator('dialog a[download]').waitFor()
    const evidence = await p.evaluate(async () => {
      const pdf = await fetch('/board.pdf')
      const signature = await (await pdf.blob()).slice(0, 5).text()
      const url = '/audio.bin'
      const all = new Uint8Array(await (await fetch(url)).arrayBuffer())
      const slice = async (header) => {
        const r = await fetch(url, { headers: { Range: header } })
        return [
          r.status,
          r.headers.get('Content-Range'),
          [...new Uint8Array(await r.arrayBuffer())].slice(0, 14),
        ]
      }
      const images = Array.from(document.querySelectorAll('.app img'))
      await Promise.all(images.map((img) => img.decode()))
      await document.fonts.ready
      return {
        signature,
        size: all.length,
        first: [...all.slice(2, 16)],
        end: [...all.slice(-9)],
        part: await slice('bytes=2-15'),
        suffix: await slice('bytes=-9'),
        missing: await slice('bytes=999999-'),
        fonts: [...document.fonts].filter((font) => font.status === 'loaded').length,
      }
    })
    assert.equal(evidence.signature, '%PDF-')
    assert.deepEqual(evidence.part, [206, 'bytes 2-15/' + evidence.size, evidence.first])
    assert.deepEqual(evidence.suffix, [
      206,
      'bytes ' + (evidence.size - 9) + '-' + (evidence.size - 1) + '/' + evidence.size,
      evidence.end,
    ])
    assert.equal(evidence.missing[0], 416)
    assert.ok(evidence.fonts >= 2)
    await p.keyboard.press('Escape')
    return {
      originBlocked: !!server,
      denied: fence.denied.slice(),
      playback: unsupported ? 'text fallback only' : 'hi + en',
      capability,
    }
  } finally {
    fence.closed = false
    await context.setOffline(false)
  }
}
