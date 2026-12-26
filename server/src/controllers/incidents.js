import mongoose from 'mongoose'
import Component from '../models/Component.js'
import Incident, { severities, statuses } from '../models/Incident.js'

const details = ['title', 'description', 'severity']
const resolution = ['rootCause', 'fix', 'preventionCheck']
const transitions = {
  Open: ['Investigating', 'Resolved'],
  Investigating: ['Resolved'],
  Resolved: [],
}

function readIncidentFields(body, creating = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Send a JSON object with incident details.' }
  }
  const allowed = creating ? [...details, 'componentId'] : [...details, 'status', ...resolution]
  const fields = {}
  for (const [key, value] of Object.entries(body)) {
    if (!allowed.includes(key)) return { error: `Only these fields are allowed: ${allowed.join(', ')}.` }
    if (typeof value !== 'string') return { error: `${key} must be a string.` }
    fields[key] = value.trim()
  }
  if (creating && !mongoose.isObjectIdOrHexString(fields.componentId)) {
    return { error: 'Choose a valid component ID.' }
  }
  if ((creating && !fields.title) || fields.title === '') {
    return { error: 'Incident title is required.' }
  }
  if ((creating || 'severity' in fields) && !severities.includes(fields.severity)) {
    return { error: 'Severity must be Low, Medium or High.' }
  }
  if ('status' in fields && !statuses.includes(fields.status)) {
    return { error: 'Status must be Open, Investigating or Resolved.' }
  }
  if (!Object.keys(fields).length) return { error: 'Provide at least one field to update.' }
  return { fields }
}

export async function listIncidents(req, res) {
  const incidents = await Incident.find({ projectId: req.params.projectId })
    .sort({ updatedAt: -1, _id: -1 })
  res.json(incidents)
}

export async function createIncident(req, res) {
  const { projectId } = req.params
  const { fields, error } = readIncidentFields(req.body, true)
  if (error) return res.status(400).json({ message: error })
  const component = await Component.exists({ _id: fields.componentId, projectId })
  if (!component) {
    return res.status(404).json({ message: 'Component not found in this project.' })
  }
  const incident = await Incident.create({ ...fields, projectId })
  res.status(201).json(incident)
}

export async function updateIncident(req, res) {
  const { projectId, incidentId } = req.params
  const { fields, error } = readIncidentFields(req.body)
  if (error) return res.status(400).json({ message: error })
  const incident = await Incident.findOne({ _id: incidentId, projectId })
  if (!incident) return res.status(404).json({ message: 'Incident not found.' })
  const component = await Component.exists({ _id: incident.componentId, projectId })
  if (!component) {
    return res.status(404).json({ message: 'Component not found in this project.' })
  }

  if (fields.status && !transitions[incident.status].includes(fields.status)) {
    return res.status(409).json({ message: `Cannot move from ${incident.status} to ${fields.status}.` })
  }
  if ((fields.status ?? incident.status) === 'Resolved') {
    // Require all three on transition. A later correction may keep the other saved values.
    const values = incident.status === 'Resolved' ? { ...incident.toObject(), ...fields } : fields
    if (resolution.some(key => !values[key])) {
      return res.status(400).json({ message: 'Root cause, fix and prevention check are all required.' })
    }
    if (fields.status === 'Resolved') fields.resolvedAt = new Date()
  } else if (resolution.some(key => key in fields)) {
    return res.status(400).json({ message: 'Provide resolution details only when resolving an incident.' })
  }

  incident.set(fields)
  await incident.save()
  res.json(incident)
}

export async function deleteIncident(req, res) {
  const { projectId, incidentId } = req.params
  const incident = await Incident.findOneAndDelete({ _id: incidentId, projectId })
  if (!incident) return res.status(404).json({ message: 'Incident not found.' })
  res.status(204).end()
}
