import { isScenario, SCENARIOS, type ProjectsResponse } from '../shared/api'
import { buildProjects } from './catalog'
import { HttpError, json, methodNotAllowed } from './http'

export async function listProjects(request: Request, now: Date): Promise<Response> {
  if (request.method !== 'GET') throw methodNotAllowed('GET')

  const scenario = new URL(request.url).searchParams.get('scenario') ?? 'mixed'
  if (!isScenario(scenario)) {
    throw new HttpError(400, 'invalid_scenario', `Use one of: ${SCENARIOS.join(', ')}.`)
  }
  if (scenario === 'error') {
    throw new HttpError(503, 'simulated_outage', 'This error is simulated.')
  }
  return json<ProjectsResponse>(buildProjects(scenario, now))
}
