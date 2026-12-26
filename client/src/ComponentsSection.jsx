import { useEffect, useState } from 'react'
import ComponentForm from './ComponentForm.jsx'
import { componentRequest } from './projects.js'
import './components.css'

function ComponentIcon() {
  return (
    <span className="component-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12L3 7m9 5 9-5M7.5 4.5l9 5" />
      </svg>
    </span>
  )
}

export default function ComponentsSection({ projectId, disabled, onChanged }) {
  const [components, setComponents] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [form, setForm] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const busy = disabled || !!deleting

  useEffect(() => {
    let active = true
    componentRequest('GET', projectId)
      .then(result => { if (active) setComponents(result) })
      .catch(err => { if (active) setLoadError(err.message) })
    return () => { active = false }
  }, [projectId, attempt])

  function saved(component) {
    setComponents([component, ...components.filter(item => item._id !== component._id)])
    setForm(null)
    setDeleteError('')
    onChanged()
  }

  async function remove(component) {
    if (busy || !window.confirm(`Delete component “${component.name}”? This cannot be undone.`)) return
    setDeleting(component._id)
    setDeleteError('')
    try {
      await componentRequest('DELETE', projectId, component._id)
      setComponents(components.filter(item => item._id !== component._id))
      onChanged()
    } catch (err) {
      setDeleteError(err.message)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <section className="components" aria-labelledby="components-title">
      <div className="toolbar">
        <h2 id="components-title">Components {components && <span className="count">{components.length}</span>}</h2>
        {components && (
          <button type="button" disabled={busy} onClick={() => setForm({})}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
            New component
          </button>
        )}
      </div>

      {loadError ? (
        <div className="component-error">
          <p className="error" role="alert">{loadError}</p>
          <button type="button" className="secondary" onClick={() => {
            setLoadError('')
            setAttempt(attempt + 1)
          }}>Retry</button>
        </div>
      ) : !components ? (
        <p role="status">Loading components…</p>
      ) : components.length === 0 ? (
        <div className="empty-components">
          <ComponentIcon />
          <h3>No components yet</h3>
          <p>Add the first service, database or interface for this project.</p>
        </div>
      ) : (
        <ul>
          {components.map(component => (
            <li key={component._id}>
              <ComponentIcon />
              <div className="component-info">
                <h3>{component.name}</h3>
                <div className="component-meta">
                  {component.type}
                  <span className="badge" data-criticality={component.criticality}>
                    {component.criticality} criticality
                  </span>
                </div>
                {component.description && <p>{component.description}</p>}
              </div>
              <div className="component-actions">
                <button type="button" className="secondary" disabled={busy}
                  aria-label={`Edit ${component.name}`} onClick={() => setForm(component)}>Edit</button>
                <button type="button" className="secondary danger" disabled={busy}
                  aria-label={`Delete ${component.name}`} onClick={() => remove(component)}>
                  {deleting === component._id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {deleteError && <p className="error" role="alert">{deleteError}</p>}
      {form && <ComponentForm projectId={projectId} component={form}
        onSaved={saved} onCancel={() => setForm(null)} />}
    </section>
  )
}
