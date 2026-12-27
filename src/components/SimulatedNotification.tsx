import type { Project } from '../../shared/api'
import { countTasks } from '../lib/format'
import { usePrototype } from '../state/prototype-context'
import { Link } from './Link'

/** Stands in for the email or push message a real version would send. */
export function SimulatedNotification() {
  const { state, actions } = usePrototype()
  const { announced } = state

  // The live region stays mounted, because screen readers only announce
  // changes inside a region that was already on the page.
  return (
    <div className="toast-region" role="status">
      {announced.length > 0 ? (
        <div className="toast">
          <p className="toast__label">Simulated notification</p>
          <ul>
            {announced.map((project) => (
              <AnnouncedProject key={project.id} project={project} />
            ))}
          </ul>
          <button type="button" className="button" onClick={actions.dismissAnnouncement}>
            Dismiss
          </button>
        </div>
      ) : null}
    </div>
  )
}

function AnnouncedProject({ project }: { project: Project }) {
  const { availability } = project
  if (availability.kind !== 'open') return null
  const verb = availability.openTasks === 1 ? 'is' : 'are'
  return (
    <li>
      {countTasks(availability.openTasks)} {verb} open in{' '}
      <Link to={{ page: 'project', projectId: project.id }}>{project.name}</Link>
    </li>
  )
}
