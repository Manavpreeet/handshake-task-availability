import { createContext, use } from 'react'
import type { Project } from '../../shared/api'
import type { View } from '../lib/views'
import type { Route } from './router'

export type ProjectsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; projects: Project[]; checkedAt: Date; isRefreshing: boolean }

export type AlertsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; projectIds: ReadonlySet<string> }

export type PrototypeContextValue = {
  state: {
    route: Route
    view: View
    projects: ProjectsState
    alerts: AlertsState
    /** The project whose alert setting last failed to save. */
    unsavedAlertId: string | null
    /** Projects in the simulated notification now on screen. */
    announced: Project[]
  }
  actions: {
    setView(view: View): void
    refreshProjects(): void
    reloadAlerts(): void
    setAlert(projectId: string, enabled: boolean): Promise<void>
    dismissAnnouncement(): void
  }
}

export const PrototypeContext = createContext<PrototypeContextValue | null>(null)

export function usePrototype(): PrototypeContextValue {
  const value = use(PrototypeContext)
  if (!value) throw new Error('usePrototype needs a PrototypeProvider above it')
  return value
}
