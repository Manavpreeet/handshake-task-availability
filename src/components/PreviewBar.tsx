import { VIEWS } from '../lib/views'
import { usePrototype } from '../state/prototype-context'

/** Reviewer controls. This bar isn't part of the design being proposed. */
export function PreviewBar() {
  const { state, actions } = usePrototype()
  const hint = VIEWS.find(({ id }) => id === state.view)?.hint

  return (
    <aside className="preview" aria-label="Prototype controls">
      <p className="preview__notice">
        Unofficial concept prototype with made-up data. Not affiliated with Handshake.
      </p>
      <fieldset className="preview__options">
        <legend>Preview state</legend>
        {VIEWS.map(({ id, label }) => (
          <label key={id} className="chip">
            <input
              type="radio"
              name="preview-state"
              value={id}
              checked={state.view === id}
              onChange={() => actions.setView(id)}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <p className="preview__hint" role="status">{hint}</p>
    </aside>
  )
}
