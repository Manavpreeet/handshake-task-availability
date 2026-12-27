import { getStore } from '@netlify/blobs'
import type { Config, Context } from '@netlify/functions'
import { listAlerts, saveAlert } from '../../server/alerts'
import { handle } from '../../server/http'

// Strong consistency, so a reload right after a toggle shows the new setting.
const openStore = () => getStore({ name: 'task-alerts', consistency: 'strong' })

export default (request: Request, context: Context) =>
  handle(() => {
    const isCollection = new URL(request.url).pathname === '/api/alerts'
    return isCollection
      ? listAlerts(request, openStore())
      : saveAlert(request, context.params.projectId, openStore())
  })

export const config: Config = {
  path: ['/api/alerts', '/api/alerts/:projectId'],
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
