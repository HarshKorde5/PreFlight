import { Router } from 'express';
import { createReleaseController } from '../controllers/release.controller.js';
export function createReleaseRouter(service) { const r = Router(), c = createReleaseController(service); r.post('/projects/:projectId/releases/check', c.create); r.get('/projects/:projectId/releases', c.list); r.get('/releases/:releaseId', c.get); r.patch('/releases/:releaseId/checklist/:itemId', c.toggle); r.post('/releases/:releaseId/approve', c.approve); r.patch('/releases/:releaseId/outcome', c.outcome); return r; }
