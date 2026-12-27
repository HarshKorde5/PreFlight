import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { componentRequest, projectRequest, releaseRequest } from './projects.js'
import ProjectHeader from './ProjectHeader.jsx'
import './releases.css'

function ReleaseChecklist({ release, onSaved, onReload }) {
  const [saving, setSaving] = useState('')
  const [error, setError] = useState('')
  const pending = release.status === 'Pending'
  const ready = release.status === 'Ready'
  const completed = release.checklist.filter(item => item.completed).length
  const total = release.checklist.length

  async function save(fields, itemId) {
    if (saving) return
    if (ready && !window.confirm(`Record ${release.version} as ${fields.status}? This outcome is final.`)) return
    setSaving(itemId || fields.status)
    setError('')
    try {
      const updated = await releaseRequest('PATCH', release.projectId, release._id, fields, itemId)
      onSaved(updated)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving('')
    }
  }

  return (
    <section className="release-checklist" aria-labelledby="checklist-title">
      <div className="toolbar">
        <h2 id="checklist-title">Release checklist</h2>
        <span aria-live="polite">{completed} of {total} complete</span>
      </div>
      <progress aria-label="Checklist completion" value={completed} max={total} />
      <ul>
        {release.checklist.map(item => (
          <li key={item._id}>
            <label>
              <input type="checkbox" checked={item.completed} disabled={!pending || !!saving}
                onChange={event => save({ completed: event.target.checked }, item._id)} />
              <span>{item.description}</span>
            </label>
            {saving === item._id && <small role="status">Saving…</small>}
          </li>
        ))}
      </ul>
      {error && (
        <div className="release-error">
          <p role="alert" className="error">{error}</p>
          <button type="button" className="secondary" onClick={onReload}>Reload release</button>
        </div>
      )}
      <div className="release-actions">
        {pending ? (
          <>
            <p>{completed === total ? 'Marking this release ready locks the checklist.' :
              'Complete all checks to mark this release ready.'}</p>
            <button type="button" disabled={!!saving || completed !== total} onClick={() => save({ status: 'Ready' })}>
              {saving === 'Ready' ? 'Saving…' : 'Mark ready'}
            </button>
          </>
        ) : ready ? (
          <>
            <p>Checklist locked. Record the deployment outcome when you know the result.</p>
            <button type="button" className="secondary danger" disabled={!!saving}
              onClick={() => save({ status: 'Failed' })}>
              {saving === 'Failed' ? 'Saving…' : 'Mark failed'}
            </button>
            <button type="button" disabled={!!saving} onClick={() => save({ status: 'Successful' })}>
              {saving === 'Successful' ? 'Saving…' : 'Mark successful'}
            </button>
          </>
        ) : (
          <p role="status">Outcome recorded as {release.status}. This release is final.</p>
        )}
      </div>
    </section>
  )
}

function ReleaseDetails({ projectId, releaseId }) {
  const [release, setRelease] = useState(null)
  const [projectName, setProjectName] = useState('')
  const [componentName, setComponentName] = useState('')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    window.scrollTo(0, 0)
    Promise.all([releaseRequest('GET', projectId, releaseId), projectRequest('GET', projectId),
      componentRequest('GET', projectId)])
      .then(([result, project, components]) => {
        if (!active) return
        setProjectName(project.name)
        setComponentName(components.find(item => item._id === result.componentId)?.name ?? result.componentId)
        setRelease(result)
      })
      .catch(err => { if (active) setError(err.message) })
    return () => { active = false }
  }, [projectId, releaseId, attempt])

  function reload() {
    setRelease(null)
    setError('')
    setAttempt(attempt + 1)
  }

  return (
    <main className="projects release-page">
      <title>{release ? `${release.version} · ${projectName} · PreFlight` : 'Release · PreFlight'}</title>
      <Link className="back-link" to="/projects">← All projects</Link>
      {projectName && <ProjectHeader projectId={projectId} name={projectName} />}
      <div className="release-path">
        <Link to={`/projects/${encodeURIComponent(projectId)}/releases`}>Release history</Link>
        <span aria-hidden="true">/</span> Release details
      </div>
      {error ? (
        <section className="project-error">
          <h2>Could not load release</h2>
          <p role="alert">{error}</p>
          <button type="button" onClick={reload}>Retry</button>
        </section>
      ) : !release ? (
        <p role="status">Loading release…</p>
      ) : (
        <>
          <section className="release-summary">
            <div className="release-heading">
              <h2>{release.version}</h2>
              <span className="badge" role="status" data-status={release.status}>{release.status}</span>
            </div>
            <p className="release-context">{componentName}</p>
            <p className="release-changes">{release.changeSummary}</p>
            <div className="release-meta">
              <span data-risk={release.riskLevel}>{release.riskLevel} risk</span>
              <span>Recorded at creation · Advisory only</span>
              <time dateTime={release.createdAt}>{new Date(release.createdAt).toLocaleString('en-GB', {
                dateStyle: 'medium', timeStyle: 'short',
              })}</time>
            </div>
          </section>
          <ReleaseChecklist release={release} onSaved={setRelease} onReload={reload} />
        </>
      )}
    </main>
  )
}

export default function ReleasePage() {
  const { projectId, releaseId } = useParams()
  return <ReleaseDetails key={projectId + '/' + releaseId} projectId={projectId} releaseId={releaseId} />
}
