import mongoose from 'mongoose'
import Component from '../models/Component.js'
import Incident from '../models/Incident.js'
import Release, { releaseStatuses } from '../models/Release.js'
import { buildChecklist, calculateRisk } from '../releaseRules.js'

function hasExactFields(body, keys) {
  return body && typeof body === 'object' && !Array.isArray(body)
    && Object.keys(body).length === keys.length && keys.every(key => Object.hasOwn(body, key))
}

export async function listReleases(req, res) {
  const releases = await Release.find({ projectId: req.params.projectId })
    .sort({ createdAt: -1, _id: -1 })
  res.json(releases)
}

export async function getRelease(req, res) {
  const { projectId, releaseId } = req.params
  const release = await Release.findOne({ _id: releaseId, projectId })
  if (!release) return res.status(404).json({ message: 'Release not found.' })
  res.json(release)
}

export async function createRelease(req, res) {
  const { projectId } = req.params
  const fields = ['componentId', 'version', 'changeSummary']
  if (!hasExactFields(req.body, fields) || fields.some(key => typeof req.body[key] !== 'string')) {
    return res.status(400).json({ message: 'Provide only componentId, version and changeSummary as strings.' })
  }
  const componentId = req.body.componentId.trim()
  const version = req.body.version.trim()
  const changeSummary = req.body.changeSummary.trim()
  if (!mongoose.isObjectIdOrHexString(componentId)) {
    return res.status(400).json({ message: 'Choose a valid component ID.' })
  }
  if (!version || !changeSummary) {
    return res.status(400).json({ message: 'Version and change summary are required.' })
  }

  const component = await Component.findOne({ _id: componentId, projectId }).select('criticality')
  if (!component) return res.status(404).json({ message: 'Component not found in this project.' })

  // Oldest incident first keeps the wording of the first matching check, even after edits.
  const incidents = await Incident.find({ projectId, componentId })
    .select('status severity preventionCheck').sort({ createdAt: 1, _id: 1 }).lean()
  const release = await Release.create({
    projectId, componentId, version, changeSummary,
    riskLevel: calculateRisk(component.criticality, incidents),
    checklist: buildChecklist(incidents),
  })
  res.status(201).json(release)
}

// Validate the immutable links first. The actual write must still check the current status.
async function findTarget({ projectId, releaseId, itemId }, res) {
  const filter = { _id: releaseId, projectId }
  if (itemId) filter['checklist._id'] = itemId
  const release = await Release.findOne(filter).select('componentId')
  if (!release) {
    res.status(404).json({ message: itemId ? 'Release or checklist item not found.' : 'Release not found.' })
    return
  }
  const componentId = release.componentId
  if (!(await Component.exists({ _id: componentId, projectId }))) {
    res.status(404).json({ message: 'Component not found in this project.' })
    return
  }
  return { ...filter, componentId }
}

export async function updateChecklistItem(req, res) {
  if (!hasExactFields(req.body, ['completed']) || typeof req.body.completed !== 'boolean') {
    return res.status(400).json({ message: 'Provide only completed as a boolean.' })
  }
  const target = await findTarget(req.params, res)
  if (!target) return
  const release = await Release.findOneAndUpdate(
    { ...target, status: 'Pending' },
    { $set: { 'checklist.$.completed': req.body.completed } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!release) return res.status(409).json({ message: 'Only a Pending checklist can be changed.' })
  res.json(release)
}

export async function updateReleaseStatus(req, res) {
  const status = hasExactFields(req.body, ['status']) && typeof req.body.status === 'string'
    ? req.body.status.trim() : ''
  if (!releaseStatuses.includes(status)) {
    return res.status(400).json({ message: 'Provide only a valid release status.' })
  }
  const target = await findTarget(req.params, res)
  if (!target) return
  if (status === 'Pending') {
    return res.status(409).json({ message: 'A release cannot return to Pending.' })
  }

  // Test readiness in the same MongoDB operation as the transition, even if two tabs race.
  const condition = status === 'Ready'
    ? { status: 'Pending', 'checklist.0': { $exists: true }, 'checklist.completed': { $ne: false } }
    : { status: 'Ready' }
  const release = await Release.findOneAndUpdate(
    { ...target, ...condition }, { $set: { status } }, { returnDocument: 'after', runValidators: true },
  )
  if (!release) {
    const message = status === 'Ready'
      ? 'Only a Pending release with every item checked can be marked Ready.'
      : 'Only a Ready release can have an outcome recorded.'
    return res.status(409).json({ message })
  }
  res.json(release)
}
