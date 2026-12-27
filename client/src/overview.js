// An unloaded list has no count yet. Only a successful empty list means zero.
export function overviewCounts(components, incidents, releases) {
  return {
    components: components?.length ?? null,
    unresolved: incidents?.filter(item => item.status === 'Open' || item.status === 'Investigating').length ?? null,
    releases: releases?.length ?? null,
  }
}
