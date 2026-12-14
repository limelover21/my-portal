/* 나의 포털 서비스 워커: 앱 설치 + 밴드에서 '공유'로 받기 */
const DB = 'myportal-inbox';
function idb() {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('inbox', { keyPath: 'id' }); r.result.createObjectStore('files', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
async function putItem(store, v) { const d = await idb(); await new Promise((ok, no) => { const t = d.transaction(store, 'readwrite'); t.objectStore(store).put(v); t.oncomplete = ok; t.onerror = () => no(t.error); }); }
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      const fd = await e.request.formData(), at = Date.now();
      const text = [fd.get('title'), fd.get('text'), fd.get('url')].filter(Boolean).join('\n').trim();
      const files = fd.getAll('file').filter(f => f && f.size);
      for (const f of files) await putItem('files', { id: at + '-' + f.name, name: f.name, type: f.type, size: f.size, at, data: await f.arrayBuffer() });
      if (text || files.length) await putItem('inbox', { id: String(at), at, text, files: files.map(f => f.name) });
      return Response.redirect(new URL('./index.html?shared=' + at + '#faith', self.registration.scope).href, 303);
    })());
  }
});
