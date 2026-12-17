import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Plus,
  Boxes,
  ArrowLeft,
  Trash2,
  Pencil,
  X,
  Loader2,
  Database,
  Server,
  Puzzle,
  Layers,
  AlertCircle,
} from "lucide-react";

import {
  getProjectComponents,
  createComponent,
  updateComponent,
  deleteComponent,
} from "../services/componentService";

import { getProjectById } from "../services/projectService";

const componentIcons = {
  module: Layers,
  service: Server,
  database: Database,
  integration: Puzzle,
};

function ComponentsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [components, setComponents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const initialForm = {
    name: "",
    description: "",
    type: "module",
    ownerTeam: "",
    criticality: "medium",
    dependsOn: [],
  };

  const [formData, setFormData] = useState(initialForm);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [projectResponse, componentResponse] =
        await Promise.all([
          getProjectById(projectId),
          getProjectComponents(projectId),
        ]);

      setProject(projectResponse.data);
      setComponents(componentResponse.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleDependencyChange = (componentId) => {
    setFormData((previous) => {
      const alreadySelected = previous.dependsOn.includes(componentId);

      return {
        ...previous,
        dependsOn: alreadySelected
          ? previous.dependsOn.filter((id) => id !== componentId)
          : [...previous.dependsOn, componentId],
      };
    });
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        await updateComponent(editingId, formData);
      } else {
        await createComponent(projectId, formData);
      }

      resetForm();
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (component) => {
    setFormData({
      name: component.name,
      description: component.description || "",
      type: component.type,
      ownerTeam: component.ownerTeam,
      criticality: component.criticality || "medium",
      dependsOn: (component.dependsOn || []).map((dependency) =>
        typeof dependency === "string"
          ? dependency
          : dependency._id
      ),
    });

    setEditingId(component._id);
    setShowForm(true);
  };

  const handleDelete = async (componentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this component?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await deleteComponent(componentId);
      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const criticalityClass = (criticality) => {
    return `criticality-${criticality}`;
  };

  if (loading) {
    return (
      <div className="empty-state">
        <Loader2 className="spin" size={30} />
        Loading workspace...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="page-container">
        <div className="error-message">
          {error || "Project not found"}
        </div>

        <button
          className="secondary-btn"
          onClick={() => navigate("/")}
        >
          <ArrowLeft size={16} />
          Back to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="breadcrumb">
        <button
          className="breadcrumb-link"
          onClick={() => navigate("/")}
        >
          Projects
        </button>

        <span>/</span>
        <span>{project.name}</span>
      </div>

      <header className="page-header">
        <div>
          <p className="eyebrow">
            PREFLIGHT / COMPONENT REGISTRY
          </p>

          <h1>Components</h1>

          <p className="subtitle">
            Manage the components and dependencies of{" "}
            <strong>{project.name}</strong>.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          Add Component
        </button>
      </header>

      {error && (
        <div className="error-message">
          <AlertCircle size={17} />
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <section className="registry-summary">
        <div className="summary-icon">
          <Boxes size={22} />
        </div>

        <div>
          <p>Total Components</p>
          <h2>{components.length}</h2>
        </div>
      </section>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal component-modal">
            <div className="modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Component" : "Register Component"}
                </h2>

                <p>
                  Add component information and configure dependencies.
                </p>
              </div>

              <button className="icon-btn" onClick={resetForm}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Component Name *</label>

              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Risk Engine"
                required
              />

              <label>Description</label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe this component..."
                rows={2}
              />

              <div className="form-row">
                <div>
                  <label>Component Type *</label>

                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    required
                  >
                    <option value="module">Module</option>
                    <option value="service">Service</option>
                    <option value="database">Database</option>
                    <option value="integration">Integration</option>
                  </select>
                </div>

                <div>
                  <label>Criticality *</label>

                  <select
                    name="criticality"
                    value={formData.criticality}
                    onChange={handleChange}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <label>Owner Team *</label>

              <input
                name="ownerTeam"
                value={formData.ownerTeam}
                onChange={handleChange}
                placeholder="e.g. Backend"
                required
              />

              <div className="dependency-section">
                <label>Dependencies</label>

                <p className="form-hint">
                  Select existing components this component depends on.
                </p>

                {components.filter(
                  (component) => component._id !== editingId
                ).length === 0 ? (
                  <div className="dependency-empty">
                    No existing components available.
                    Register other components first.
                  </div>
                ) : (
                  <div className="dependency-list">
                    {components
                      .filter(
                        (component) => component._id !== editingId
                      )
                      .map((component) => (
                        <label
                          className="dependency-option"
                          key={component._id}
                        >
                          <input
                            type="checkbox"
                            checked={formData.dependsOn.includes(
                              component._id
                            )}
                            onChange={() =>
                              handleDependencyChange(component._id)
                            }
                          />

                          <span>
                            <strong>{component.name}</strong>
                            <small>
                              {component.type} · {component.ownerTeam}
                            </small>
                          </span>
                        </label>
                      ))}
                  </div>
                )}

                <p className="selected-count">
                  {formData.dependsOn.length} dependencies selected
                </p>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={resetForm}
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

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Component"
                      : "Register Component"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <section className="components-section">
        <div className="section-heading">
          <div>
            <h2>Registered Components</h2>
            <p>Components belonging to this project</p>
          </div>
        </div>

        {components.length === 0 ? (
          <div className="empty-state">
            <Boxes size={42} />
            <h3>No components registered</h3>
            <p>
              Start by registering components. You can establish
              dependencies after creating them.
            </p>

            <button
              className="primary-btn"
              onClick={() => setShowForm(true)}
            >
              <Plus size={17} />
              Register First Component
            </button>
          </div>
        ) : (
          <div className="components-grid">
            {components.map((component) => {
              const Icon =
                componentIcons[component.type] || Boxes;

              const dependencies = component.dependsOn || [];

              return (
                <article
                  className="component-card"
                  key={component._id}
                >
                  <div className="component-card-header">
                    <div className="component-icon">
                      <Icon size={21} />
                    </div>

                    <div className="component-actions">
                      <button
                        className="icon-btn"
                        onClick={() => handleEdit(component)}
                        title="Edit component"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="icon-btn danger-icon"
                        onClick={() => handleDelete(component._id)}
                        title="Delete component"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <h3>{component.name}</h3>

                  <p className="component-description">
                    {component.description || "No description provided."}
                  </p>

                  <div className="component-tags">
                    <span className="type-tag">
                      {component.type}
                    </span>

                    <span
                      className={criticalityClass(
                        component.criticality
                      )}
                    >
                      {component.criticality}
                    </span>
                  </div>

                  <div className="component-detail">
                    <span>Owner team</span>
                    <strong>{component.ownerTeam}</strong>
                  </div>

                  <div className="component-detail">
                    <span>Dependencies</span>
                    <strong>{dependencies.length}</strong>
                  </div>

                  {dependencies.length > 0 && (
                    <div className="dependency-chips">
                      {dependencies.map((dependency) => (
                        <span key={
                          typeof dependency === "string"
                            ? dependency
                            : dependency._id
                        }>
                          {typeof dependency === "string"
                            ? "Component"
                            : dependency.name}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default ComponentsPage;