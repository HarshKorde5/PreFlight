export const terminalStatuses = ['succeeded', 'failed', 'rolled_back'];
export function conflict(message) { return Object.assign(new Error(message), { status: 409, statusCode: 409 }); }
export function assertStatus(release, status) { if (release.status !== status) throw conflict(`Release must be ${status}`); }
export function validateApproval(release, reason, currentHash) {
    assertStatus(release, 'assessed');
    if (release.assessmentHash !== currentHash) throw conflict('Assessment is stale. Create a fresh assessment.');
    if (release.checklist.some(i => i.required && !i.completed)) throw conflict('Complete all required checks');
    if (release.riskSnapshot.level.toLowerCase() === 'high' && !reason?.trim()) throw conflict('High-risk acknowledgement is required');
}
