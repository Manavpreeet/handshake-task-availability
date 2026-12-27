import type {
  AlertResponse,
  AlertsResponse,
  ProjectsResponse,
  Scenario,
} from '../../shared/api'

const TIMEOUT_MS = 10_000

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  return response.json() as Promise<T>
}

export function fetchProjects(scenario: Scenario): Promise<ProjectsResponse> {
  return request(`/api/projects?scenario=${scenario}`)
}

export function fetchAlerts(): Promise<AlertsResponse> {
  return request('/api/alerts')
}

export function saveAlert(projectId: string, enabled: boolean): Promise<AlertResponse> {
  return request(`/api/alerts/${encodeURIComponent(projectId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  })
}
