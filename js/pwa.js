// ============================================
// pwa.js - PWA Setup & Service Worker
// ============================================

const PWA = {

    deferredPrompt: null,

    // ---- Initialize PWA ----
    init() {
        this.registerServiceWorker();
        this.setupInstallPrompt();
        this.setupAppInstalled();
        this.checkStandaloneMode();
        this.setupOnlineDetection();
    },

    // ---- Register Service Worker ----
    registerServiceWorker() {
        if (!('serviceWorker' in navigator)) {
            console.warn('⚠️ Service Workers not supported');
            return;
        }

        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/service-worker.js')
                .then((registration) => {
                    console.log('✅ PWA Service Worker registered:', registration.scope);

                    // Check for updates
                    registration.addEventListener('updatefound', () => {
                        const newWorker = registration.installing;
                        newWorker.addEventListener('statechange', () => {
                            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                this.showUpdatePrompt(newWorker);
                            }
                        });
                    });
                })
                .catch((err) => {
                    console.error('❌ Service Worker registration failed:', err);
                });
        });
    },

    // ---- Show Update Prompt ----
    showUpdatePrompt(newWorker) {
        if (confirm('🎉 New version available! Reload to update?')) {
            newWorker.postMessage({ type: 'SKIP_WAITING' });
            window.location.reload();
        }
    },

    // ---- Setup Install Prompt ----
    setupInstallPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallButton();
        });
    },

    // ---- Show Install Button ----
    showInstallButton() {
        // Check if button already exists
        if (document.getElementById('pwa-install-btn')) return;

        // Inject bounce animation
        this.injectBounceAnimation();

        // Create install button
        const installBtn = document.createElement('button');
        installBtn.id = 'pwa-install-btn';
        installBtn.innerHTML = '📲 Install Vibe App';
        installBtn.style.cssText = `
            position: fixed;
            bottom: 80px;
            right: 20px;
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            border: none;
            padding: 12px 20px;
            border-radius: 25px;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 8px 20px rgba(102,126,234,0.4);
            z-index: 9999;
            animation: pwa-bounce 2s infinite;
            font-family: 'Inter', sans-serif;
            font-size: 14px;
        `;

        installBtn.onclick = () => this.promptInstall(installBtn);

        document.body.appendChild(installBtn);

        // Auto-hide after 10 seconds
        setTimeout(() => {
            if (installBtn.parentElement) {
                installBtn.style.transition = 'opacity 0.5s';
                installBtn.style.opacity = '0';
                setTimeout(() => installBtn.remove(), 500);
            }
        }, 10000);
    },

    // ---- Prompt Install ----
    async promptInstall(btn) {
        if (!this.deferredPrompt) return;

        this.deferredPrompt.prompt();
        const { outcome } = await this.deferredPrompt.userChoice;

        if (outcome === 'accepted') {
            console.log('✅ User accepted install');
            if (typeof Utils !== 'undefined') {
                Utils.showToast('Installing Vibe... 🚀', 'success');
            }
            if (btn) btn.remove();
        } else {
            console.log('❌ User dismissed install');
        }

        this.deferredPrompt = null;
    },

    // ---- App Installed Listener ----
    setupAppInstalled() {
        window.addEventListener('appinstalled', () => {
            console.log('✅ PWA installed successfully');
            this.deferredPrompt = null;

            if (typeof Utils !== 'undefined') {
                Utils.showToast('Thanks for installing Vibe! ✨', 'success', 5000);
            }
        });
    },

    // ---- Check Standalone Mode ----
    checkStandaloneMode() {
        if (window.matchMedia('(display-mode: standalone)').matches) {
            console.log('📱 Running as installed PWA');
            document.body.classList.add('pwa-mode');
        }
    },

    // ---- Online/Offline Detection ----
    setupOnlineDetection() {
        window.addEventListener('online', () => {
            console.log('✅ Back online');
            if (typeof Utils !== 'undefined') {
                Utils.showToast('✅ Back online!', 'success');
            }
            this.showOnlineIndicator(true);
        });

        window.addEventListener('offline', () => {
            console.log('⚠️ Gone offline');
            if (typeof Utils !== 'undefined') {
                Utils.showToast('⚠️ You are offline', 'warning');
            }
            this.showOnlineIndicator(false);
        });
    },

    // ---- Show Online/Offline Indicator ----
    showOnlineIndicator(isOnline) {
        const existing = document.getElementById('online-indicator');
        if (existing) existing.remove();

        if (!isOnline) {
            const indicator = document.createElement('div');
            indicator.id = 'online-indicator';
            indicator.textContent = '⚠️ Offline Mode';
            indicator.style.cssText = `
                position: fixed;
                top: 70px;
                left: 50%;
                transform: translateX(-50%);
                background: #f39c12;
                color: white;
                padding: 8px 20px;
                border-radius: 20px;
                font-size: 13px;
                font-weight: 600;
                z-index: 9999;
                box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            `;
            document.body.appendChild(indicator);
        }
    },

    // ---- Inject Bounce Animation ----
    injectBounceAnimation() {
        if (document.getElementById('pwa-bounce-style')) return;

        const style = document.createElement('style');
        style.id = 'pwa-bounce-style';
        style.textContent = `
            @keyframes pwa-bounce {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-10px); }
            }
            
            .pwa-mode .header-right .header-btn:first-of-type {
                display: none; /* Hide install button in standalone mode */
            }
        `;
        document.head.appendChild(style);
    },

    // ---- Manually Trigger Install (Optional) ----
    triggerInstall() {
        if (this.deferredPrompt) {
            this.promptInstall();
        } else {
            if (typeof Utils !== 'undefined') {
                Utils.showToast('App is already installed or not installable', 'info');
            }
        }
    },

    // ---- Clear Cache ----
    clearCache() {
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHE' });
            if (typeof Utils !== 'undefined') {
                Utils.showToast('Cache cleared! 🗑️', 'success');
            }
        }
    },

    // ---- Unregister Service Worker ----
    unregister() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations().then((registrations) => {
                registrations.forEach((registration) => registration.unregister());
                if (typeof Utils !== 'undefined') {
                    Utils.showToast('Service Worker unregistered', 'info');
                }
            });
        }
    }
};

// ---- Initialize on Load ----
window.PWA = PWA;
document.addEventListener('DOMContentLoaded', () => PWA.init());