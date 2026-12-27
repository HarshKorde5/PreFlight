import { NavLink } from 'react-router-dom'

export function FolderIcon() {
  return (
    <svg className="folder" viewBox="0 0 40 34" aria-hidden="true">
      <path fill="#df501f" d="M2 7a4 4 0 0 1 4-4h10l5 5h12a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z" />
      <rect fill="#ffe6d3" x="6" y="11" width="27" height="11" rx="2" />
      <path fill="#ff894f" d="M3 28 6 17a3.5 3.5 0 0 1 3-2.5h27a2.5 2.5 0 0 1 2.4 3L36 28a4 4 0 0 1-4 3H6a3 3 0 0 1-3-3Z" />
    </svg>
  )
}

export default function ProjectHeader({ projectId, name }) {
  const base = '/projects/' + encodeURIComponent(projectId)
  return (
    <>
      <h1><FolderIcon />{name}</h1>
      <nav className="project-nav" aria-label="Project navigation">
        <NavLink to={base} end>Overview</NavLink>
        <NavLink to={base + '/components'}>Components</NavLink>
        <NavLink to={base + '/incidents'}>Incidents</NavLink>
        <NavLink to={base + '/releases'}>Releases</NavLink>
      </nav>
    </>
  )
}
