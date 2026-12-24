const CACHE = "mrl-equipe-ia-v13";
const ARQUIVOS = [
  "./",
  "./index.html",
  "./css/estilo.css?v=11",
  "./js/config.js?v=2",
  "./js/app.js?v=11",
  "./manifest.json",
  "./icon.svg"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Dados do Apps Script: sempre rede (status ao vivo), nunca cache.
  if (url.hostname === "script.google.com" || url.hostname.endsWith(".googleusercontent.com")) return;
  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        const copia = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return resp;
      })
      .catch(() => caches.match(e.request))
  );
});
