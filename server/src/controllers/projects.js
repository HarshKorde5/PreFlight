import Project, { isRepositoryUrl } from '../models/Project.js'
import Component from '../models/Component.js'
import Incident from '../models/Incident.js'
import Release from '../models/Release.js'

const allowedFields = ['name', 'description', 'repositoryUrl']

function readProjectFields(body, creating = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Send a JSON object with project details.' }
  }

  const fields = {}
  for (const [key, value] of Object.entries(body)) {
    if (!allowedFields.includes(key)) {
      return { error: 'Only name, description and repositoryUrl are allowed.' }
    }
    if (typeof value !== 'string') return { error: `${key} must be a string.` }
    fields[key] = value.trim()
  }

  if ((creating && !fields.name) || fields.name === '') {
    return { error: 'Project name is required.' }
  }
  if (fields.repositoryUrl && !isRepositoryUrl(fields.repositoryUrl)) {
    return { error: 'Enter a valid HTTP or HTTPS repository URL.' }
  }
  if (!Object.keys(fields).length) return { error: 'Provide at least one field to update.' }
  return { fields }
}

export async function listProjects(req, res) {
  const projects = await Project.find().sort({ updatedAt: -1, _id: -1 })
  res.json(projects)
}

export async function createProject(req, res) {
  const { fields, error } = readProjectFields(req.body, true)
  if (error) return res.status(400).json({ message: error })
  const project = await Project.create(fields)
  res.status(201).json(project)
}

export async function getProject(req, res) {
  const project = await Project.findById(req.params.projectId)
  if (!project) return res.status(404).json({ message: 'Project not found.' })
  res.json(project)
}

export async function updateProject(req, res) {
  const { fields, error } = readProjectFields(req.body)
  if (error) return res.status(400).json({ message: error })
  const project = await Project.findByIdAndUpdate(
    req.params.projectId, { $set: fields }, { returnDocument: 'after', runValidators: true },
  )
  if (!project) return res.status(404).json({ message: 'Project not found.' })
  res.json(project)
}

export function forExistingProject(handler) {
  return async (req, res) => {
    const exists = await Project.exists({ _id: req.params.projectId })
    if (!exists) return res.status(404).json({ message: 'Project not found.' })
    return handler(req, res)
  }
}

export async function deleteProject(req, res) {
  if (await Release.exists({ projectId: req.params.projectId })) {
    return res.status(409).json({ message: 'A project with release history cannot be deleted.' })
  }
  if (await Incident.exists({ projectId: req.params.projectId })) {
    return res.status(409).json({ message: 'Delete all incidents before deleting this project.' })
  }
  if (await Component.exists({ projectId: req.params.projectId })) {
    return res.status(409).json({ message: 'Delete all components before deleting this project.' })
  }
  const project = await Project.findByIdAndDelete(req.params.projectId)
  if (!project) return res.status(404).json({ message: 'Project not found.' })
  res.status(204).end()
}
