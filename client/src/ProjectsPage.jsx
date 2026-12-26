import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ComponentsSection from './ComponentsSection.jsx'
import IncidentsSection from './IncidentsSection.jsx'
import ReleasesSection from './ReleasesSection.jsx'
import ProjectForm from './ProjectForm.jsx'
import { projectRequest } from './projects.js'
import './projects.css'

function dateLabel(value) {
  return new Date(value).toLocaleDateString('en-GB', { dateStyle: 'medium' })
}

function FolderIcon() {
  return (
    <svg className="folder" viewBox="0 0 40 34" aria-hidden="true">
      <path fill="#df501f" d="M2 7a4 4 0 0 1 4-4h10l5 5h12a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z" />
      <rect fill="#ffe6d3" x="6" y="11" width="27" height="11" rx="2" />
      <path fill="#ff894f" d="M3 28 6 17a3.5 3.5 0 0 1 3-2.5h27a2.5 2.5 0 0 1 2.4 3L36 28a4 4 0 0 1-4 3H6a3 3 0 0 1-3-3Z" />
    </svg>
  )
}

function ProjectList({ projects, onCreate }) {
  return (
    <>
      <div className="toolbar">
        <h1>Projects <span className="count">{projects.length}</span></h1>
        <button type="button" onClick={onCreate}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
          New project
        </button>
      </div>
      {projects.length === 0 ? (
        <section className="summary empty-projects">
          <h2>No projects yet</h2>
          <p>Start with a project name. You can add a description and repository later.</p>
        </section>
      ) : (
        <div className="project-grid">
          {projects.map(project => (
            <Link key={project._id} className="project-card" to={`/projects/${project._id}`}>
              <FolderIcon />
              <h2>{project.name}</h2>
              <p>{project.description || 'No description'}</p>
              <div className="card-footer">
                <span>Updated {dateLabel(project.updatedAt)}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

function ProjectDetails({ project, onEdit }) {
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [components, setComponents] = useState(null)
  const [componentError, setComponentError] = useState('')

  function clearDeleteErrors() {
    setError('')
    setComponentError('')
  }

  async function remove() {
    if (deleting || !window.confirm(`Delete “${project.name}”? This cannot be undone.`)) return
    setDeleting(true)
    setError('')
    try {
      await projectRequest('DELETE', project._id)
      navigate('/projects', { replace: true })
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <>
      <section className="project-details">
        <div className="project-heading">
          <FolderIcon />
          <h1>{project.name}</h1>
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
          <div>Created {dateLabel(project.createdAt)} · Updated {dateLabel(project.updatedAt)}</div>
          <button className="secondary danger" type="button" disabled={deleting} onClick={remove}>
            {deleting ? 'Deleting…' : 'Delete project'}
          </button>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
      </section>
      <ComponentsSection projectId={project._id} disabled={deleting} onChanged={clearDeleteErrors}
        components={components} setComponents={setComponents}
        deleteError={componentError} setDeleteError={setComponentError} />
      <IncidentsSection projectId={project._id} disabled={deleting} onChanged={clearDeleteErrors}
        components={components} />
      <ReleasesSection projectId={project._id} components={components} disabled={deleting} />
    </>
  )
}

function ProjectView({ projectId }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    let active = true
    projectRequest('GET', projectId)
      .then(result => { if (active) setData(result) })
      .catch(err => { if (active) setError(err.message) })
    return () => { active = false }
  }, [projectId, attempt])

  function saved(project) {
    setData(projectId ? project : [project, ...data])
    setShowForm(false)
  }

  return (
    <main className={projectId ? 'projects' : 'projects project-list'}>
      <title>{projectId && data ? `${data.name} · PreFlight` : 'Projects · PreFlight'}</title>
      {projectId && <Link className="back-link" to="/projects">← All projects</Link>}
      {error ? (
        <section className="project-error">
          <h2>Could not load {projectId ? 'project' : 'projects'}</h2>
          <p role="alert">{error}</p>
          <button type="button" onClick={() => {
            setError('')
            setAttempt(attempt + 1)
          }}>Retry</button>
        </section>
      ) : !data ? (
        <p role="status">Loading {projectId ? 'project' : 'projects'}…</p>
      ) : projectId ? (
        <ProjectDetails project={data} onEdit={() => setShowForm(true)} />
      ) : (
        <ProjectList projects={data} onCreate={() => setShowForm(true)} />
      )}
      {showForm && (
        <ProjectForm project={projectId ? data : null} onSaved={saved} onCancel={() => setShowForm(false)} />
      )}
    </main>
  )
}

export default function ProjectsPage() {
  const { projectId } = useParams()
  // Reset the loaded data and open form when moving between projects and the list.
  return <ProjectView key={projectId} projectId={projectId} />
}
