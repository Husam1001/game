// يحفظ اللعبة للعمل بدون إنترنت. الشبكة أولًا حتى تصل التعديلات فورًا، والنسخة المحفوظة عند الانقطاع أو البطء.
const CACHE = "drift-open-v1";
const FILES = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
const WAIT = 4000;

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())
));

self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("drift-open-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener("fetch", e => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === "navigate" ? "./" : request;
  const saved = caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true }));
  const fresh = fetch(request, { cache: "no-cache" }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const slow = new Promise(done => setTimeout(done, WAIT));
    const first = await Promise.race([fresh.catch(() => null), slow]);
    return first || (await saved) || fresh;
  })());
});
