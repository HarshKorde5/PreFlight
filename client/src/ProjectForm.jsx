import { useEffect, useRef, useState } from 'react'
import { projectRequest } from './projects.js'

function isRepositoryUrl(value) {
  if (value === '') return true
  return /^https?:\/\/[^/?#]/i.test(value) && !/[\s\\]/.test(value) && URL.canParse(value)
}

export default function ProjectForm({ project, onSaved, onCancel }) {
  const dialog = useRef(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    dialog.current.showModal()
  }, [])

  function clearError(event) {
    const field = event.target.name
    if (errors[field] || errors.request) {
      setErrors({ ...errors, [field]: '', request: '' })
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return

    const form = event.currentTarget
    const name = form.elements.name.value.trim()
    const description = form.elements.description.value.trim()
    const repositoryUrl = form.elements.repositoryUrl.value.trim()
    const problems = {}
    if (!name) problems.name = 'Project name is required.'
    if (!isRepositoryUrl(repositoryUrl)) {
      problems.repositoryUrl = 'Enter a valid HTTP or HTTPS repository URL.'
    }
    setErrors(problems)
    if (problems.name || problems.repositoryUrl) {
      form.elements[problems.name ? 'name' : 'repositoryUrl'].focus()
      return
    }

    setSaving(true)
    try {
      const saved = await projectRequest(project ? 'PATCH' : 'POST', project?._id, {
        name, description, repositoryUrl,
      })
      onSaved(saved)
    } catch (error) {
      setErrors({ request: error.message })
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="form-title" onCancel={event => {
      event.preventDefault()
      if (!saving) onCancel()
    }}>
      <form onSubmit={submit} onChange={clearError} noValidate>
        <h2 id="form-title">{project ? 'Edit project' : 'New project'}</h2>
        <fieldset disabled={saving}>
          <label htmlFor="name">Project name</label>
          <input id="name" name="name" required defaultValue={project?.name}
            aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} />
          {errors.name && <p className="error" role="alert" id="name-error">{errors.name}</p>}

          <label htmlFor="description">Description <span>(optional)</span></label>
          <textarea id="description" name="description" rows="3" defaultValue={project?.description} />

          <label htmlFor="repositoryUrl">Repository URL <span>(optional)</span></label>
          <input id="repositoryUrl" name="repositoryUrl" type="url" defaultValue={project?.repositoryUrl}
            placeholder="https://example.org/project" aria-invalid={!!errors.repositoryUrl}
            aria-describedby={errors.repositoryUrl ? 'url-error' : undefined} />
          {errors.repositoryUrl && <p className="error" role="alert" id="url-error">{errors.repositoryUrl}</p>}

          {errors.request && <p className="error" role="alert">{errors.request}</p>}
          <div className="actions">
            <button className="secondary" type="button" onClick={onCancel}>Cancel</button>
            <button type="submit">{saving ? 'Saving…' : project ? 'Save changes' : 'Create project'}</button>
          </div>
        </fieldset>
      </form>
    </dialog>
  )
}
