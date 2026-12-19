'use strict';

// Classic deferred scripts also work when game.html is opened directly.
// Keep the index private and expose immutable definition objects.
function createContentCatalog(version, records) {
  if (version !== 1) throw new Error('Unsupported content schema ' + version);
  const index = new Map();
  function freeze(value) {
    if (value && typeof value === 'object') {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
  }
  freeze(records);
  for (const record of records) {
    if (!index.has(record.type)) index.set(record.type, new Map());
    const group = index.get(record.type);
    if (group.has(record.id)) throw new Error('Duplicate content ID ' + record.id);
    group.set(record.id, record);
  }
  return Object.freeze({
    schemaVersion: version,
    size: records.length,
    get(type, id) { return index.get(type)?.get(id); },
    list(type) { return Array.from(index.get(type)?.values() ?? []); },
  });
}
