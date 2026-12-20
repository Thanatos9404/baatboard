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
  await play.click()
  await p.waitForFunction(
    (expected) =>
      window.heard?.includes('/voice/pillow-' + expected + '.mp3') ||
      document.querySelector('.audio-error'),
    lang,
    { timeout: 6500 },
  )
  assert.equal(await p.locator('.audio-error').count(), 0, 'Recording should play')
  await play.click()
}
