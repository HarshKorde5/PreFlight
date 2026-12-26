import { useEffect, useRef, useState } from 'react'
import { componentRequest } from './projects.js'

const types = ['Frontend', 'Backend', 'Database', 'Integration', 'Other']
const criticalities = ['Low', 'Medium', 'High']

export default function ComponentForm({ projectId, component, onSaved, onCancel }) {
  const dialog = useRef(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const editing = !!component._id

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

    const inputs = event.currentTarget.elements
    const fields = {
      name: inputs.name.value.trim(),
      type: inputs.type.value,
      criticality: inputs.criticality.value,
      description: inputs.description.value.trim(),
    }
    const problems = {}
    if (!fields.name) problems.name = 'Component name is required.'
    if (!types.includes(fields.type)) problems.type = 'Choose a component type.'
    if (!criticalities.includes(fields.criticality)) problems.criticality = 'Choose a criticality level.'
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if (first) {
      inputs[first].focus()
      return
    }

    setSaving(true)
    try {
      const saved = await componentRequest(editing ? 'PATCH' : 'POST', projectId, component._id, fields)
      onSaved(saved)
    } catch (err) {
      setErrors({ request: err.message })
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="component-title" onCancel={event => {
      event.preventDefault()
      if (!saving) onCancel()
    }}>
      <form onSubmit={submit} onChange={clearError} noValidate>
        <h2 id="component-title">{editing ? 'Edit component' : 'New component'}</h2>
        <fieldset disabled={saving}>
          <label htmlFor="component-name">Component name</label>
          <input id="component-name" name="name" defaultValue={component.name} required
            aria-invalid={!!errors.name} aria-describedby={errors.name ? 'component-name-error' : undefined} />
          {errors.name && <p className="error" role="alert" id="component-name-error">{errors.name}</p>}

          <div className="component-choices">
            <div>
              <label htmlFor="component-type">Type</label>
              <select id="component-type" name="type" defaultValue={component.type || ''} required
                aria-invalid={!!errors.type} aria-describedby={errors.type ? 'type-error' : undefined}>
                <option value="" disabled>Select type</option>
                {types.map(type => <option key={type}>{type}</option>)}
              </select>
              {errors.type && <p className="error" role="alert" id="type-error">{errors.type}</p>}
            </div>
            <div>
              <label htmlFor="criticality">Criticality</label>
              <select id="criticality" name="criticality" defaultValue={component.criticality || ''} required
                aria-invalid={!!errors.criticality} aria-describedby={errors.criticality ? 'criticality-error' : undefined}>
                <option value="" disabled>Select level</option>
                {criticalities.map(level => <option key={level}>{level}</option>)}
              </select>
              {errors.criticality && <p className="error" role="alert" id="criticality-error">{errors.criticality}</p>}
            </div>
          </div>

          <label htmlFor="component-description">Description <span>(optional)</span></label>
          <textarea id="component-description" name="description" rows="3" defaultValue={component.description} />

          {errors.request && <p className="error" role="alert">{errors.request}</p>}
          <div className="actions">
            <button className="secondary" type="button" onClick={onCancel}>Cancel</button>
            <button type="submit">{saving ? 'Saving…' : editing ? 'Save changes' : 'Create component'}</button>
          </div>
        </fieldset>
      </form>
    </dialog>
  )
}
