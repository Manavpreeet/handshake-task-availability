import type { Project } from '../../shared/api'
import { usePrototype } from '../state/prototype-context'
import { Link } from './Link'

export function AlertsPanel() {
  return (
    <aside className="rail" aria-labelledby="alerts-heading">
      <h2 id="alerts-heading">Your task alerts</h2>
      <AlertList />
      <p className="rail__note">
        Alerts are simulated. Nothing is emailed, texted or pushed to you.
      </p>
    </aside>
  )
}

function AlertList() {
  const { projects, alerts } = usePrototype().state

  if (alerts.status === 'error') return <p>Your alert settings didn’t load.</p>
  if (alerts.status === 'loading' || projects.status === 'loading') return <p>Loading alerts…</p>
  if (projects.status === 'error') return <p>Your alerts will show here once projects load.</p>

  const withAlerts = projects.projects.filter((p) => alerts.projectIds.has(p.id))
  if (withAlerts.length === 0) {
    return <p>No alerts are on. Turn one on from any project that has no tasks for you.</p>
  }
  return (
    <ul className="alert-list">
      {withAlerts.map((project) => (
        <AlertRow key={project.id} project={project} />
      ))}
    </ul>
  )
}

function AlertRow({ project }: { project: Project }) {
  const { setAlert } = usePrototype().actions
  return (
    <li>
      <Link to={{ page: 'project', projectId: project.id }}>{project.name}</Link>
      <button
        type="button"
        className="text-button"
        aria-label={`Turn off alert: ${project.name}`}
        onClick={() => setAlert(project.id, false)}
      >
        Turn off
      </button>
    </li>
  )
}
