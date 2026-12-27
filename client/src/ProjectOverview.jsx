import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { projectRequest } from './projects.js'
import { overviewCounts } from './overview.js'
import ListStatus from './ListStatus.jsx'

function CountLink({ to, label, count, list, children }) {
  return (
    <div className="overview-stat">
      <Link to={to}>
        <span className="stat-icon" aria-hidden="true">{children}</span>
        <span className="stat-label">{label}</span>
        <strong className={count === null ? 'stat-wait' : undefined} aria-live="polite">
          {count ?? (list.error ? 'Unavailable' : 'Loading…')}
        </strong>
        <svg className="stat-arrow" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 12h16m-7-7 7 7-7 7" />
        </svg>
      </Link>
      {list.error && <ListStatus list={list} name={to} />}
    </div>
  )
}

export default function ProjectOverview() {
  const { project, onEdit, onDeleted, components, incidents, releases } = useOutletContext()
  const counts = overviewCounts(components.data, incidents.data, releases.data)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })

  async function remove() {
    if (deleting || !window.confirm(`Delete “${project.name}”? This cannot be undone.`)) return
    setDeleting(true)
    setError('')
    try {
      await projectRequest('DELETE', project._id)
      onDeleted()
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="overview-stats" role="group" aria-label="Project overview">
        <CountLink to="components" label="Components" count={counts.components} list={components}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12L3 7m9 5 9-5M7.5 4.5l9 5" />
          </svg>
        </CountLink>
        <CountLink to="incidents" label="Unresolved incidents" count={counts.unresolved} list={incidents}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10.3 4.2a2 2 0 0 1 3.4 0l8 14A1.9 1.9 0 0 1 20 21H4a1.9 1.9 0 0 1-1.7-2.8zM12 9v4m0 3.5v.1" />
          </svg>
        </CountLink>
        <CountLink to="releases" label="Total releases" count={counts.releases} list={releases}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 5a2 2 0 0 1 2-2h7l9 9a2 2 0 0 1 0 2.8l-6.2 6.2a2 2 0 0 1-2.8 0l-9-9Z" />
            <circle cx="8.3" cy="8.3" r="1.4" />
          </svg>
        </CountLink>
      </div>
      {counts.components === 0 && (
        <p className="empty-overview">
          <Link to="components">Add your first component</Link> to record incidents and create releases.
        </p>
      )}
      <section className="project-details">
        <div className="project-heading">
          <h2>Project details</h2>
          <button type="button" disabled={deleting} onClick={() => { setError(''); onEdit() }}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m4 16-1 5 5-1L21 7l-4-4L4 16Zm10-10 4 4" />
            </svg>
            Edit project
          </button>
        </div>
        <dl>
          <dt>Description</dt>
          <dd>{project.description || 'No description'}</dd>
          <dt>Repository</dt>
          <dd>{project.repositoryUrl
            ? <a href={project.repositoryUrl} target="_blank" rel="noreferrer">{project.repositoryUrl}</a>
            : 'No repository URL'}</dd>
        </dl>
        <div className="detail-footer">
          <div>Created {date.format(new Date(project.createdAt))} · Updated {date.format(new Date(project.updatedAt))}</div>
          <button className="secondary danger" type="button" disabled={deleting} onClick={remove}>
            {deleting ? 'Deleting…' : 'Delete project'}
          </button>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
      </section>
    </>
  )
}
