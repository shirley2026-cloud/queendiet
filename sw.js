self.addEventListener('install', event => {
    event.waitUntil(
        caches.open('queen-v2').then(cache => cache.addAll([
            '/',
            '/index.html',
            '/style.css',
            '/state.js',
            '/ui.js',
            '/battle.js',
            '/events.js',
            '/systems.js',
            '/main.js',
            '/manifest.json',
            '/icon-192.png',
            '/icon-512.png'
        ]))
    );
});
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request).then(response => response || fetch(event.request))
    );
});