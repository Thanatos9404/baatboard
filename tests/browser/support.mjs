import assert from 'node:assert/strict'
export function controls(p) {
  const click = (selector) => p.locator(selector).first().click()
  return {
    click,
    mode: (name) => click('[data-mode="' + name + '"]'),
    card: (id) => click('.app [data-id="' + id + '"]'),
    tab: (topic) => click('[data-tab="' + topic + '"]'),
    cmd: (name) => click('[data-command="' + name + '"]'),
    nav: (name) => click('[data-nav="' + name + '"]'),
    at: (name) => p.locator('[data-page="' + name + '"]').waitFor(),
    board: () => p.locator('.board').waitFor(),
    assertText: async (selector, text) =>
      assert.equal(await p.locator(selector).first().innerText(), text),
  }
}

export const canary = 'LOCAL-FICTIONAL-OTTER-7482'
export const pathFor = (engine, name) => 'test-results/' + engine + '-' + name

export async function waitForPlayback(p, lang) {
  const play = p.locator('[data-play="' + lang + '"]')
  const count = await p.evaluate(() => window.heard.length)
  await play.click()
  await p.waitForFunction(
    (expected) =>
      (window.heard?.length > expected && window.heard.at(-1) === 'blob:') ||
      document.querySelector('.audio-error'),
    count,
    { timeout: 6500 },
  )
  assert.equal(
    await p.locator('.audio-error').count(),
    0,
    'Recording ' + lang + ' should play. ' + JSON.stringify(await p.evaluate(() => window.mediaFailure)),
  )
  await play.click()
}

// Fully open a bookmark. Switching only the fragment stays on the current
// page, while reloading mid-install can cancel WebKit's pending fetches.
export async function openBookmark(p, origin, hash) {
  const ready = () => p.locator('[data-offline=ready]').waitFor({ timeout: 45000 })
  await ready()
  await p.goto(origin + '/#' + hash)
  await p.reload({ waitUntil: 'load' })
  await ready()
}
