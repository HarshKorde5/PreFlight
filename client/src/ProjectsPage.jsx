import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import ProjectHeader, { FolderIcon } from './ProjectHeader.jsx'
import ProjectForm from './ProjectForm.jsx'
import { componentRequest, incidentRequest, projectRequest, releaseRequest } from './projects.js'
import './projects.css'

function dateLabel(value) {
  return new Date(value).toLocaleDateString('en-GB', { dateStyle: 'medium' })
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

// Each request can fail or retry without discarding the other lists.
function useProjectData(request, projectId) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    request('GET', projectId)
      .then(result => { if (active) setData(result) })
      .catch(err => { if (active) setError(err.message) })
    return () => { active = false }
  }, [request, projectId, attempt])

  function retry() {
    setError('')
    setAttempt(value => value + 1)
  }

  return { data, setData, error, retry }
}

function ProjectWorkspace({ project, onEdit }) {
  const [deleted, setDeleted] = useState(false)
  const components = useProjectData(componentRequest, project._id)
  const incidents = useProjectData(incidentRequest, project._id)
  const releases = useProjectData(releaseRequest, project._id)

  // A delayed delete must never navigate away from a different project.
  if (deleted) return <Navigate to="/projects" replace />

  return (
    <>
      <ProjectHeader projectId={project._id} name={project.name} />
      <Outlet context={{ project, onEdit, onDeleted: () => setDeleted(true), components, incidents, releases }} />
    </>
  )
}

function ProjectView({ projectId }) {
  const { data, setData, error, retry } = useProjectData(projectRequest, projectId)
  const [showForm, setShowForm] = useState(false)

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
          <button type="button" onClick={retry}>Retry</button>
        </section>
      ) : !data ? (
        <p role="status">Loading {projectId ? 'project' : 'projects'}…</p>
      ) : projectId ? (
        <ProjectWorkspace project={data} onEdit={() => setShowForm(true)} />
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
  const { hash, pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  // Keep the release history links from earlier versions working.
  if (projectId && hash === '#releases') {
    return <Navigate replace to={`/projects/${encodeURIComponent(projectId)}/releases`} />
  }
  // Reset every list and form when the active project changes.
  return <ProjectView key={projectId} projectId={projectId} />
}
