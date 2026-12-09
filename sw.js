/* TIP여행맵 지도 앱 서비스 워커: 인터넷이 불안정할 때 앱 화면을 대신 열어 줍니다.
   - 페이지는 "인터넷 먼저, 4초 안에 안 되면 저장본"이라서 항상 최신 버전이 먼저 열립니다.
   - 하노이(/)와 다낭(/danang/)은 주소별로 따로 저장해서 서로 섞이지 않습니다.
   - 구글 지도, 서버(Apps Script), 분석(GA) 등 다른 사이트 요청은 건드리지 않습니다. */
var CACHE = 'tip-map-v1:' + self.registration.scope;
function keyOf(url) { var u = new URL(url); return u.origin + u.pathname.replace(/index\.html$/, ''); }

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.add(new Request(self.registration.scope, { cache: 'reload' })).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE && /^tip-(pwa|map)/.test(k) && k.indexOf(self.registration.scope) < 0; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(new URL(self.registration.scope).pathname) !== 0) return;
  var key = keyOf(req.url);
  e.respondWith((function () {
    var net = fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(key, copy); }); }
      return res;
    });
    var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 4000); });
    return Promise.race([net.catch(function () { return null; }), timeout]).then(function (res) {
      return res || caches.match(key).then(function (hit) { return hit || net; });
    });
  })());
});
