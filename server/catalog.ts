import type { Project, ProjectsResponse, Scenario, Task } from '../shared/api'
import { getAvailability, type ProjectFacts } from '../shared/availability'

/**
 * Made-up projects. Names, tasks and numbers are invented for this prototype
 * and don't describe any real Handshake project.
 */

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const WEEKLY_CAP = 10

type DataScenario = Exclude<Scenario, 'error'>
type FactKind = Exclude<DataScenario, 'mixed'>

type CatalogEntry = Pick<Project, 'id' | 'name' | 'summary' | 'terms'> & {
  /** The state this project has in the mixed data set. */
  mixedAs: FactKind
  openTasks: number
  pauseReason: string
  tasks: Task[]
}

const CATALOG: readonly CatalogEntry[] = [
  {
    id: 'juniper',
    name: 'Project Juniper',
    summary: 'Compare two answers to a chemistry question and explain which is better.',
    terms: 'Remote · About 40 min per task',
    mixedAs: 'empty',
    openTasks: 5,
    pauseReason: 'The project team is rewriting the comparison guide.',
    tasks: [
      { id: 'jun-1', title: 'Compare answers on reaction rates', minutes: 40 },
      { id: 'jun-2', title: 'Compare answers on buffer solutions', minutes: 35 },
      { id: 'jun-3', title: 'Compare answers on gas laws', minutes: 40 },
    ],
  },
  {
    id: 'lantern',
    name: 'Project Lantern',
    summary: 'Write scoring rubrics for short history essays.',
    terms: 'Remote · About 60 min per task',
    mixedAs: 'open',
    openTasks: 6,
    pauseReason: 'The project team is checking the first round of rubrics.',
    tasks: [
      { id: 'lan-1', title: 'Rubric for an essay on canal building', minutes: 60 },
      { id: 'lan-2', title: 'Rubric for an essay on early printing', minutes: 55 },
      { id: 'lan-3', title: 'Rubric for an essay on railway towns', minutes: 60 },
    ],
  },
  {
    id: 'tidepool',
    name: 'Project Tidepool',
    summary: 'Rate how natural a Spanish conversation sounds.',
    terms: 'Remote · About 20 min per task',
    mixedAs: 'limit',
    openTasks: 14,
    pauseReason: 'The project team is adding new conversation topics.',
    tasks: [
      { id: 'tid-1', title: 'Rate a chat about renting a flat', minutes: 20 },
      { id: 'tid-2', title: 'Rate a chat about a missed train', minutes: 20 },
      { id: 'tid-3', title: 'Rate a chat about a job interview', minutes: 25 },
    ],
  },
  {
    id: 'marigold',
    name: 'Project Marigold',
    summary: 'Find mistakes in step-by-step algebra solutions.',
    terms: 'Remote · About 30 min per task',
    mixedAs: 'paused',
    openTasks: 9,
    pauseReason: 'The project team is updating the task instructions.',
    tasks: [
      { id: 'mar-1', title: 'Check a solution with two unknowns', minutes: 30 },
      { id: 'mar-2', title: 'Check a solution with fractions', minutes: 25 },
      { id: 'mar-3', title: 'Check a solution with inequalities', minutes: 30 },
    ],
  },
]

export const PROJECT_IDS: readonly string[] = CATALOG.map(({ id }) => id)

/** Weekly limits reset at the start of Monday, UTC. */
export function nextMonday(now: Date): Date {
  const daysAhead = (8 - now.getUTCDay()) % 7 || 7
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysAhead),
  )
}

function daysFrom(now: Date, days: number): string {
  return new Date(now.getTime() + days * DAY).toISOString()
}

/** Dates are relative to `now`, so the demo never shows a reset in the past. */
function factsFor(entry: CatalogEntry, kind: FactKind, now: Date): ProjectFacts {
  return {
    openTasks: kind === 'empty' ? 0 : entry.openTasks,
    lastBatchAt: daysFrom(now, -6),
    pause:
      kind === 'paused'
        ? { reason: entry.pauseReason, resumesAt: daysFrom(now, 9) }
        : null,
    weeklyLimit: {
      cap: WEEKLY_CAP,
      used: kind === 'limit' ? WEEKLY_CAP : 7,
      resetsAt: nextMonday(now).toISOString(),
    },
  }
}

export function buildProjects(scenario: DataScenario, now: Date): ProjectsResponse {
  const projects = CATALOG.map((entry): Project => {
    const kind = scenario === 'mixed' ? entry.mixedAs : scenario
    const availability = getAvailability(factsFor(entry, kind, now), now)
    const { id, name, summary, terms } = entry
    const tasks =
      availability.kind === 'open'
        ? entry.tasks.slice(0, availability.claimable)
        : []
    return { id, name, summary, terms, availability, tasks }
  })
  return { checkedAt: now.toISOString(), projects }
}
