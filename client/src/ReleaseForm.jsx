import { useEffect, useRef, useState } from 'react'
import { releaseRequest } from './projects.js'

export default function ReleaseForm({ projectId, components, onSaved, onCancel }) {
  const dialog = useRef(null)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    dialog.current.showModal()
  }, [])

  function clearError(event) {
    const key = event.target.name
    if (errors[key] || errors.request) setErrors({ ...errors, [key]: '', request: '' })
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const inputs = event.currentTarget.elements
    const fields = {
      componentId: inputs.componentId.value,
      version: inputs.version.value.trim(),
      changeSummary: inputs.changeSummary.value.trim(),
    }
    const problems = {}
    if (!fields.componentId) problems.componentId = 'Choose a component.'
    if (!fields.version) problems.version = 'Version is required.'
    if (!fields.changeSummary) problems.changeSummary = 'Change summary is required.'
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if (first) {
      inputs.namedItem(first).focus()
      return
    }

    setSaving(true)
    try {
      const release = await releaseRequest('POST', projectId, null, fields)
      onSaved(release)
    } catch (err) {
      setErrors({ request: err.message })
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="release-title" onCancel={event => {
      event.preventDefault()
      if (!saving) onCancel()
    }}>
      <form onSubmit={submit} onChange={clearError} noValidate>
        <h2 id="release-title">New release</h2>
        <p>PreFlight saves the current risk and checklist for the selected component.</p>
        <fieldset disabled={saving}>
          <label htmlFor="release-component">Component</label>
          <select id="release-component" name="componentId" defaultValue="" required
            aria-invalid={!!errors.componentId} aria-describedby={errors.componentId ? 'release-component-error' : undefined}>
            <option value="" disabled>Choose a component</option>
            {components.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
          </select>
          {errors.componentId && <p className="error" role="alert" id="release-component-error">{errors.componentId}</p>}

          <label htmlFor="release-version">Version</label>
          <input id="release-version" name="version" placeholder="e.g. v1.2.0" required
            aria-invalid={!!errors.version} aria-describedby={errors.version ? 'release-version-error' : undefined} />
          {errors.version && <p className="error" role="alert" id="release-version-error">{errors.version}</p>}

          <label htmlFor="release-summary">Change summary</label>
          <textarea id="release-summary" name="changeSummary" rows="3" placeholder="What changed?" required
            aria-invalid={!!errors.changeSummary} aria-describedby={errors.changeSummary ? 'release-summary-error' : undefined} />
          {errors.changeSummary && <p className="error" role="alert" id="release-summary-error">{errors.changeSummary}</p>}

          {errors.request && <p role="alert" className="error">{errors.request}</p>}
          <div className="actions">
            <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
            <button type="submit">{saving ? 'Creating…' : 'Create release'}</button>
          </div>
        </fieldset>
      </form>
    </dialog>
  )
}
