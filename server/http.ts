import type { ErrorResponse } from '../shared/api'

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}

export function json<T>(body: T, status = 200, headers?: HeadersInit): Response {
  const response = Response.json(body, { status, headers: BASE_HEADERS })
  new Headers(headers).forEach((value, name) => {
    response.headers.append(name, value)
  })
  return response
}

/** An expected failure, with the status and message the client should see. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly headers?: HeadersInit,
  ) {
    super(message)
  }
}

export function methodNotAllowed(allow: string): HttpError {
  return new HttpError(405, 'method_not_allowed', `Use ${allow}.`, { Allow: allow })
}

/** Turns thrown errors into the one JSON error shape every endpoint uses. */
export async function handle(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run()
  } catch (error) {
    if (error instanceof HttpError) {
      return json<ErrorResponse>(
        { error: { code: error.code, message: error.message } },
        error.status,
        error.headers,
      )
    }
    console.error(error)
    return json<ErrorResponse>(
      { error: { code: 'internal', message: 'Something went wrong. Try again.' } },
      500,
    )
  }
}
