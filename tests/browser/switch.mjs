import assert from 'node:assert/strict'
import { controls, openBookmark } from './support.mjs'

// A person may take longer than one scan interval to lift a finger.
// No is first, Not sure is second and Yes is third on the reply screen.
export async function longPress({ page: p }) {
  const { mode, click, at, assertText } = controls(p)
  await p.setViewportSize({ width: 390, height: 844 })
  await mode('switch')
  await p.locator('.speed-set label').first().click()
  await click('.setup .primary')
  const button = p.locator('.switch-target')
  const choice = '.switch-target b'
  for (const name of ['Needs', 'Pain', 'Check together']) {
    await p.waitForTimeout(700)
    await assertText(choice, name)
    await p.keyboard.press('Space')
  }
  await at('ask')
  await assertText(choice, 'No, try again')
  await p.waitForTimeout(685)
  const rect = await button.boundingBox()
  const [x, y] = [rect.x + rect.width / 2, rect.y + rect.height / 2]
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.waitForTimeout(2780)
  const before = await p.locator(choice).textContent()
  assert.equal(await p.locator('[data-page=ask]').count(), 1)
  await p.mouse.up()
  const after = await p.locator('[data-page]').first().getAttribute('data-page')
  assert.deepEqual(
    { before, after },
    { before: 'No, try again', after: 'items' },
    'A slow release must never turn a rejection into an agreement',
  )
  await p.waitForTimeout(700)
  await p.mouse.down()
  await p.mouse.move(8, 152)
  await p.mouse.up()
  await at('items')
  await p.waitForFunction(() => document.querySelector('.switch-target b')?.textContent === 'Thirsty')
  return { heldMs: 2780, released: before, draggedOff: 'no selection' }
}

export async function landscape({ page: p }) {
  const { mode, click, at } = controls(p)
  await p.setViewportSize({ width: 568, height: 320 })
  await mode('switch')
  await p.locator('.speed-set label').last().click()
  await click('.setup .primary')
  const issues = []
  let count = 0
  const inspect = async (name, selector) => {
    for (const [width, height] of [
      [568, 320],
      [640, 360],
      [844, 390],
    ]) {
      await p.setViewportSize({ width, height })
      const failures = await p.evaluate(async (selector) => {
        await document.fonts.ready
        await new Promise((resolve) => requestAnimationFrame(resolve))
        const bar = document.querySelector('.switch-wrap').getBoundingClientRect()
        const nodes = [...document.querySelectorAll(selector)]
        if (!nodes.length) return ['missing ' + selector]
        return nodes.flatMap((node) => {
          const r = node.getBoundingClientRect()
          if (!r.width || r.bottom > bar.top + 1 || r.top < 0 || r.right > innerWidth + 1 || r.x < 0)
            return [
              node.className +
                ' ends at ' +
                Math.round(r.bottom) +
                ', controls at ' +
                Math.round(bar.top),
            ]
          return []
        })
      }, selector)
      if (failures.length) issues.push(name + ' ' + width + ' ' + failures.join(', '))
      count++
    }
  }
  await inspect('groups', '.group-icon,.group-preview')
  await p.waitForTimeout(700)
  await p.keyboard.press('Space')
  await at('items')
  await inspect('items', '.choice-hero')
  await p.waitForTimeout(700)
  await p.keyboard.press('Space')
  await at('show')
  await inspect('show', '.readout,.speech-line')
  await p.waitForTimeout(700)
  await p.keyboard.press('Space')
  await at('ask')
  await inspect('ask', '.readout,.speech-line')
  assert.deepEqual(
    issues,
    [],
    'The selected bilingual message must remain visible above the switch, even without scrolling. ' +
      issues.slice(0, 4).join(' / '),
  )
  return { views: count }
}

// A helper can bookmark a mode in advance. Opening a bookmark must never
// choose an option. The user can start the selected pace with Space alone.
export async function startWithSpace({ page: p, origin }) {
  for (const hash of ['switch', 'hi-switch']) {
    await openBookmark(p, origin, hash)
    await p.locator('.setup .primary').waitFor()
    assert.equal(await p.locator('html').getAttribute('lang'), hash === 'switch' ? 'en' : 'hi')
    assert.ok(await p.locator('.setup .primary').evaluate((btn) => document.activeElement === btn))
    assert.equal(await p.locator('.readout,.switch-target').count(), 0)
    await p.keyboard.press('Space')
    await p.locator('[data-page=groups]').waitFor()
    await p.waitForTimeout(710)
    await p.keyboard.press('Space')
    await p.locator('[data-page=items]').waitFor()
    await p.waitForTimeout(710)
    await p.keyboard.press('Space')
    await p.locator('[data-page=show]').waitFor()
    assert.equal(await p.locator('.speech-line strong[lang=hi]').innerText(), 'मुझे दर्द हो रहा है।')
  }
  return { languages: 2, controls: 'Space only' }
}
export async function tapSwitch({ page: p }) {
  const { mode, at } = controls(p)
  await p.setViewportSize({ width: 375, height: 812 })
  await mode('switch')
  await p.locator('.speed-set label').last().tap()
  await p.locator('.setup .primary').tap()
  for (const section of ['items', 'show', 'ask', 'items']) {
    await p.waitForTimeout(730)
    await p.locator('.switch-target').tap()
    await at(section)
  }
  return { input: 'browser touch emulation', correction: true }
}
