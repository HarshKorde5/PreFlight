import { createHash } from 'node:crypto';
import Release from '../models/release.model.js';
import { generateChecklist } from '../engines/checklist.engine.js';
import { assertStatus, validateApproval, terminalStatuses, conflict } from '../engines/release-gate.engine.js';
const missing = message => Object.assign(new Error(message), { status: 404, statusCode: 404 });
const id = x => String(x?.toHexString?.() ?? x?._id ?? x?.componentId ?? x?.id ?? x);
const canonical = x => Array.isArray(x) ? x.map(canonical) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canonical(x[k])])) : x;
const hash = x => createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex');
export function createReleaseService(adapter, { Model = Release } = {}) {
    async function assess(input) {
        const { projectId, componentId, environment } = input;
        if (!await adapter.loadProject(projectId)) throw missing('Project not found');
        const components = await adapter.loadComponents(projectId);
        const component = components.find(c => id(c) === String(componentId));
        if (!component) throw missing('Component not found in project');
        const affected = [...new Map((await adapter.impact({ components, component })).map(c => [id(c), { ...c, componentId: id(c) }])).values()].filter(c => c.componentId !== String(componentId)).sort((a, b) => a.componentId.localeCompare(b.componentId));
        const scope = [...new Set([String(componentId), ...affected.map(c => c.componentId)])];
        const incidents = await adapter.loadIncidents(projectId, scope);
        const previous = await Model.findOne({ projectId, componentId, environment, status: { $in: terminalStatuses } }).sort({ completedAt: -1, _id: -1 }).lean();
        const risk = await adapter.risk({ component, components, affected, incidents, previous, environment, now: new Date() });
        if (!Number.isFinite(risk.score) || !['low', 'medium', 'high'].includes(risk.level?.toLowerCase()) || !Array.isArray(risk.reasons)) throw new Error('Invalid Stage 3 risk contract');
        const riskSnapshot = { score: risk.score, level: risk.level.toLowerCase(), reasons: risk.reasons, assessedAt: new Date() };
        const checklist = generateChecklist({ component, affected, risk: riskSnapshot, incidents });
        const topology = components.map(c => ({ id: id(c), type: c.type, criticality: c.criticality, tier: c.tier, dependsOn: (c.dependsOn ?? []).map(id).sort() })).sort((a, b) => a.id.localeCompare(b.id));
        const assessmentHash = hash({ topology, affected: affected.map(c => ({ id: c.componentId, depth: c.depth ?? null })), risk: { score: risk.score, level: riskSnapshot.level, reasons: risk.reasons }, checks: checklist.map(c => ({ key: c.key, required: c.required, sourceIncidentIds: c.sourceIncidentIds })), previous: previous ? id(previous) : null });
        return { riskSnapshot, affectedComponents: affected, checklist, assessmentHash };
    }
    async function get(releaseId) { const r = await Model.findById(releaseId); if (!r) throw missing('Release not found'); return r; }
    async function save(r) { try { return await r.save(); } catch (e) { if (e.name === 'VersionError') throw conflict('Release changed. Refresh and retry.'); throw e; } }
    return {
        async create(input) { return Model.create({ ...input, ...await assess(input) }); },
        async list(projectId) { if (!await adapter.loadProject(projectId)) throw missing('Project not found'); return Model.find({ projectId }).sort({ createdAt: -1 }).limit(100).lean(); }, get,
        async toggle(releaseId, itemId, completed) { const r = await get(releaseId); assertStatus(r, 'assessed'); const item = r.checklist.find(i => i.key === itemId); if (!item) throw missing('Checklist item not found'); item.completed = completed; item.completedAt = completed ? new Date() : null; return save(r); },
        async approve(releaseId, reason) { const r = await get(releaseId); assertStatus(r, 'assessed'); const fresh = await assess(r); validateApproval(r, reason, fresh.assessmentHash); r.status = 'approved'; r.overrideReason = reason?.trim() ?? ''; r.approvedAt = new Date(); return save(r); },
        async outcome(releaseId, status) { const r = await get(releaseId); assertStatus(r, 'approved'); if (!terminalStatuses.includes(status)) throw conflict('Invalid outcome'); r.status = status; r.completedAt = new Date(); return save(r); }
    };
}
