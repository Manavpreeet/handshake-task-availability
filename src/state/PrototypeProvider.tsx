import { useRef, useState, type ReactNode } from 'react'
import useSWR from 'swr'
import type { ProjectsResponse } from '../../shared/api'
import { findNewlyOpen, type AvailabilityKind } from '../../shared/availability'
import { fetchAlerts, fetchProjects, saveAlert } from '../lib/api'
import { scenarioFor, type View } from '../lib/views'
import {
  PrototypeContext,
  type AlertsState,
  type ProjectsState,
  type PrototypeContextValue,
} from './prototype-context'
import { hrefFor, replaceUrl, useLocation } from './router'

const NO_IDS: ReadonlySet<string> = new Set()

function withAlert(ids: readonly string[], projectId: string, enabled: boolean): string[] {
  const others = ids.filter((id) => id !== projectId)
  return enabled ? [...others, projectId] : others
}

/** The only place that knows state lives in the URL, SWR and the API. */
export function PrototypeProvider({ children }: { children: ReactNode }) {
  const { route, view } = useLocation()
  const [announcedIds, setAnnouncedIds] = useState(NO_IDS)
  const [unsavedAlertId, setUnsavedAlertId] = useState<string | null>(null)
  const lastKinds = useRef<ReadonlyMap<string, AvailabilityKind>>(new Map())

  const alertsQuery = useSWR('alerts', fetchAlerts, { revalidateOnFocus: false })
  const alertIds = alertsQuery.data ? new Set(alertsQuery.data.projectIds) : NO_IDS

  function handleProjectsLoaded({ projects }: ProjectsResponse) {
    const opened = findNewlyOpen(lastKinds.current, projects, alertIds)
    lastKinds.current = new Map(projects.map((p) => [p.id, p.availability.kind]))
    if (opened.length > 0) setAnnouncedIds(new Set(opened.map((p) => p.id)))
  }

  const scenario = scenarioFor(view)
  const projectsQuery = useSWR(
    scenario ? (['projects', scenario] as const) : null,
    ([, name]) => fetchProjects(name),
    {
      keepPreviousData: true,
      shouldRetryOnError: false,
      // Without this, SWR skips the request (and the alert check) when a
      // reviewer returns to a state within two seconds.
      dedupingInterval: 0,
      onSuccess: handleProjectsLoaded,
    },
  )

  let projects: ProjectsState
  if (view === 'loading') projects = { status: 'loading' }
  else if (projectsQuery.error) projects = { status: 'error' }
  else if (projectsQuery.data) {
    projects = {
      status: 'ready',
      projects: projectsQuery.data.projects,
      checkedAt: new Date(projectsQuery.data.checkedAt),
      isRefreshing: projectsQuery.isValidating,
    }
  } else projects = { status: 'loading' }

  let alerts: AlertsState
  if (alertsQuery.data) alerts = { status: 'ready', projectIds: alertIds }
  else if (alertsQuery.error) alerts = { status: 'error' }
  else alerts = { status: 'loading' }

  // Derived, so a notification disappears once its project closes again.
  const announced =
    projects.status === 'ready' && view !== 'before'
      ? projects.projects.filter(
          (p) => announcedIds.has(p.id) && p.availability.kind === 'open',
        )
      : []

  async function setAlert(projectId: string, enabled: boolean) {
    setUnsavedAlertId(null)
    try {
      await alertsQuery.mutate(
        async (current) => {
          await saveAlert(projectId, enabled)
          return current
        },
        {
          optimisticData: (current) => ({
            projectIds: withAlert(current?.projectIds ?? [], projectId, enabled),
          }),
          populateCache: (_, current) => ({
            projectIds: withAlert(current?.projectIds ?? [], projectId, enabled),
          }),
          rollbackOnError: true,
          revalidate: false,
        },
      )
    } catch {
      setUnsavedAlertId(projectId)
    }
  }

  function setView(next: View) {
    setAnnouncedIds(NO_IDS)
    replaceUrl(hrefFor(route, next))
  }

  const value: PrototypeContextValue = {
    state: { route, view, projects, alerts, unsavedAlertId, announced },
    actions: {
      setView,
      setAlert,
      refreshProjects: () => void projectsQuery.mutate(),
      reloadAlerts: () => void alertsQuery.mutate(),
      dismissAnnouncement: () => setAnnouncedIds(NO_IDS),
    },
  }

  return <PrototypeContext value={value}>{children}</PrototypeContext>
}
