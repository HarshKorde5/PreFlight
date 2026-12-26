import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ReleaseForm from './ReleaseForm.jsx'
import { releaseRequest } from './projects.js'
import './releases.css'

function ReleaseIcon() {
  return (
    <span className="release-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M3 5a2 2 0 0 1 2-2h7l9 9a2 2 0 0 1 0 2.8l-6.2 6.2a2 2 0 0 1-2.8 0l-9-9Z" />
        <circle cx="8.3" cy="8.3" r="1.4" />
      </svg>
    </span>
  )
}

export default function ReleasesSection({ projectId, components, disabled }) {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const [releases, setReleases] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [creating, setCreating] = useState(false)
  const names = new Map(components?.map(item => [item._id, item.name]))
  const base = '/projects/' + projectId + '/releases/'

  useEffect(() => {
    let active = true
    releaseRequest('GET', projectId)
      .then(result => { if (active) setReleases(result) })
      .catch(err => { if (active) setError(err.message) })
    return () => { active = false }
  }, [projectId, attempt])

  useEffect(() => {
    if (hash !== '#releases' || (!releases && !error)) return
    // Components and incidents load independently and can push history below the viewport.
    const history = document.getElementById('releases')
    const project = history.parentElement
    const observer = new MutationObserver(showHistory)
    function showHistory() {
      if (project.querySelector('[role="status"]')) return
      observer.disconnect()
      history.scrollIntoView()
    }
    observer.observe(project, { childList: true, subtree: true })
    showHistory()
    return () => observer.disconnect()
  }, [hash, releases, error])

  return (
    <section id="releases" className="releases" aria-labelledby="releases-title">
      <div className="toolbar">
        <h2 id="releases-title">Releases {releases && <span className="count">{releases.length}</span>}</h2>
        {releases && !!components?.length && (
          <button type="button" disabled={disabled} onClick={() => setCreating(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
            New release
          </button>
        )}
      </div>
      {error ? (
        <div className="release-error">
          <p role="alert" className="error">{error}</p>
          <button className="secondary" type="button" onClick={() => {
            setError('')
            setAttempt(attempt + 1)
          }}>Retry</button>
        </div>
      ) : !releases ? (
        <p role="status">Loading releases…</p>
      ) : !releases.length ? (
        <div className="empty-releases">
          <ReleaseIcon />
          <h3>No releases yet</h3>
          <p>{components?.length === 0 ? 'Add a component above to create your first release.' :
            'Create a release to turn resolved incidents into a checklist.'}</p>
        </div>
      ) : (
        <ul>
          {releases.map(release => (
            <li key={release._id}>
              <Link to={base + release._id} className="release-link">
                <ReleaseIcon />
                <div className="release-info">
                  <h3>{release.version} <span>· {names.get(release.componentId) ?? release.componentId}</span></h3>
                  <div className="release-meta">
                    <time dateTime={release.createdAt}>{new Date(release.createdAt).toLocaleString('en-GB', {
                      dateStyle: 'medium', timeStyle: 'short',
                    })}</time>
                    <span>{release.checklist.filter(check => check.completed).length}/{release.checklist.length} checks</span>
                    <span data-risk={release.riskLevel}>{release.riskLevel} risk</span>
                  </div>
                </div>
                <span className="badge" data-status={release.status}>{release.status}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {creating && <ReleaseForm projectId={projectId} components={components}
        onSaved={release => navigate(base + release._id)} onCancel={() => setCreating(false)} />}
    </section>
  )
}
