import { Router } from 'express'
import mongoose from 'mongoose'
import {
  createProject, deleteProject, getProject, listProjects, updateProject,
} from '../controllers/projects.js'

const router = Router()

router.param('projectId', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'Invalid project ID.' })
  }
  next()
})

router.route('/').get(listProjects).post(createProject)
router.route('/:projectId').get(getProject).patch(updateProject).delete(deleteProject)

export default router
