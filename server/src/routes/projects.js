import { Router } from 'express'
import mongoose from 'mongoose'
import {
  createProject, deleteProject, forExistingProject, getProject, listProjects, updateProject,
} from '../controllers/projects.js'
import {
  createComponent, deleteComponent, listComponents, updateComponent,
} from '../controllers/components.js'
import {
  createIncident, deleteIncident, listIncidents, updateIncident,
} from '../controllers/incidents.js'
import {
  createRelease, getRelease, listReleases, updateChecklistItem, updateReleaseStatus,
} from '../controllers/releases.js'

const router = Router()

// In this single API process, keep the parent/child checks and their writes together.
// Otherwise a project could be deleted between checking it and inserting its first component.
const pendingWrites = new Map()

function serializeProjectWrite(handler) {
  return async (req, res) => {
    const key = req.params.projectId.toLowerCase()
    const previous = pendingWrites.get(key)
    const { promise, resolve } = Promise.withResolvers()
    pendingWrites.set(key, promise)
    if (previous) await previous
    try {
      await handler(req, res)
    } finally {
      resolve()
      if (pendingWrites.get(key) === promise) pendingWrites.delete(key)
    }
  }
}

router.param('projectId', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'Invalid project ID.' })
  }
  next()
})

router.param('componentId', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'Invalid component ID.' })
  }
  next()
})

router.param('incidentId', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'Invalid incident ID.' })
  }
  next()
})

router.param('releaseId', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'Invalid release ID.' })
  }
  next()
})

router.param('itemId', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'Invalid checklist item ID.' })
  }
  next()
})

router.route('/').get(listProjects).post(createProject)
router.route('/:projectId')
  .get(getProject)
  .patch(updateProject)
  .delete(serializeProjectWrite(deleteProject))
router.route('/:projectId/components')
  .get(forExistingProject(listComponents))
  .post(serializeProjectWrite(forExistingProject(createComponent)))
router.route('/:projectId/components/:componentId')
  .patch(forExistingProject(updateComponent))
  .delete(serializeProjectWrite(forExistingProject(deleteComponent)))
router.route('/:projectId/incidents')
  .get(forExistingProject(listIncidents))
  .post(serializeProjectWrite(forExistingProject(createIncident)))
router.route('/:projectId/incidents/:incidentId')
  .patch(serializeProjectWrite(forExistingProject(updateIncident)))
  .delete(serializeProjectWrite(forExistingProject(deleteIncident)))
router.route('/:projectId/releases')
  .get(forExistingProject(listReleases))
  .post(serializeProjectWrite(forExistingProject(createRelease)))
router.get('/:projectId/releases/:releaseId', forExistingProject(getRelease))
router.patch('/:projectId/releases/:releaseId/checklist/:itemId', forExistingProject(updateChecklistItem))
router.patch('/:projectId/releases/:releaseId/status', forExistingProject(updateReleaseStatus))

export default router
