import { isScenario, type Scenario } from '../../shared/api'

/** What a reviewer can choose in the preview bar. */
export type View = Scenario | 'before' | 'loading'

export const DEFAULT_VIEW: View = 'mixed'

export const VIEWS: readonly { id: View; label: string; hint: string }[] = [
  {
    id: 'before',
    label: 'Before',
    hint: 'The problem, recreated: every card offers Start task. Start Project Juniper to see where it leads.',
  },
  {
    id: 'mixed',
    label: 'One of each',
    hint: 'Turn on an alert, then choose Tasks open to see the simulated notification.',
  },
  { id: 'open', label: 'Tasks open', hint: 'Start task shows only when there’s a task you can claim.' },
  { id: 'empty', label: 'None right now', hint: 'Open a project to see why its list is empty and what to do meanwhile.' },
  { id: 'paused', label: 'Paused', hint: 'Cards give the reason and the expected return date.' },
  { id: 'limit', label: 'Limit reached', hint: 'Cards say when the limit resets, in your time zone.' },
  { id: 'loading', label: 'Loading', hint: 'Placeholders hold the layout while tasks load.' },
  { id: 'error', label: 'Error', hint: 'The API returns a real 503, so you can see the failure message.' },
]

export function parseView(value: string | null): View {
  if (value === 'before' || value === 'loading' || isScenario(value)) return value
  return DEFAULT_VIEW
}

/** The data set to request, or `null` for the view that never finishes loading. */
export function scenarioFor(view: View): Scenario | null {
  if (view === 'loading') return null
  return view === 'before' ? 'mixed' : view
}
