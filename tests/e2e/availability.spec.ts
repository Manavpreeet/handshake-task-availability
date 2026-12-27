import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const STATES = ['before', 'mixed', 'open', 'empty', 'paused', 'limit', 'loading'] as const

const card = (page: Page, name: string) => page.getByRole('listitem').filter({
  has: page.getByRole('heading', { name, level: 3 }),
})
const alertSwitch = (page: Page) =>
  page.getByRole('main').getByRole('switch', { name: 'Notify me when tasks open: Project Juniper' })
const choose = (page: Page, label: string) =>
  page.getByRole('radio', { name: label, exact: true }).check()

test('an empty project explains itself, saves an alert and announces new tasks', async ({ page }) => {
  await page.goto('/')
  await expect(card(page, 'Project Lantern').getByRole('link', { name: /Start task/ })).toBeVisible()
  await expect(card(page, 'Project Juniper').getByText('No tasks right now')).toBeVisible()
  await expect(card(page, 'Project Juniper').getByRole('link', { name: /Start task/ })).toHaveCount(0)
  await expect(card(page, 'Project Tidepool').getByText(/Your limit resets/)).toBeVisible()
  await expect(card(page, 'Project Marigold').getByText(/Expected back/)).toBeVisible()

  await card(page, 'Project Juniper').getByRole('link', { name: /View project/ }).click()
  await expect(page.getByRole('heading', { name: 'Project Juniper', level: 1 })).toBeFocused()
  await expect(page.getByText(/there’s no date for the next one/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Work on Project Lantern' })).toBeVisible()

  const saved = page.waitForResponse((r) => r.request().method() === 'PUT' && r.ok())
  await alertSwitch(page).click()
  await expect(alertSwitch(page)).toBeChecked()
  await saved

  await page.reload()
  await expect(alertSwitch(page)).toBeChecked()

  await choose(page, 'Tasks open')
  const notification = page.getByText('Simulated notification')
  await expect(notification).toBeVisible()
  await expect(page.getByText('5 tasks are open in Project Juniper')).toBeVisible()

  await choose(page, 'None right now')
  await expect(notification).toHaveCount(0)

  // Leave no stored preference behind.
  const removed = page.waitForResponse((r) => r.request().method() === 'PUT' && r.ok())
  await alertSwitch(page).click()
  await removed
  await expect(alertSwitch(page)).not.toBeChecked()
})

test('the before view leads to a list with no explanation', async ({ page }) => {
  await page.goto('/?state=before')
  await expect(page.getByRole('link', { name: /Start task/ })).toHaveCount(4)
  await card(page, 'Project Juniper').getByRole('link', { name: /Start task/ }).click()
  await expect(page.getByText('0 tasks', { exact: true })).toBeVisible()
  await expect(page.getByRole('main').getByRole('switch')).toHaveCount(0)
})

test('a failed load says so, and never looks like an empty list', async ({ page }) => {
  await page.goto('/?state=error')
  await expect(page.getByRole('heading', { name: 'Your projects didn’t load' })).toBeVisible()
  await expect(page.getByText('This doesn’t mean there are no tasks.')).toBeVisible()
  await choose(page, 'One of each')
  await expect(card(page, 'Project Lantern')).toBeVisible()
})

test('an alert that can’t be saved switches back and says why', async ({ page }) => {
  await page.route('**/api/alerts/juniper', (route) => route.abort())
  await page.goto('/projects/juniper')
  await alertSwitch(page).click()
  await expect(page.getByText('That change wasn’t saved.')).toBeVisible()
  await expect(alertSwitch(page)).not.toBeChecked()
})

for (const width of [375, 768, 1280]) {
  test(`every state fits at ${width}px, passes axe and logs nothing`, async ({ page }) => {
    const problems: string[] = []
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) problems.push(message.text())
    })
    page.on('pageerror', (error) => problems.push(error.message))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 900 })

    for (const state of STATES) {
      for (const path of ['/', '/projects/juniper']) {
        await page.goto(`${path}?state=${state}`)
        const ready = state === 'loading' ? /^Loading/ : /Project Juniper/
        await expect(page.getByRole('main').getByText(ready).first()).toBeVisible()
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow, `${path} ${state}`).toBe(0)
        // Netlify adds its own badge to live free-plan sites. It isn't ours to fix.
        const { violations } = await new AxeBuilder({ page })
          .exclude('#nl-badge-frame')
          .analyze()
        expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html]), `${path} ${state}`).toEqual([])
      }
    }
    expect(problems).toEqual([])
  })
}
