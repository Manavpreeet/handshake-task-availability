/**
 * Availability rules: given the facts about one project, which single state
 * should its card show?
 *
 * This module is pure. It takes the current time as an argument and touches no
 * network, storage or DOM, so every rule can be unit tested.
 */

export type ProjectFacts = {
  /** Tasks nobody has claimed yet. `null` when the count can't be read. */
  openTasks: number | null
  /** When tasks were last added, as an ISO date. */
  lastBatchAt: string | null
  /** Set while the project team has stopped the project. */
  pause: { reason: string; resumesAt: string | null } | null
  /** The person's own weekly allowance on this project. */
  weeklyLimit: { cap: number; used: number; resetsAt: string } | null
}

export type Availability =
  | { kind: 'open'; openTasks: number; claimable: number }
  | { kind: 'empty'; lastBatchAt: string | null }
  | { kind: 'paused'; reason: string; resumesAt: string | null }
  | {
      kind: 'limit'
      cap: number
      used: number
      resetsAt: string
      openTasks: number | null
    }
  | { kind: 'unknown' }

export type AvailabilityKind = Availability['kind']

function isCount(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value >= 0
}

function isAfter(iso: string, now: Date): boolean {
  // An unreadable date parses to NaN, and NaN > n is always false.
  return Date.parse(iso) > now.getTime()
}

/**
 * The order of the checks is the design decision. Each one answers "what is
 * stopping this person right now?", and the blocker that lasts longest wins:
 *
 * 1. Paused: a limit reset or a new batch wouldn't help, so say this first.
 * 2. Limit reached: open tasks exist for others, but not for this person.
 * 3. Unknown count: never guess "open", because that is the original problem.
 * 4. Empty, then open.
 */
export function getAvailability(facts: ProjectFacts, now: Date): Availability {
  const { pause, weeklyLimit, openTasks, lastBatchAt } = facts

  if (pause) {
    const { reason, resumesAt } = pause
    // A return date that has already passed is wrong, so don't show it.
    const upcoming = resumesAt && isAfter(resumesAt, now) ? resumesAt : null
    return { kind: 'paused', reason, resumesAt: upcoming }
  }

  // Once the reset time passes, last week's usage no longer counts.
  const limit =
    weeklyLimit && isAfter(weeklyLimit.resetsAt, now) ? weeklyLimit : null

  if (limit && limit.used >= limit.cap) {
    return {
      kind: 'limit',
      cap: limit.cap,
      used: limit.used,
      resetsAt: limit.resetsAt,
      openTasks: isCount(openTasks) ? openTasks : null,
    }
  }

  if (!isCount(openTasks)) return { kind: 'unknown' }
  if (openTasks === 0) return { kind: 'empty', lastBatchAt }

  const remaining = limit ? limit.cap - limit.used : openTasks
  return { kind: 'open', openTasks, claimable: Math.min(openTasks, remaining) }
}

type WithAvailability = { id: string; availability: Availability }

/**
 * Projects that should trigger an alert: they have alerts on, they were seen
 * closed, and they are open now. A project with no earlier reading never
 * triggers one, so loading the page doesn't announce old news.
 */
export function findNewlyOpen<P extends WithAvailability>(
  previous: ReadonlyMap<string, AvailabilityKind>,
  current: readonly P[],
  alertIds: ReadonlySet<string>,
): P[] {
  return current.filter((project) => {
    const before = previous.get(project.id)
    return (
      project.availability.kind === 'open' &&
      before !== undefined &&
      before !== 'open' &&
      alertIds.has(project.id)
    )
  })
}

/** Other projects this person can work on now, most claimable tasks first. */
export function findOpenAlternatives<P extends WithAvailability>(
  projects: readonly P[],
  currentId: string,
): P[] {
  return projects
    .filter((p) => p.id !== currentId && p.availability.kind === 'open')
    .toSorted((a, b) => claimable(b.availability) - claimable(a.availability))
}

function claimable(availability: Availability): number {
  return availability.kind === 'open' ? availability.claimable : 0
}
