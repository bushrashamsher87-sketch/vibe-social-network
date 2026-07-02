// ============================================
// service-worker.js - PWA Service Worker
// ============================================

const CACHE_NAME = 'vibe-v1.0.0';
const RUNTIME_CACHE = 'vibe-runtime-v1';

// Files to cache on install
const PRECACHE_URLS = [
    '/',
    '/index.html',
    '/discover.html',
    '/profile.html',
    '/messages.html',
    '/notifications.html',
    '/settings.html',
    '/analytics.html',
    '/stories.html',
    '/post-detail.html',
    '/login.html',
    '/register.html',
    '/manifest.json',

    // CSS Files
    '/css/style.css',
    '/css/components.css',
    '/css/animations.css',
    '/css/responsive.css',
    '/css/dark-mode.css',
    '/css/feed.css',
    '/css/profile.css',
    '/css/discover.css',
    '/css/messages.css',
    '/css/notifications.css',
    '/css/settings.css',
    '/css/analytics.css',
    '/css/stories.css',
    '/css/auth.css',
    '/css/modal.css',

    // JavaScript Files
    '/js/utils.js',
    '/js/data.js',
    '/js/auth.js',
    '/js/theme.js',
    '/js/modals.js',
    '/js/image-handler.js',
    '/js/voice-note.js',
    '/js/mood.js',
    '/js/hashtags.js',
    '/js/likes.js',
    '/js/comments.js',
    '/js/follow.js',
    '/js/posts.js',
    '/js/stories.js',
    '/js/notifications.js',
    '/js/messages.js',
    '/js/chat.js',
    '/js/search.js',
    '/js/profile.js',
    '/js/achievements.js',
    '/js/analytics.js',
    '/js/feed.js',
    '/js/infinite-scroll.js',
    '/js/router.js',
    '/js/app.js',

    // Fonts
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap'
];

// ===== INSTALL EVENT =====
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Installing...');

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[Service Worker] Caching app shell');
                return cache.addAll(PRECACHE_URLS);
            })
            .then(() => self.skipWaiting())
            .catch((err) => console.error('[Service Worker] Cache failed:', err))
    );
});

// ===== ACTIVATE EVENT =====
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Activating...');

    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames
                        .filter(name => name !== CACHE_NAME && name !== RUNTIME_CACHE)
                        .map(name => {
                            console.log('[Service Worker] Deleting old cache:', name);
                            return caches.delete(name);
                        })
                );
            })
            .then(() => self.clients.claim())
    );
});

// ===== FETCH EVENT =====
self.addEventListener('fetch', (event) => {
    // Skip non-GET requests
    if (event.request.method !== 'GET') return;

    // Skip cross-origin requests
    if (!event.request.url.startsWith(self.location.origin) && 
        !event.request.url.includes('fonts.googleapis.com') &&
        !event.request.url.includes('fonts.gstatic.com')) {
        return;
    }

    // Cache-first strategy for assets
    event.respondWith(
        caches.match(event.request)
            .then((cachedResponse) => {
                if (cachedResponse) {
                    return cachedResponse;
                }

                // Not in cache, fetch from network
                return fetch(event.request)
                    .then((response) => {
                        // Cache the new response
                        if (response && response.status === 200 && response.type === 'basic') {
                            const responseToCache = response.clone();
                            caches.open(RUNTIME_CACHE)
                                .then(cache => cache.put(event.request, responseToCache));
                        }
                        return response;
                    })
                    .catch(() => {
                        // Offline fallback
                        if (event.request.headers.get('accept').includes('text/html')) {
                            return caches.match('/index.html');
                        }
                    });
            })
    );
});

// ===== BACKGROUND SYNC =====
self.addEventListener('sync', (event) => {
    console.log('[Service Worker] Sync event:', event.tag);

    if (event.tag === 'sync-posts') {
        event.waitUntil(syncPosts());
    }
});

async function syncPosts() {
    // Implement post sync when back online
    console.log('[Service Worker] Syncing posts...');
}

// ===== PUSH NOTIFICATIONS =====
self.addEventListener('push', (event) => {
    console.log('[Service Worker] Push received');

    let data = {
        title: 'Vibe Notification',
        body: 'You have a new notification!',
        icon: '/assets/icons/icon-192x192.png',
        badge: '/assets/icons/icon-72x72.png'
    };

    if (event.data) {
        try {
            data = event.data.json();
        } catch (e) {
            data.body = event.data.text();
        }
    }

    const options = {
        body: data.body,
        icon: data.icon,
        badge: data.badge,
        vibrate: [200, 100, 200],
        data: data.data || {},
        actions: [
            { action: 'view', title: '👁️ View' },
            { action: 'close', title: '✕ Close' }
        ]
    };

    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

// ===== NOTIFICATION CLICK =====
self.addEventListener('notificationclick', (event) => {
    console.log('[Service Worker] Notification clicked');

    event.notification.close();

    if (event.action === 'close') return;

    const urlToOpen = event.notification.data.url || '/index.html';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                // Focus existing window if available
                for (const client of clientList) {
                    if (client.url === urlToOpen && 'focus' in client) {
                        return client.focus();
                    }
                }
                // Open new window
                if (clients.openWindow) {
                    return clients.openWindow(urlToOpen);
                }
            })
    );
});

// ===== MESSAGE FROM CLIENT =====
self.addEventListener('message', (event) => {
    if (event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }

    if (event.data.type === 'CLEAR_CACHE') {
        caches.keys().then(names => {
            names.forEach(name => caches.delete(name));
        });
    }
});

console.log('[Service Worker] Loaded successfully ✨');