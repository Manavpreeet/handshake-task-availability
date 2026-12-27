import { usePrototype } from '../state/prototype-context'

export function LoadError() {
  const { refreshProjects } = usePrototype().actions
  return (
    <div className="panel" role="alert">
      <h3>Your projects didn’t load</h3>
      <p>
        This doesn’t mean there are no tasks. The task count is missing, so nothing is shown
        as open. Your alerts are still saved.
      </p>
      <button type="button" className="button" onClick={refreshProjects}>
        Load projects again
      </button>
    </div>
  )
}
