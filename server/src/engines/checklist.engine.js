import { createHash } from 'node:crypto';
import { checklistRules } from '../constants/checklistRules.js';
export const normalizeCheck = s => s.trim().replace(/\s+/g, ' ').toLowerCase();
export function generateChecklist({ component, affected, risk, incidents }) {
    const map = new Map();
    function add(key, description, source, id) {
        const normalized = normalizeCheck(description); if (!normalized) return;
        if (!map.has(normalized)) map.set(normalized, { key, description: description.trim(), source, sourceIncidentIds: [], required: true, completed: false, completedAt: null });
        const item = map.get(normalized); if (id && !item.sourceIncidentIds.includes(String(id))) item.sourceIncidentIds.push(String(id));
    }
    for (const [key, description, when] of checklistRules) if (when({ component, affected, risk })) add(`baseline:${key}`, description, 'baseline');
    for (const incident of incidents.filter(i => i.status === 'resolved').sort((a, b) => String(a._id).localeCompare(String(b._id)))) {
        for (const description of (Array.isArray(incident.preventionChecks) ? incident.preventionChecks : [incident.preventionCheck])) {
            if (typeof description !== 'string' || !description.trim()) continue;
            add('incident:' + createHash('sha256').update(normalizeCheck(description)).digest('hex'), description, 'incident', incident._id);
        }
    }
    return [...map.values()];
}
