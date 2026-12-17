import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  FolderKanban,
  ExternalLink,
  ArrowRight,
  X,
  Loader2,
  RefreshCw,
} from "lucide-react";

import {
  getProjects,
  createProject,
} from "../services/projectService";

function ProjectsPage() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    repositoryUrl: "",
  });

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getProjects();
      setProjects(response.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      await createProject(formData);

      setFormData({
        name: "",
        description: "",
        repositoryUrl: "",
      });

      setShowForm(false);

      await fetchProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openWorkspace = (projectId) => {
    navigate(`/projects/${projectId}/components`);
  };

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <p className="eyebrow">PREFLIGHT / REGISTRY</p>
          <h1>Projects</h1>
          <p className="subtitle">
            Manage your projects and their component registries.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={() => setShowForm(true)}
        >
          <Plus size={18} />
          New Project
        </button>
      </header>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div>
                <h2>Register Project</h2>
                <p>Add a new project to PreFlight.</p>
              </div>

              <button
                className="icon-btn"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Project Name *</label>
              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Release Assessment API"
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe your project..."
                rows={3}
              />

              <label>Repository URL</label>
              <input
                type="url"
                name="repositoryUrl"
                value={formData.repositoryUrl}
                onChange={handleChange}
                placeholder="https://github.com/organization/repository"
              />

              <p className="form-hint">
                Repository links are informational only. PreFlight
                does not clone or scan repositories.
              </p>

              <div className="form-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="spin" size={17} />
                  ) : (
                    <Plus size={17} />
                  )}
                  {saving ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <section className="registry-summary">
        <div className="summary-icon">
          <FolderKanban size={22} />
        </div>

        <div>
          <p>Total Projects</p>
          <h2>{projects.length}</h2>
        </div>

        <button
          className="refresh-btn"
          onClick={fetchProjects}
          title="Refresh projects"
        >
          <RefreshCw size={17} />
        </button>
      </section>

      <section className="projects-section">
        <div className="section-heading">
          <div>
            <h2>Registered Projects</h2>
            <p>Your project workspace registry</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <Loader2 className="spin" size={30} />
            <p>Loading projects...</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <FolderKanban size={40} />
            <h3>No projects registered</h3>
            <p>Create your first project to get started.</p>

            <button
              className="primary-btn"
              onClick={() => setShowForm(true)}
            >
              <Plus size={17} />
              Create Project
            </button>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((project) => (
              <article className="project-card" key={project._id}>
                <div className="project-card-top">
                  <div className="project-icon">
                    <FolderKanban size={22} />
                  </div>

                  <span className="status-label">
                    Registered
                  </span>
                </div>

                <h3>{project.name}</h3>

                <p className="project-description">
                  {project.description || "No description provided."}
                </p>

                <div className="project-meta">
                  {project.repositoryUrl ? (
                    <a
                      href={project.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="repository-link"
                    >
                      <span>GitHub</span>
                      Repository
                      <ExternalLink size={13} />
                    </a>
                  ) : (
                    <span className="muted-text">
                      No repository linked
                    </span>
                  )}
                </div>

                <div className="project-footer">
                  <span className="project-date">
                    Created{" "}
                    {new Date(project.createdAt).toLocaleDateString()}
                  </span>

                  <button
                    className="workspace-btn"
                    onClick={() => openWorkspace(project._id)}
                  >
                    Open Workspace
                    <ArrowRight size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default ProjectsPage;