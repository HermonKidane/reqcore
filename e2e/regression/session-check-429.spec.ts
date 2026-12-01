import { test, expect } from '../fixtures'
import { waitForHydration } from '../helpers/hydration'

/**
 * Session check — a refused or failed get-session is not a sign-out.
 *
 * Found 1 Dec 2026: better-auth's built-in counter refused get-session after
 * 100 calls from one IP with no 10-second gap. The route middleware read the
 * refusal as "no session" and sent signed-in users to the sign-in page; a
 * sign-in right after stayed stuck there for the same reason.
 *
 * Two fixes, one test each:
 *  1. server — the per-navigation auth reads are exempt from that counter
 *  2. client — middleware keeps the user in place when the check fails
 */

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000'

test.describe('Session check under rate limiting', () => {
  test('120 quick session reads are all answered (no 429)', async ({ authenticatedPage }) => {
    const api = authenticatedPage.request
    const statuses: Record<number, number> = {}

    for (let i = 0; i < 120; i++) {
      const res = await api.get('/api/auth/get-session', { headers: { Origin: BASE } })
      statuses[res.status()] = (statuses[res.status()] ?? 0) + 1
    }

    expect(statuses).toEqual({ 200: 120 })
  })

  test('a refused session check does not send a signed-in user to sign-in', async ({ authenticatedPage }) => {
    const page = authenticatedPage
    await page.setViewportSize({ width: 1600, height: 900 })
    await waitForHydration(page)

    let refused = 0
    await page.route('**/api/auth/get-session*', async (route) => {
      refused++
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        headers: { 'X-Retry-After': '10' },
        body: JSON.stringify({ message: 'Too many requests. Please try again later.' }),
      })
    })

    // Client-side navigation: runs the auth + require-org middleware in the browser
    await page.locator('a[href$="/dashboard/tasks"]:visible').first().click()

    await expect(page).toHaveURL(/\/dashboard\/tasks/, { timeout: 30_000 })
    expect(refused, 'the session check was really refused').toBeGreaterThan(0)
    expect(page.url()).not.toContain('/auth/sign-in')
  })
})
