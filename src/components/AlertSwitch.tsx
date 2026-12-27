import type { Project } from '../../shared/api'
import { usePrototype } from '../state/prototype-context'

/** On or off is shown by the word, the position and the colour together. */
export function AlertSwitch({ project }: { project: Project }) {
  const { state, actions } = usePrototype()
  const { alerts, unsavedAlertId } = state

  if (alerts.status === 'error') {
    return (
      <p className="alert-error">
        Your alert settings didn’t load.{' '}
        <button type="button" className="text-button" onClick={actions.reloadAlerts}>
          Load them again
        </button>
      </p>
    )
  }

  const isReady = alerts.status === 'ready'
  const isOn = isReady && alerts.projectIds.has(project.id)

  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-label={`Notify me when tasks open: ${project.name}`}
        disabled={!isReady}
        className="switch"
        onClick={() => actions.setAlert(project.id, !isOn)}
      >
        <span>Notify me when tasks open</span>
        <span className="switch__state">{isReady ? (isOn ? 'On' : 'Off') : '…'}</span>
        <span className="switch__track" aria-hidden="true" />
      </button>
      {unsavedAlertId === project.id ? (
        <p className="alert-error" role="alert">
          That change wasn’t saved. Check your connection, then try again.
        </p>
      ) : null}
    </div>
  )
}
