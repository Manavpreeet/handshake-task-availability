import { describe, expect, it } from 'vitest'
import { describeAvailability } from '../../src/lib/copy'
import { createFormatter } from '../../src/lib/format'

const NOW = new Date('2027-01-06T12:00:00Z')
const RESET = '2027-01-11T00:00:00Z'
const inZone = (zone: string) => createFormatter('en-US', zone)

describe('describeAvailability', () => {
  it('gives the reset in the reader’s time zone', () => {
    const limit = { kind: 'limit', cap: 10, used: 10, resetsAt: RESET, openTasks: 14 } as const
    expect(describeAvailability(limit, NOW, inZone('America/New_York')).summary).toMatch(
      /10 of 10 tasks this week.*Sun, Jan 10.*7:00/,
    )
    expect(describeAvailability(limit, NOW, inZone('Asia/Kolkata')).summary).toMatch(
      /Mon, Jan 11.*5:30/,
    )
  })

  it('warns that open tasks may go before the limit resets, and only if some are open', () => {
    const limit = { kind: 'limit', cap: 10, used: 10, resetsAt: RESET } as const
    const reasonFor = (openTasks: number | null) =>
      describeAvailability({ ...limit, openTasks }, NOW, inZone('UTC')).reason
    expect(reasonFor(1)).toContain('1 task is open now, but other people may claim it')
    expect(reasonFor(14)).toContain('14 tasks are open now, but other people may claim them')
    expect(reasonFor(0)).not.toContain('open now')
    expect(reasonFor(null)).not.toContain('open now')
  })

  it('says so when a pause has no return date', () => {
    const paused = { kind: 'paused', reason: 'New guide.', resumesAt: null } as const
    expect(describeAvailability(paused, NOW, inZone('UTC')).summary).toBe(
      'New guide. There’s no return date yet.',
    )
  })

  it('uses the singular for one task', () => {
    const open = { kind: 'open', openTasks: 1, claimable: 1 } as const
    expect(describeAvailability(open, NOW, inZone('UTC')).badge).toBe('1 task open')
  })
})
