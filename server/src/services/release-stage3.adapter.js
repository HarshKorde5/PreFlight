// SINGLE INTEGRATION POINT: wire existing Stage 3 engines/models here.
// Do not replace your graph or risk engine. See docs/STAGE3_INTEGRATION.md.
export function createStage3Adapter({ Project, Component, Incident, impact, risk }) {
    if (!Project || !Component || typeof impact !== 'function' || typeof risk !== 'function') throw new Error('Configure Stage 3 adapter');
    return {
        loadProject: id => Project.findById(id).lean(),
        loadComponents: projectId => Component.find({ projectId }).lean(),
        loadIncidents: async (projectId, ids) => Incident ? Incident.find({ projectId, componentId: { $in: ids } }).lean() : [],
        impact, risk,
    };
}
