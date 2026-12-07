/* 漢字スイーツ 서비스 워커 — 한 번 열면 오프라인에서도 플레이 (tools/release.py가 VERSION을 자동으로 올림) */
const VERSION = 'v6-20261204-2fc345f2';
const CACHE = 'kanjisweets-' + VERSION, FONT_CACHE = 'kanjisweets-fonts';
const FILES = ["./", "index.html", "manifest.webmanifest", "logo.png", "audio/N5.mp3", "audio/N4.mp3", "audio/N3.mp3", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png"];
self.addEventListener('install', e => {
  // 파일 하나가 없어도 나머지는 저장되게 하나씩 저장
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => c.add(f)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 예전 버전 캐시(예전 이름 kanji-sweets-… 포함) 모두 지우기
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FONT_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') {   // 게임 화면: 새 버전 우선, 오프라인이면 저장본
      e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put('index.html', c)); } return r; })
        .catch(() => caches.match('index.html')));
      return;
    }
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {   // 글꼴: 저장본 먼저, 뒤에서 갱신
    e.respondWith(caches.open(FONT_CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net; })));
  }
});
