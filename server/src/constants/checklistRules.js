export const checklistRules = [
    ['tests', 'Verify relevant tests pass', () => true],
    ['configuration', 'Confirm configuration is correct', () => true],
    ['rollback-plan', 'Verify that a rollback plan exists', () => true],
    ['compatibility', 'Verify compatibility with dependent components', c => c.affected.length > 0],
    ['database', 'Verify migration and backup readiness', c => c.component.type === 'database'],
    ['integration', 'Verify external connectivity and credentials', c => c.component.type === 'integration'],
    ['risk-review', 'Review all risk reasons', c => c.risk.level.toLowerCase() === 'high'],
];
