import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProjectsResponse } from '../../shared/api'
import { listAlerts, saveAlert, type AlertStore } from '../../server/alerts'
import { nextMonday } from '../../server/catalog'
import { handle } from '../../server/http'
import { listProjects } from '../../server/projects'

const NOW = new Date('2027-01-06T12:00:00Z')

const getProjects = (query = '', init?: RequestInit) =>
  handle(() => listProjects(new Request(`https://x.test/api/projects${query}`, init), NOW))

describe('GET /api/projects', () => {
  it('serves one project in each state by default', async () => {
    const response = await getProjects()
    const { projects } = (await response.json()) as ProjectsResponse
    expect(projects.map((p) => p.availability.kind).toSorted()).toEqual([
      'empty', 'limit', 'open', 'paused',
    ])
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it.each(['open', 'empty', 'paused', 'limit'])('serves every project as %s', async (scenario) => {
    const response = await getProjects(`?scenario=${scenario}`)
    const { projects } = (await response.json()) as ProjectsResponse
    expect(new Set(projects.map((p) => p.availability.kind))).toEqual(new Set([scenario]))
  })

  it('sends tasks only for projects that are open', async () => {
    const { projects } = (await (await getProjects()).json()) as ProjectsResponse
    for (const { availability, tasks } of projects) {
      expect(tasks.length > 0).toBe(availability.kind === 'open')
    }
  })

  it.each([
    ['?scenario=nope', 'GET', 400, 'invalid_scenario'],
    ['?scenario=error', 'GET', 503, 'simulated_outage'],
    ['', 'POST', 405, 'method_not_allowed'],
  ])('%s %s returns %i', async (query, method, status, code) => {
    const response = await getProjects(query, { method })
    expect(response.status).toBe(status)
    expect(await response.json()).toMatchObject({ error: { code } })
  })
})

describe('nextMonday', () => {
  it.each([
    ['2027-01-10T23:59:59Z', '2027-01-11'], // Sunday
    ['2027-01-11T00:00:00Z', '2027-01-18'], // Monday
    ['2026-12-29T08:00:00Z', '2027-01-04'], // Across the new year
  ])('from %s is %s', (from, expected) => {
    expect(nextMonday(new Date(from)).toISOString()).toBe(`${expected}T00:00:00.000Z`)
  })
})

function memoryStore(): AlertStore & { keys(): string[] } {
  const items = new Map<string, string>()
  return {
    get: async (key) => items.get(key) ?? null,
    set: async (key, value) => items.set(key, value),
    delete: async (key) => items.delete(key),
    keys: () => [...items.keys()],
  }
}

const cookieFrom = (response: Response) =>
  response.headers.get('set-cookie')?.split(';')[0] ?? ''

const getAlerts = (store: AlertStore, cookie = '') =>
  handle(() => listAlerts(new Request('https://x.test/api/alerts', { headers: { cookie } }), store))

const putAlert = (
  store: AlertStore,
  projectId: string,
  body: string,
  { cookie = '', type = 'application/json' } = {},
) =>
  handle(() =>
    saveAlert(
      new Request(`https://x.test/api/alerts/${projectId}`, {
        method: 'PUT',
        headers: { cookie, 'content-type': type },
        body,
      }),
      projectId,
      store,
    ),
  )

describe('/api/alerts', () => {
  it('remembers an alert for one visitor, then forgets it', async () => {
    const store = memoryStore()
    const first = await getAlerts(store)
    expect(await first.json()).toEqual({ projectIds: [] })
    const cookie = cookieFrom(first)

    const on = await putAlert(store, 'juniper', '{"enabled":true}', { cookie })
    expect(on.headers.get('set-cookie')).toBeNull()
    expect(await (await getAlerts(store, cookie)).json()).toEqual({ projectIds: ['juniper'] })

    const someoneElse = cookieFrom(await getAlerts(store))
    expect(await (await getAlerts(store, someoneElse)).json()).toEqual({ projectIds: [] })

    await putAlert(store, 'juniper', '{"enabled":false}', { cookie })
    expect(store.keys()).toEqual([])
  })

  it('replaces a visitor cookie that isn’t a UUID', async () => {
    const store = memoryStore()
    const response = await putAlert(store, 'juniper', '{"enabled":true}', {
      cookie: 'visitor=../someone-else',
    })
    expect(cookieFrom(response)).toMatch(/^visitor=[0-9a-f-]{36}$/)
    expect(store.keys()[0]).not.toContain('someone-else')
  })

  it.each([
    ['nope', '{"enabled":true}', 'application/json', 404, 'project_not_found'],
    ['juniper', '{"enabled":"yes"}', 'application/json', 400, 'invalid_body'],
    ['juniper', 'null', 'application/json', 400, 'invalid_body'],
    ['juniper', '{', 'application/json', 400, 'invalid_body'],
    ['juniper', '{"enabled":true}', 'text/plain', 415, 'unsupported_media_type'],
    ['juniper', `{"enabled":true,"x":"${'a'.repeat(300)}"}`, 'application/json', 413, 'body_too_large'],
  ])('rejects %s %s as %s with %i', async (projectId, body, type, status, code) => {
    const store = memoryStore()
    const response = await putAlert(store, projectId, body, { type })
    expect(response.status).toBe(status)
    expect(await response.json()).toMatchObject({ error: { code } })
    expect(store.keys()).toEqual([])
  })

  describe('when storage fails', () => {
    afterEach(() => vi.restoreAllMocks())

    it('returns a 500 without the internal message', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const broken = { ...memoryStore(), set: () => Promise.reject(new Error('secret detail')) }
      const response = await putAlert(broken, 'juniper', '{"enabled":true}')
      expect(response.status).toBe(500)
      expect(await response.text()).not.toContain('secret detail')
    })
  })
})
