import Component, { componentTypes, criticalities } from '../models/Component.js'
import Incident from '../models/Incident.js'
import Release from '../models/Release.js'

const allowedFields = ['name', 'type', 'criticality', 'description']

function readComponentFields(body, creating = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Send a JSON object with component details.' }
  }

  const fields = {}
  for (const [key, value] of Object.entries(body)) {
    if (!allowedFields.includes(key)) {
      return { error: 'Only name, type, criticality and description are allowed.' }
    }
    if (typeof value !== 'string') return { error: `${key} must be a string.` }
    fields[key] = value.trim()
  }

  if ((creating && !fields.name) || fields.name === '') {
    return { error: 'Component name is required.' }
  }
  if ((creating || 'type' in fields) && !componentTypes.includes(fields.type)) {
    return { error: `Choose a component type from ${componentTypes.join(', ')}.` }
  }
  if ((creating || 'criticality' in fields) && !criticalities.includes(fields.criticality)) {
    return { error: 'Criticality must be Low, Medium or High.' }
  }
  if (!Object.keys(fields).length) return { error: 'Provide at least one field to update.' }
  return { fields }
}

export async function listComponents(req, res) {
  const components = await Component.find({ projectId: req.params.projectId })
    .sort({ updatedAt: -1, _id: -1 })
  res.json(components)
}

export async function createComponent(req, res) {
  const { fields, error } = readComponentFields(req.body, true)
  if (error) return res.status(400).json({ message: error })
  const component = await Component.create({ ...fields, projectId: req.params.projectId })
  res.status(201).json(component)
}

export async function updateComponent(req, res) {
  const { fields, error } = readComponentFields(req.body)
  if (error) return res.status(400).json({ message: error })
  const { projectId, componentId } = req.params
  const component = await Component.findOneAndUpdate(
    { _id: componentId, projectId }, { $set: fields }, { returnDocument: 'after', runValidators: true },
  )
  if (!component) return res.status(404).json({ message: 'Component not found.' })
  res.json(component)
}

export async function deleteComponent(req, res) {
  const { projectId, componentId } = req.params
  if (await Incident.exists({ projectId, componentId })) {
    return res.status(409).json({ message: 'This component is still referenced by an incident.' })
  }
  if (await Release.exists({ projectId, componentId })) {
    return res.status(409).json({ message: 'This component is part of the release history.' })
  }
  const component = await Component.findOneAndDelete({ _id: componentId, projectId })
  if (!component) return res.status(404).json({ message: 'Component not found.' })
  res.status(204).end()
}
