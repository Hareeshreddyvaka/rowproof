import assert from 'node:assert/strict'
import { firefox, webkit } from 'playwright'
import { preview } from 'vite'

// Exercise the same production files on other browser engines. WebGL availability
// is device-dependent, so either the auditorium or the functional 2D view is valid.
async function check(engine, url) {
  const browser = await engine.launch({ timeout: 15000 })
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' })
    const issues = []
    page.on('pageerror', error => issues.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400) issues.push(response.status() + ' ' + response.url())
    })
    page.setDefaultTimeout(10000)
    const click = name => page.getByRole('button', { name, exact: true }).click()
    await page.goto(url + '#room=bad&h=0&rows=1,2,3')
    await page.getByRole('alert').waitFor()
    await click('Dismiss')
    await page.locator('.stage, .flat-view').waitFor()
    await page.locator('.result-title').filter({ hasText: 'Text too small' }).waitFor()
    await page.locator('.seat-picker button').first().click()
    await page.locator('.result-title').filter({ hasText: 'Meets target' }).waitFor()
    await page.locator('.seat-picker button').last().click()
    await click('Create close-up')
    await click('Enlarge slide')
    await page.locator('.big-preview canvas').waitFor()
    await click('Close')
    await click('View original')
    await click('Room setup')
    await page.getByLabel('Back row').fill('2')
    await click('Apply room')
    await page.getByRole('alert').waitFor()
    await page.getByLabel('Back row').fill('11')
    await page.getByLabel('Room name').fill('A & B #7')
    await click('Apply room')
    await click('Share room')
    const link = await page.getByLabel('Room link').inputValue()
    assert.equal(new URLSearchParams(new URL(link).hash.slice(1)).get('room'), 'A & B #7')
    await click('Close')
    await page.reload()
    await page.locator('.venue').filter({ hasText: 'A & B #7' }).waitFor()
    const image = await page.locator('.preview canvas').evaluate(c => c.toDataURL('image/jpeg').split(',')[1])
    await click('Upload slide')
    await page.locator('input[type=file]').setInputFiles({
      name: 'workshop.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(image, 'base64')
    })
    await click('Measure letter')
    await page.getByLabel('Letter height').fill('25')
    await click('Apply slide')
    await click('Seat heatmap')
    await page.getByRole('button', { name: /Row 5, Middle/ }).click()
    await page.getByText('Row 5 · Middle').waitFor()
    assert.equal(await page.locator('.coverage-strip span').count(), 9)
    await click('Create close-up')
    await click('Seat view')
    await page.getByRole('button', { name: 'Download close-up' }).waitFor()
    await click('Compare slides')
    const slider = page.getByRole('slider', { name: 'Slide comparison divider' })
    await slider.press('ArrowLeft')
    assert.equal(await slider.inputValue(), '49')
    await click('Close comparison')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.setViewportSize({ width: 1024, height: 700 })
    await click('Room test')
    await click('Start test')
    await page.locator('.rt-code').waitFor()
    await page.keyboard.press('ArrowRight')
    await page.getByText('Round 2 / 8', { exact: true }).waitFor()
    await click('Close room test')
    assert.deepEqual(issues, [])
    console.log('PASS', engine.name(), browser.version(), 'room validation, sharing, JPEG upload, heatmap, close-up, keyboard and layout')
  } finally {
    await browser.close()
  }
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
try {
  for (const engine of [firefox, webkit]) await check(engine, server.resolvedUrls.local[0])
} finally {
  await server.close()
}
