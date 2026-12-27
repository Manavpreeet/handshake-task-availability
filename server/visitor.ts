import { randomUUID } from 'node:crypto'

const COOKIE = 'visitor'
const ONE_MONTH = 60 * 60 * 24 * 30
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

/**
 * There is no login, so a random ID in an HttpOnly cookie stands in for an
 * account. Anything that isn't a UUID is ignored, because the ID becomes part
 * of a storage key.
 */
export function readVisitorId(request: Request): string | null {
  const cookies = request.headers.get('cookie')?.split(';') ?? []
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=')
    if (name === COOKIE && value && UUID.test(value)) return value
  }
  return null
}

export function createVisitor(): { id: string; setCookie: string } {
  const id = randomUUID()
  const setCookie = `${COOKIE}=${id}; Path=/api; Max-Age=${ONE_MONTH}; HttpOnly; Secure; SameSite=Lax`
  return { id, setCookie }
}
