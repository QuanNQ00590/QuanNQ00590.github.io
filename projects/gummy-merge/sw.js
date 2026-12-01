const CACHE_NAME = 'v1'

const urlsToCache = []

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(urlsToCache)
        })
    )
})

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => Promise.all(
            cacheNames.map(cacheName => {
                if (cacheName !== CACHE_NAME) {
                    return caches.delete(cacheName)
                }
            })
        ))
    )
})

self.addEventListener('fetch', event => {
    const requestUrl = new URL(event.request.url)

    if (requestUrl.pathname.includes('assets/')) {
        event.respondWith(
            caches.match(event.request).then(response => {
                if (response) return response;

                return fetch(event.request).then(networkResponse => {
                    return caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, networkResponse.clone())
                        return networkResponse
                    })
                }).catch(() => { })
            })
        )
        return
    }
})