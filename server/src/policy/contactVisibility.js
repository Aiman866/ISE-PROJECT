// Contact Visibility policy — Level 0 (ADR-003, ADR-004, architecture §5.2).
// The one place that decides "may student A see student B's profile / contact details now?".
// It owns no data and imports no feature module. Modules that own the relevant facts register
// providers at start-up (dependency inversion):
//   block provider          { blockedUserIdsFor(viewerId) -> Promise<Set<string>> }   (Connections, S06)
//   contact-access provider { hasContactAccess(viewerId, targetId) -> Promise<boolean>,
//                             contactUserIdsFor(viewerId) -> Promise<Set<string>> }  (Connections S05, Rides S11)
// Visibility is evaluated at read time, so revoking access takes effect immediately.

function createContactVisibilityPolicy() {
  const blockProviders = [];
  const contactAccessProviders = [];

  async function blockedFor(viewerId) {
    const blocked = new Set();
    for (const provider of blockProviders) {
      for (const id of await provider.blockedUserIdsFor(String(viewerId))) blocked.add(String(id));
    }
    return blocked;
  }

  async function canViewProfile(viewerId, targetId) {
    if (String(viewerId) === String(targetId)) return true;
    return !(await blockedFor(viewerId)).has(String(targetId));
  }

  async function canViewContact(viewerId, targetId) {
    if (String(viewerId) === String(targetId)) return true;
    if (!(await canViewProfile(viewerId, targetId))) return false;
    for (const provider of contactAccessProviders) {
      if (await provider.hasContactAccess(String(viewerId), String(targetId))) return true;
    }
    return false;
  }

  // Bulk filter for search results (NFR-02): one lookup per provider, not one per candidate.
  async function filterVisible(viewerId, targetIds) {
    const blocked = await blockedFor(viewerId);
    return targetIds.filter((id) => !blocked.has(String(id)));
  }

  // Bulk version of canViewContact for lists: which of these students' contact details may the
  // viewer see? Blocks always win over contact access.
  async function contactVisibleIds(viewerId, targetIds) {
    const blocked = await blockedFor(viewerId);
    const allowed = new Set();
    for (const provider of contactAccessProviders) {
      for (const id of await provider.contactUserIdsFor(String(viewerId))) allowed.add(String(id));
    }
    return new Set(targetIds.map(String).filter((id) => allowed.has(id) && !blocked.has(id)));
  }

  return {
    registerBlockProvider: (provider) => blockProviders.push(provider),
    registerContactAccessProvider: (provider) => contactAccessProviders.push(provider),
    canViewProfile,
    canViewContact,
    filterVisible,
    contactVisibleIds,
  };
}

module.exports = { createContactVisibilityPolicy };
