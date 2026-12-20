import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { controls } from './support.mjs'
const require = createRequire(import.meta.url)

export async function layout({ page: p, engine }) {
  const { click, tab, mode, card, cmd } = controls(p)
  const errors = new Set()
  const heights = []
  let views = 0
  const widths =
    engine === 'chromium'
      ? [
          320, 344, 360, 375, 390, 412, 480, 570, 600, 740, 760, 768, 820, 940, 951, 1024, 1071, 1100,
          1191, 1280, 1366, 1440, 1920,
        ]
      : [320, 390, 768, 1024, 1280]
  async function check(view, name) {
    const [width, height] = view
    await p.setViewportSize({ width, height })
    const sample = await p.evaluate(async () => {
      await document.fonts.ready
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const failures = []
      const w = document.documentElement.clientWidth
      if (document.documentElement.scrollWidth > w + 1)
        failures.push('page overflow by ' + (document.documentElement.scrollWidth - w) + 'px')
      for (const node of document.querySelectorAll(
        '.app button, .app a, .app textarea, .app label, .app h1',
      )) {
        const r = node.getBoundingClientRect()
        if (!r.width || !r.height || node.classList.contains('skip')) continue
        const tag = (
          node.getAttribute('data-id') ||
          node.getAttribute('data-tab') ||
          node.innerText ||
          node.getAttribute('aria-label') ||
          node.className
        )
          .trim()
          .slice(0, 24)
        if (node.matches('button') && (r.width < 24 || r.height < 24))
          failures.push('small target ' + tag)
        if (r.left < -1 || r.right > w + 1) failures.push('offscreen ' + tag)
        if (node.matches('button') && node.scrollWidth > node.clientWidth + 2)
          failures.push('text overflow ' + tag)
      }
      return {
        failures,
        height: Math.round(document.querySelector('.tiles')?.getBoundingClientRect().bottom || 0),
      }
    })
    for (const error of sample.failures) errors.add(name + ' @' + width + ': ' + error)
    if (name === 'home' && [390, 1280, 1366].includes(width)) {
      heights.push([width, height, sample.height])
      if (sample.height > height) errors.add('Primary cards not fully visible @' + width)
    }
    views++
  }
  const viewport = (width) => [
    width,
    width === 1280 ? 720 : width === 1366 ? 768 : width < 600 ? 844 : 900,
  ]
  const sample = async (name) => {
    for (const width of widths) await check(viewport(width), name)
  }
  await sample('home')
  await tab('people')
  await sample('people')
  await click('.utilities button:first-child')
  await sample('hi')
  await card('interpreter')
  await cmd('check')
  for (const size of [
    [320, 568],
    [375, 667],
    [568, 320],
    [640, 360],
    [768, 1024],
    [1024, 768],
  ])
    await check(size, 'ask-hi')
  await cmd('correct')
  await tab('write')
  await p.locator('#own').fill('म'.repeat(140))
  await click('.write-pane .primary')
  await check([320, 568], 'long')
  await cmd('clear')
  await mode('partner')
  await check([320, 568], 'setup')
  await p.getByRole('radio').nth(2).check()
  await click('.setup .primary')
  await check([320, 568], 'partner')
  await check([390, 844], 'partner')
  await p.setViewportSize({ width: 390, height: 844 })
  await mode('switch')
  await click('.setup .primary')
  await check([320, 568], 'switch')
  await check([568, 320], 'switch')
  assert.equal(errors.size, 0, [...errors].slice(0, 12).join('\n'))
  return { views, heights }
}

export async function accessibility({ page: p }) {
  const { click, mode, tab, card, cmd } = controls(p)
  const src = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8')
  await p.evaluate(src)
  const screens = []
  const violations = []
  const audit = async (name) => {
    const summary = await p.evaluate(async () => {
      await document.fonts.ready
      const result = await window.axe.run({
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      })
      return {
        passed: result.passes.length,
        incomplete: result.incomplete.map((n) => n.id),
        problems: result.violations.map(
          (v) => v.id + ' ' + v.nodes[0]?.target + ' ' + v.nodes[0]?.failureSummary?.slice(0, 155),
        ),
      }
    })
    screens.push({ name, ...summary })
    if (summary.problems.length) violations.push([name, summary.problems])
  }
  await audit('initial')
  await p.setViewportSize({ width: 375, height: 812 })
  await click('.utilities button:first-child')
  await audit('Hindi')
  await click('.utilities button:first-child')
  await tab('write')
  await audit('write')
  await tab('needs')
  await click('.practice-cta')
  await p.waitForFunction(() => {
    const box = document.querySelector('.practice-note')?.getBoundingClientRect()
    return box && box.top >= 0 && box.bottom <= innerHeight
  })
  await audit('practice')
  await card('blanket')
  await audit('read-back')
  await cmd('check')
  await audit('reply')
  await cmd('unclear')
  await audit('unclear')
  await cmd('correct')
  await audit('retry')
  await card('help')
  await audit('help')
  await cmd('clear')
  await click('.utilities button:last-child')
  await audit('guide')
  await p.keyboard.press('Escape')
  await mode('partner')
  await audit('signals')
  await p.getByRole('radio').first().check()
  await click('.setup .primary')
  await audit('partner')
  await p.locator('.sequence button').filter({ hasText: 'Spell' }).click()
  await p.waitForTimeout(700)
  await click('[data-nav=pick]')
  await audit('spelling')
  await mode('switch')
  await audit('speed')
  await click('.setup .primary')
  await audit('switch')
  await click('[data-switch=pause]')
  await audit('paused')
  assert.equal(violations.length, 0, JSON.stringify(violations).slice(0, 1100))
  return screens
}
