import Dexie from 'dexie';

export const offlineDb = new Dexie('SahaSanchayDB');

offlineDb.version(1).stores({
  queue:         '++id, type, payload, createdAt, synced',
  cachedNudges:  '++id, date',
  settings:      'key',
});

export async function queueReport(payload: object) {
  return (offlineDb as any).queue.add({ type: 'report', payload, createdAt: new Date().toISOString(), synced: false });
}

export async function getPendingCount(): Promise<number> {
  return (offlineDb as any).queue.where('synced').equals(0).count();
}

export async function syncPending(): Promise<number> {
  const pending = await (offlineDb as any).queue.where('synced').equals(0).toArray();
  let synced = 0;
  for (const item of pending) {
    try {
      const r = await fetch('/api/report', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      });
      if (r.ok) { await (offlineDb as any).queue.update(item.id, { synced: 1 }); synced++; }
    } catch (_) { /* still offline */ }
  }
  return synced;
}
