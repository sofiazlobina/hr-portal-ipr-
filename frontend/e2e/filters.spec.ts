import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const plans = [
  { id: 1, status: 'approved', start_date: '2026-01-10', title: 'Проекты' },
  { id: 2, status: 'approved', start_date: '2026-01-02', title: 'Проекты' },
  { id: 3, status: 'draft', start_date: '2026-01-03', title: 'Проекты' },
  { id: 4, status: 'approved', start_date: '2026-02-01', title: 'Проекты' },
  { id: 5, status: 'approved', start_date: '2026-01-04', title: 'Аналитика' },
]
const departments = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  name: index === 10 ? 'Отдел аналитики' : `Команда ${String(index + 1).padStart(2, '0')}`,
}))

async function mockLists(page: Page) {
  const requests: URL[] = []
  await page.route((url) => url.pathname.startsWith('/api/'), async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/auth/login') return route.fulfill({ json: { access_token: 'demo', token_type: 'bearer' } })
    if (url.pathname === '/api/auth/me') {
      return route.fulfill({ json: { id: 1, email: 'employee@example.com', full_name: 'Сотрудник', role: 'employee' } })
    }

    requests.push(url)
    const params = url.searchParams
    const search = params.get('search')?.toLowerCase() ?? ''
    const min = Number(params.get('min_id') ?? 1)
    const max = Number(params.get('max_id') ?? Number.MAX_SAFE_INTEGER)
    const rows = url.pathname === '/api/departments/'
      ? departments.filter(({ id, name }) => id >= min && id <= max && name.toLowerCase().includes(search))
      : plans.filter((plan) => (
        plan.title.toLowerCase().includes(search)
        && plan.start_date >= (params.get('start_date_from') ?? '')
        && plan.start_date <= (params.get('start_date_to') ?? '9999-12-31')
        && (!params.get('status_filter') || plan.status === params.get('status_filter'))
      )).map((plan) => ({ ...plan, employee_id: 1, end_date: '2026-06-01', progress: 0 }))

    if (params.get('sort_by') === 'start_date') {
      rows.sort((a, b) => {
        if (!('start_date' in a) || !('start_date' in b)) return 0
        const order = params.get('sort_order') === 'desc' ? -1 : 1
        return order * a.start_date.localeCompare(b.start_date)
      })
    }
    const pageNumber = Number(params.get('page') ?? 1)
    const perPage = Number(params.get('per_page') ?? 10)
    const start = (pageNumber - 1) * perPage
    return route.fulfill({ json: {
      items: rows.slice(start, start + perPage),
      total: rows.length, page: pageNumber, per_page: perPage,
      total_pages: Math.ceil(rows.length / perPage),
    } })
  })
  return requests
}

async function enter(page: Page, url: string) {
  await page.goto(url)
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Рабочая почта').fill('employee@example.com')
  await page.getByLabel('Пароль').fill('example-password')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
}

test('shared plan URL restores filters and sort after login', async ({ page }) => {
  const requests = await mockLists(page)
  await enter(page, '/development-plans?search=Проекты&status_filter=approved&start_date_from=2026-01-01&start_date_to=2026-01-31&sort_by=start_date&sort_order=desc')
  const table = page.getByRole('table', { name: 'Список планов развития' })
  await expect(table.locator('tbody tr')).toHaveCount(2)
  await expect(table.locator('tbody tr').first()).toContainText('ИПР №1')
  await expect(page.getByLabel('Поиск', { exact: true })).toHaveValue('Проекты')
  await expect(page.getByLabel('Статус', { exact: true })).toHaveValue('approved')
  await expect(page.getByRole('list', { name: 'Активные фильтры' }).locator('li')).toHaveCount(4)
  expect(requests.at(-1)?.searchParams.get('start_date_to')).toBe('2026-01-31')
  const dateColumn = table.getByRole('columnheader', { name: 'Начало', exact: true })
  await expect(dateColumn).toHaveAttribute('aria-sort', 'descending')

  await dateColumn.getByRole('button').click()
  await expect(dateColumn).toHaveAttribute('aria-sort', 'ascending')
  await expect(page).toHaveURL(/sort_order=asc/)
  await expect(table.locator('tbody tr').first()).toContainText('ИПР №2')

  await page.getByRole('button', { name: 'Сбросить фильтры' }).click()
  await expect(table.locator('tbody tr')).toHaveCount(5)
  await expect(page.getByLabel('Поиск', { exact: true })).toHaveValue('')
  await expect(page.getByRole('list', { name: 'Активные фильтры' })).toHaveCount(0)
  expect(requests.at(-1)?.searchParams.get('sort_order')).toBe('asc')
})

test('department search waits for typing and resets the page', async ({ page }) => {
  const requests = await mockLists(page)
  const initial = new Date('2026-01-01T09:00:00Z')
  await page.clock.install({ time: initial })
  await page.clock.pauseAt(new Date(initial.getTime() + 1000))
  await enter(page, '/departments?page=2')
  await expect(page.getByText('Страница 2 из 2')).toBeVisible()
  const search = page.getByLabel('Поиск', { exact: true })

  await search.fill('анал')
  await page.clock.runFor(300)
  await search.fill('аналитики')
  await page.clock.runFor(499)
  expect(requests.filter((url) => url.searchParams.has('search'))).toHaveLength(0)

  await page.clock.runFor(1)
  await expect(page.getByText('Отдел аналитики', { exact: true })).toBeVisible()
  expect(requests.filter((url) => url.searchParams.has('search')).map((url) => url.searchParams.get('search'))).toEqual(['аналитики'])
  await expect(page.getByText('Страница 1 из 1')).toBeVisible()
  expect(new URL(page.url()).searchParams.has('page')).toBe(false)

  await page.getByLabel('ID до', { exact: true }).fill('10')
  await expect(page.getByText('Попробуйте сбросить фильтры.')).toBeVisible()
  await page.getByRole('button', { name: 'Убрать фильтр «ID до: 10»' }).click()
  await expect(page.getByText('Отдел аналитики', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click()
  await expect(page.getByText('Страница 1 из 2')).toBeVisible()
})
