import type { AlertResponse, AlertsResponse } from '../shared/api'
import { PROJECT_IDS } from './catalog'
import { HttpError, json, methodNotAllowed } from './http'
import { createVisitor, readVisitorId } from './visitor'

/** The part of Netlify Blobs this module needs, so tests can use a Map. */
export type AlertStore = {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<unknown>
  delete(key: string): Promise<unknown>
}

const MAX_BODY_BYTES = 256

// One key per visitor and project, so two fast toggles on different projects
// can't overwrite each other the way a shared list would.
const keyFor = (visitorId: string, projectId: string) => `${visitorId}/${projectId}`

export async function listAlerts(request: Request, store: AlertStore): Promise<Response> {
  if (request.method !== 'GET') throw methodNotAllowed('GET')

  const visitorId = readVisitorId(request)
  if (!visitorId) {
    // Set the cookie on this first read. If the first toggle set it instead,
    // two toggles in a row could each create a visitor and lose one setting.
    const { setCookie } = createVisitor()
    return json<AlertsResponse>({ projectIds: [] }, 200, { 'Set-Cookie': setCookie })
  }

  const saved = await Promise.all(
    PROJECT_IDS.map((projectId) => store.get(keyFor(visitorId, projectId))),
  )
  return json<AlertsResponse>({
    projectIds: PROJECT_IDS.filter((_, index) => saved[index] !== null),
  })
}

export async function saveAlert(
  request: Request,
  projectId: string | undefined,
  store: AlertStore,
): Promise<Response> {
  if (request.method !== 'PUT') throw methodNotAllowed('PUT')
  if (!projectId || !PROJECT_IDS.includes(projectId)) {
    throw new HttpError(404, 'project_not_found', 'That project doesn’t exist.')
  }

  const enabled = await readEnabled(request)
  const known = readVisitorId(request)
  const visitor = known ? { id: known, setCookie: null } : createVisitor()
  const key = keyFor(visitor.id, projectId)

  if (enabled) await store.set(key, new Date().toISOString())
  else await store.delete(key)

  return json<AlertResponse>(
    { projectId, enabled },
    200,
    visitor.setCookie ? { 'Set-Cookie': visitor.setCookie } : undefined,
  )
}

async function readEnabled(request: Request): Promise<boolean> {
  // Requiring JSON also makes cross-site form posts fail.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, 'unsupported_media_type', 'Send JSON.')
  }
  const text = await request.text()
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) {
    throw new HttpError(413, 'body_too_large', `Send ${MAX_BODY_BYTES} bytes or fewer.`)
  }

  const invalid = new HttpError(400, 'invalid_body', 'Send {"enabled": true} or {"enabled": false}.')
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    throw invalid
  }
  if (
    typeof body !== 'object' ||
    body === null ||
    !('enabled' in body) ||
    typeof body.enabled !== 'boolean'
  ) {
    throw invalid
  }
  return body.enabled
}
