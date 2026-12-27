import type { Availability } from './availability'

/** Data sets the made-up API can serve. `error` makes it fail on purpose. */
export const SCENARIOS = [
  'mixed',
  'open',
  'empty',
  'paused',
  'limit',
  'error',
] as const

export type Scenario = (typeof SCENARIOS)[number]

export function isScenario(value: unknown): value is Scenario {
  return SCENARIOS.some((scenario) => scenario === value)
}

export type Task = { id: string; title: string; minutes: number }

export type Project = {
  id: string
  name: string
  summary: string
  terms: string
  availability: Availability
  /** The open tasks, or an empty list when there are none to claim. */
  tasks: Task[]
}

export type ProjectsResponse = { checkedAt: string; projects: Project[] }
export type AlertsResponse = { projectIds: string[] }
export type AlertResponse = { projectId: string; enabled: boolean }
export type ErrorResponse = { error: { code: string; message: string } }
