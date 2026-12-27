import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import ListStatus from './ListStatus.jsx'
import IncidentForm from './IncidentForm.jsx'
import { incidentRequest } from './projects.js'
import './incidents.css'

function Resolution({ incident }) {
  return (
    <div className="resolution">
      <dl>
        <dt>Root cause</dt><dd>{incident.rootCause}</dd>
        <dt>Fix</dt><dd>{incident.fix}</dd>
        <dt>Prevention check</dt><dd>{incident.preventionCheck}</dd>
      </dl>
      <p>Resolved <time dateTime={incident.resolvedAt} title={incident.resolvedAt}>
        {new Date(incident.resolvedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'medium' })}
      </time></p>
    </div>
  )
}

export default function IncidentsSection() {
  const { project, components: componentList, incidents: list } = useOutletContext()
  const { data: incidents, setData: setIncidents } = list
  const components = componentList.data
  const projectId = project._id
  const [form, setForm] = useState(null)
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)
  const busy = !!pending
  const names = new Map(components?.map(item => [item._id, item.name]))

  function saved(incident) {
    setIncidents(current => [incident, ...current.filter(item => item._id !== incident._id)])
    setForm(null)
    setError(null)
  }

  async function act(incident, action) {
    if (busy) return
    const id = incident._id
    if (action === 'delete' && !window.confirm(`Delete incident “${incident.title}”? This cannot be undone.`)) return
    setPending({ id, action })
    setError(null)
    try {
      if (action === 'delete') {
        await incidentRequest('DELETE', projectId, id)
        setIncidents(current => current.filter(item => item._id !== id))
      } else {
        saved(await incidentRequest('PATCH', projectId, id, { status: 'Investigating' }))
      }
    } catch (err) {
      setError({ id, message: err.message })
    } finally {
      setPending(null)
    }
  }

  return (
    <section className="incidents" aria-labelledby="incidents-title">
      <div className="toolbar">
        <h2 id="incidents-title">Incidents {incidents && <span className="count">{incidents.length}</span>}</h2>
        {incidents && !!components?.length && (
          <button type="button" disabled={busy} onClick={() => setForm({})}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
            New incident
          </button>
        )}
      </div>

      <ListStatus list={componentList} name="components" />
      {!incidents ? (
        <ListStatus list={list} name="incidents" />
      ) : !incidents.length ? (
        <div className="empty-incidents">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10.3 4.2a2 2 0 0 1 3.4 0l8 14A1.9 1.9 0 0 1 20 21H4a1.9 1.9 0 0 1-1.7-2.8zM12 9v4m0 3.5v.1" />
          </svg>
          <h3>No incidents yet</h3>
          <p>{components?.length === 0 ? (
            <><Link to="../components">Add a component</Link> to record your first incident.</>
          ) :
            'Record a failure and track how it was resolved.'}</p>
        </div>
      ) : (
        <ul>
          {incidents.map(incident => {
            const id = incident._id
            const action = pending?.id === id ? pending.action : null
            return (
              <li key={id} aria-label={incident.title}>
                <div className="incident-heading">
                  <h3>{incident.title}</h3>
                  <span className="badge" data-status={incident.status}>{incident.status}</span>
                </div>
                <div className="incident-meta">
                  <span>{names.get(incident.componentId) ?? incident.componentId}</span>
                  <span data-severity={incident.severity}>{incident.severity} severity</span>
                </div>
                {incident.description && <p className="incident-description">{incident.description}</p>}
                {incident.status === 'Resolved' && <Resolution incident={incident} />}
                <div className="incident-actions">
                  <button type="button" className="secondary" disabled={busy}
                    onClick={() => setForm({ incident })}>Edit</button>
                  <button type="button" className="secondary danger" disabled={busy}
                    onClick={() => act(incident, 'delete')}>{action === 'delete' ? 'Deleting…' : 'Delete'}</button>
                  {incident.status === 'Open' && (
                    <button type="button" className="secondary" disabled={busy}
                      onClick={() => act(incident, 'investigate')}>
                      {action === 'investigate' ? 'Updating…' : 'Investigate'}
                    </button>
                  )}
                  {incident.status !== 'Resolved' && (
                    <button type="button" disabled={busy}
                      onClick={() => setForm({ incident, resolving: true })}>Resolve</button>
                  )}
                </div>
                {error?.id === id && <p className="error" role="alert">{error.message}</p>}
              </li>
            )
          })}
        </ul>
      )}
      {form && <IncidentForm projectId={projectId} components={components} incident={form.incident}
        resolving={form.resolving} onSaved={saved} onCancel={() => setForm(null)} />}
    </section>
  )
}
