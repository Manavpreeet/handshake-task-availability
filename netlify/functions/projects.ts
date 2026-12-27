import type { Config } from '@netlify/functions'
import { handle } from '../../server/http'
import { listProjects } from '../../server/projects'

export default (request: Request) => handle(() => listProjects(request, new Date()))

export const config: Config = {
  path: '/api/projects',
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
