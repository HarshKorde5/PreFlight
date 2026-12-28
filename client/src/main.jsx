import { createRoot } from 'react-dom/client'
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import './styles.css'
import HealthPage from './HealthPage.jsx'
import ProjectsPage from './ProjectsPage.jsx'
import ProjectOverview from './ProjectOverview.jsx'
import ComponentsSection from './ComponentsSection.jsx'
import IncidentsSection from './IncidentsSection.jsx'
import ReleasesSection from './ReleasesSection.jsx'
import ReleasePage from './ReleasePage.jsx'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <header>
      <div className="brand"><img src="/plane.svg" alt="" />PreFlight</div>
      <nav aria-label="Main navigation">
        <NavLink to="/projects">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 3h18" />
          </svg>
          Projects
        </NavLink>
        <NavLink to="/" end>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12h5l3-8 4 16 3-8h5" />
          </svg>
          System health
        </NavLink>
      </nav>
      <div className="environment">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="4" width="18" height="13" rx="2" />
          <path d="M12 17v4m-4 0h8" />
        </svg>
        {import.meta.env.DEV ? 'Local development' : 'Live demo'}
      </div>
    </header>
    <Routes>
      <Route path="/" element={<HealthPage />} />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="/projects/:projectId" element={<ProjectsPage />}>
        <Route index element={<ProjectOverview />} />
        <Route path="components" element={<ComponentsSection />} />
        <Route path="incidents" element={<IncidentsSection />} />
        <Route path="releases" element={<ReleasesSection />} />
      </Route>
      <Route path="/projects/:projectId/releases/:releaseId" element={<ReleasePage />} />
    </Routes>
  </BrowserRouter>,
)
