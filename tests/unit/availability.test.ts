import { describe, expect, it } from 'vitest'
import {
  findNewlyOpen,
  findOpenAlternatives,
  getAvailability,
  type Availability,
  type AvailabilityKind,
  type ProjectFacts,
} from '../../shared/availability'

const NOW = new Date('2027-01-06T12:00:00Z')
const YESTERDAY = '2027-01-05T12:00:00.000Z'
const NEXT_WEEK = '2027-01-11T00:00:00.000Z'

const facts = (overrides: Partial<ProjectFacts> = {}): ProjectFacts => ({
  openTasks: 6,
  lastBatchAt: YESTERDAY,
  pause: null,
  weeklyLimit: null,
  ...overrides,
})
const limit = (used: number, resetsAt = NEXT_WEEK) => ({ cap: 10, used, resetsAt })

describe('getAvailability', () => {
  it('is open when there are tasks and no limit', () => {
    expect(getAvailability(facts(), NOW)).toEqual({ kind: 'open', openTasks: 6, claimable: 6 })
  })

  it('caps claimable tasks at what is left of the weekly limit', () => {
    expect(getAvailability(facts({ weeklyLimit: limit(8) }), NOW)).toMatchObject({
      kind: 'open', openTasks: 6, claimable: 2,
    })
  })

  it('never says more tasks are claimable than are open', () => {
    expect(getAvailability(facts({ openTasks: 1, weeklyLimit: limit(0) }), NOW)).toMatchObject({
      claimable: 1,
    })
  })

  it('is empty when the count is zero', () => {
    expect(getAvailability(facts({ openTasks: 0 }), NOW)).toEqual({
      kind: 'empty', lastBatchAt: YESTERDAY,
    })
  })

  it.each([[10], [11]])('reports the limit when %i of 10 tasks are used', (used) => {
    expect(getAvailability(facts({ weeklyLimit: limit(used) }), NOW)).toEqual({
      kind: 'limit', cap: 10, used, resetsAt: NEXT_WEEK, openTasks: 6,
    })
  })

  it('ignores last week’s usage once the reset time has passed', () => {
    const atReset = limit(10, NOW.toISOString())
    expect(getAvailability(facts({ weeklyLimit: atReset }), NOW).kind).toBe('open')
  })

  it('reports the limit, not an empty list, when both apply', () => {
    const both = facts({ openTasks: 0, weeklyLimit: limit(10) })
    expect(getAvailability(both, NOW)).toMatchObject({ kind: 'limit', openTasks: 0 })
  })

  it('reports a pause before a limit or an empty list', () => {
    const everything = facts({
      openTasks: 0,
      weeklyLimit: limit(10),
      pause: { reason: 'New guide.', resumesAt: NEXT_WEEK },
    })
    expect(getAvailability(everything, NOW)).toEqual({
      kind: 'paused', reason: 'New guide.', resumesAt: NEXT_WEEK,
    })
  })

  it.each([[YESTERDAY], ['not a date'], [null]])('drops the return date %s', (resumesAt) => {
    const paused = facts({ pause: { reason: 'New guide.', resumesAt } })
    expect(getAvailability(paused, NOW)).toMatchObject({ kind: 'paused', resumesAt: null })
  })

  it.each([[null], [-1], [2.5], [Number.NaN]])('never guesses open from a count of %s', (openTasks) => {
    expect(getAvailability(facts({ openTasks }), NOW)).toEqual({ kind: 'unknown' })
  })
})

const project = (id: string, availability: Availability) => ({ id, availability })
const open = (claimable: number): Availability => ({ kind: 'open', openTasks: 20, claimable })
const empty: Availability = { kind: 'empty', lastBatchAt: null }

describe('findNewlyOpen', () => {
  const before = new Map<string, AvailabilityKind>([
    ['was-empty', 'empty'], ['was-limit', 'limit'], ['was-open', 'open'],
  ])
  const ids = (projects: { id: string }[]) => projects.map(({ id }) => id)

  it('finds projects that opened and have alerts on', () => {
    const current = [project('was-empty', open(1)), project('was-limit', open(1))]
    expect(ids(findNewlyOpen(before, current, new Set(['was-empty', 'was-limit'])))).toEqual([
      'was-empty', 'was-limit',
    ])
  })

  it('skips projects with alerts off, already open, still closed, or not seen before', () => {
    const current = [
      project('was-limit', open(1)),
      project('was-open', open(1)),
      project('was-empty', empty),
      project('new', open(1)),
    ]
    expect(findNewlyOpen(before, current, new Set(['was-open', 'was-empty', 'new']))).toEqual([])
  })
})

describe('findOpenAlternatives', () => {
  it('lists other open projects, most claimable first', () => {
    const projects = [
      project('current', open(9)), project('few', open(1)),
      project('closed', empty), project('many', open(5)),
    ]
    expect(findOpenAlternatives(projects, 'current').map(({ id }) => id)).toEqual(['many', 'few'])
  })
})
