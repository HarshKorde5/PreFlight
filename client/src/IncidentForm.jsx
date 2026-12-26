import { useEffect, useRef, useState } from 'react'
import { incidentRequest } from './projects.js'

const resolutionFields = [
  ['rootCause', 'Root cause', 'What caused this failure?'],
  ['fix', 'Fix', 'What restored normal operation?'],
  ['preventionCheck', 'Prevention check', 'What should be checked before the next release?'],
]

export default function IncidentForm({ projectId, components, incident, resolving, onSaved, onCancel }) {
  const dialog = useRef(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const creating = !incident
  const heading = creating ? 'New incident' : resolving ? 'Resolve incident' : 'Edit incident'
  const action = creating ? 'Create incident' : resolving ? 'Resolve incident' : 'Save changes'

  useEffect(() => {
    dialog.current.showModal()
  }, [])

  function clearError(event) {
    const key = event.target.name
    if (errors[key] || errors.request) setErrors({ ...errors, [key]: '', request: '' })
  }

  function inputProps(name) {
    return {
      id: 'incident-' + name,
      name,
      defaultValue: incident?.[name] ?? '',
      required: true,
      'aria-invalid': !!errors[name],
      'aria-describedby': errors[name] ? name + '-error' : undefined,
    }
  }

  function errorFor(name) {
    return errors[name] && <p className="error" role="alert" id={name + '-error'}>{errors[name]}</p>
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const inputs = event.currentTarget.elements
    const fields = {}
    const problems = {}
    for (const input of inputs) {
      if (!input.name) continue
      const value = input.value.trim()
      fields[input.name] = value
      if (input.required && !value) problems[input.name] = input.labels[0].textContent + ' is required.'
    }
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if (first) {
      inputs.namedItem(first).focus()
      return
    }

    if (resolving) fields.status = 'Resolved'
    setSaving(true)
    try {
      const saved = await incidentRequest(creating ? 'POST' : 'PATCH', projectId, incident?._id, fields)
      onSaved(saved)
    } catch (err) {
      setErrors({ request: err.message })
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="incident-heading" onCancel={event => {
      event.preventDefault()
      if (!saving) onCancel()
    }}>
      <form onSubmit={submit} onChange={clearError} noValidate>
        <h2 id="incident-heading">{heading}</h2>
        {resolving && <p>{incident.title}</p>}
        <fieldset disabled={saving}>
          {creating && (
            <>
              <label htmlFor="incident-componentId">Component</label>
              <select {...inputProps('componentId')}>
                <option value="" disabled>Choose a component</option>
                {components.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
              </select>
              {errorFor('componentId')}
            </>
          )}
          {!resolving && (
            <>
              <label htmlFor="incident-title">Title</label>
              <input {...inputProps('title')} />
              {errorFor('title')}

              <label htmlFor="incident-severity">Severity</label>
              <select {...inputProps('severity')}>
                <option value="" disabled>Choose severity</option>
                {['Low', 'Medium', 'High'].map(level => <option key={level}>{level}</option>)}
              </select>
              {errorFor('severity')}

              <label htmlFor="incident-description">Description <span>(optional)</span></label>
              <textarea id="incident-description" name="description" rows="3"
                defaultValue={incident?.description} />
            </>
          )}
          {(resolving || incident?.status === 'Resolved') && resolutionFields.map(([key, label, hint]) => (
            <div key={key}>
              <label htmlFor={'incident-' + key}>{label}</label>
              <textarea {...inputProps(key)} rows="2" placeholder={hint} />
              {errorFor(key)}
            </div>
          ))}

          {errors.request && <p role="alert" className="error">{errors.request}</p>}
          <div className="actions">
            <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
            <button type="submit">{saving ? 'Saving…' : action}</button>
          </div>
        </fieldset>
      </form>
    </dialog>
  )
}
