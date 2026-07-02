// ============================================
// app.js - Main Application Logic
// ============================================

const App = {

    version: '1.0.0',
    name: 'Vibe Social Network',

    // ---- Initialize App ----
    init() {
        console.log(`✨ ${this.name} v${this.version} initialized`);

        this.checkBrowserSupport();
        this.setupGlobalListeners();
        this.setupHeader();
        this.setupSidebar();
        this.setupBottomNav();
        this.setupKeyboardShortcuts();
        this.loadPageSpecific();
        this.startBackgroundTasks();

        // Welcome toast on first visit
        const isFirstVisit = !Utils.storage.get('vibe_visited');
        if (isFirstVisit && DataStore.currentUser) {
            setTimeout(() => {
                Utils.showToast(`Welcome to Vibe, ${DataStore.currentUser.name}! ✨`, 'success', 4000);
                Utils.storage.set('vibe_visited', true);
            }, 1000);
        }
    },

    // ---- Check Browser Support ----
    checkBrowserSupport() {
        const features = {
            localStorage: typeof Storage !== 'undefined',
            promises: typeof Promise !== 'undefined',
            fetch: typeof fetch !== 'undefined'
        };

        const unsupported = Object.entries(features)
            .filter(([, supported]) => !supported)
            .map(([name]) => name);

        if (unsupported.length > 0) {
            alert(`Your browser is missing: ${unsupported.join(', ')}. Please update!`);
        }
    },

    // ---- Setup Global Event Listeners ----
    setupGlobalListeners() {
        // Update timestamps every minute
        setInterval(() => {
            document.querySelectorAll('[data-time]').forEach(el => {
                el.textContent = Utils.timeAgo(el.dataset.time);
            });
        }, 60000);

        // Detect online/offline
        window.addEventListener('online', () => {
            Utils.showToast('Back online! 🌐', 'success');
        });
        window.addEventListener('offline', () => {
            Utils.showToast('You are offline ⚠️', 'warning');
        });

        // Handle visibility change
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                Notifications.updateBadge();
            }
        });
    },

    // ---- Setup Header ----
    setupHeader() {
        // Profile button in header
        const profileBtn = document.querySelector('.header-profile, .header-user');
        if (profileBtn) {
            profileBtn.addEventListener('click', () => {
                if (DataStore.currentUser) {
                    Router.navigate('profile.html');
                } else {
                    Router.navigate('login.html');
                }
            });
        }

        // Update header with current user
        this.updateHeaderUser();

        // Notification bell
        const bellBtn = document.querySelector('.notification-bell, .header-notification');
        if (bellBtn) {
            bellBtn.addEventListener('click', () => Router.navigate('notifications.html'));
        }

        // Message icon
        const msgBtn = document.querySelector('.header-message, .message-icon');
        if (msgBtn) {
            msgBtn.addEventListener('click', () => Router.navigate('messages.html'));
        }

        // Menu (hamburger)
        const menuBtn = document.querySelector('.menu-btn, .hamburger');
        if (menuBtn) {
            menuBtn.addEventListener('click', () => this.toggleMobileMenu());
        }

        // Search bar
        const searchInput = document.querySelector('.search-input, #global-search');
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    Router.navigate('discover.html', { q: e.target.value });
                }
            });
        }
    },

    // ---- Update Header User Info ----
    updateHeaderUser() {
        const user = DataStore.currentUser;
        if (!user) return;

        // Update avatar
        const avatarSpots = document.querySelectorAll('.header-avatar, .user-avatar-header');
        avatarSpots.forEach(spot => {
            spot.innerHTML = Utils.getAvatarHTML(user, 'sm');
        });

        // Update name
        const nameSpots = document.querySelectorAll('.header-user-name, .current-user-name');
        nameSpots.forEach(spot => {
            spot.textContent = user.name;
        });
    },

    // ---- Setup Sidebar ----
    setupSidebar() {
        // Toggle sidebar on mobile
        const toggleBtns = document.querySelectorAll('.sidebar-toggle');
        toggleBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const sidebar = document.querySelector('.sidebar');
                if (sidebar) sidebar.classList.toggle('open');
            });
        });

        // Logout button
        const logoutBtns = document.querySelectorAll('.btn-logout, [data-action="logout"]');
        logoutBtns.forEach(btn => {
            btn.addEventListener('click', () => Router.logout());
        });

        // Render suggestions in sidebar
        if (typeof Follow !== 'undefined') {
            Follow.renderSuggestions('suggestions-widget');
        }

        // Render trending in sidebar
        if (typeof Hashtags !== 'undefined') {
            Hashtags.renderTrendingWidget('trending-widget');
        }
    },

    // ---- Setup Bottom Nav (Mobile) ----
    setupBottomNav() {
        const bottomNav = document.querySelector('.bottom-nav, .mobile-nav');
        if (!bottomNav) return;

        bottomNav.querySelectorAll('.bottom-nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const route = item.dataset.route;
                if (route) {
                    e.preventDefault();
                    Router.navigate(route);
                }
            });
        });
    },

    // ---- Toggle Mobile Menu ----
    toggleMobileMenu() {
        const menu = document.querySelector('.mobile-menu, .sidebar');
        if (menu) menu.classList.toggle('open');
    },

    // ---- Setup Keyboard Shortcuts ----
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Don't trigger when typing in inputs
            if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

            // N → New Post
            if (e.key === 'n' && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                Modals.openCreatePost();
            }

            // / → Focus search
            if (e.key === '/') {
                e.preventDefault();
                const search = document.querySelector('.search-input, #global-search');
                if (search) search.focus();
            }

            // G + H → Go Home
            if (e.key === 'h' && this.lastKey === 'g') {
                Router.navigate('index.html');
            }
            // G + P → Go Profile
            if (e.key === 'p' && this.lastKey === 'g') {
                Router.navigate('profile.html');
            }
            // G + M → Go Messages
            if (e.key === 'm' && this.lastKey === 'g') {
                Router.navigate('messages.html');
            }
            // G + N → Go Notifications
            if (e.key === 'n' && this.lastKey === 'g') {
                Router.navigate('notifications.html');
            }

            this.lastKey = e.key;
            setTimeout(() => (this.lastKey = ''), 1000);
        });
    },

    // ---- Load Page-Specific Logic ----
    loadPageSpecific() {
        const page = Router.currentPage;

        switch (page) {
            case 'index.html':
            case '':
                if (typeof Feed !== 'undefined') Feed.init();
                break;

            case 'profile.html':
                if (typeof Profile !== 'undefined') Profile.init();
                break;

            case 'messages.html':
                if (typeof Messages !== 'undefined') Messages.init();
                break;

            case 'notifications.html':
                if (typeof Notifications !== 'undefined') Notifications.renderAll();
                break;

            case 'discover.html':
                if (typeof Search !== 'undefined') Search.renderDiscoverPage();
                break;

            case 'analytics.html':
                if (typeof Analytics !== 'undefined') Analytics.renderDashboard();
                break;

            case 'login.html':
                this.setupLoginPage();
                break;

            case 'register.html':
                this.setupRegisterPage();
                break;

            case 'settings.html':
                this.setupSettingsPage();
                break;
        }
    },

    // ---- Setup Login Page ----
    setupLoginPage() {
        const form = document.querySelector('.login-form, #login-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = form.querySelector('[type="email"], [name="email"]').value;
            const password = form.querySelector('[type="password"], [name="password"]').value;

            if (!email || !password) {
                Utils.showToast('Fill in all fields', 'warning');
                return;
            }

            Router.login(email, password);
        });

        // Demo login button
        const demoBtn = document.querySelector('.btn-demo-login');
        if (demoBtn) {
            demoBtn.addEventListener('click', () => {
                Router.login('alexa@vibe.com', '123456');
            });
        }
    },

    // ---- Setup Register Page ----
    setupRegisterPage() {
        const form = document.querySelector('.register-form, #register-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const userData = {
                name: form.querySelector('[name="name"]').value.trim(),
                username: form.querySelector('[name="username"]').value.trim().toLowerCase(),
                email: form.querySelector('[name="email"]').value.trim().toLowerCase(),
                password: form.querySelector('[name="password"]').value
            };

            // Validation
            if (!userData.name || !userData.username || !userData.email || !userData.password) {
                Utils.showToast('Fill in all fields', 'warning');
                return;
            }
            if (userData.password.length < 6) {
                Utils.showToast('Password must be 6+ characters', 'error');
                return;
            }
            if (!/^[a-zA-Z0-9_]+$/.test(userData.username)) {
                Utils.showToast('Username can only contain letters, numbers, and _', 'error');
                return;
            }

            Router.register(userData);
        });
    },

    // ---- Setup Settings Page ----
    setupSettingsPage() {
        const container = document.querySelector('.settings-container, #settings-container');
        if (!container) return;

        const user = DataStore.currentUser;

        container.innerHTML = `
            <div class="settings-page">
                <h1>⚙️ Settings</h1>

                <section class="settings-section">
                    <h2>🎨 Appearance</h2>
                    <div class="setting-item">
                        <span>Dark Mode</span>
                        <label class="toggle-switch">
                            <input type="checkbox" id="dark-mode-toggle" ${Theme.get() === 'dark' ? 'checked' : ''}>
                            <span class="toggle-slider"></span>
                        </label>
                    </div>
                </section>

                <section class="settings-section">
                    <h2>👤 Account</h2>
                    <div class="setting-item" onclick="Profile.editProfile()">
                        <span>Edit Profile</span>
                        <span>→</span>
                    </div>
                    <div class="setting-item">
                        <span>Email</span>
                        <span>${user.email}</span>
                    </div>
                    <div class="setting-item" onclick="App.changePassword()">
                        <span>Change Password</span>
                        <span>→</span>
                    </div>
                </section>

                <section class="settings-section">
                    <h2>🔔 Notifications</h2>
                    <div class="setting-item">
                        <span>Push Notifications</span>
                        <label class="toggle-switch">
                            <input type="checkbox" checked>
                            <span class="toggle-slider"></span>
                        </label>
                    </div>
                    <div class="setting-item">
                        <span>Sound Effects</span>
                        <label class="toggle-switch">
                            <input type="checkbox" checked>
                            <span class="toggle-slider"></span>
                        </label>
                    </div>
                </section>

                <section class="settings-section">
                    <h2>🔒 Privacy</h2>
                    <div class="setting-item">
                        <span>Private Account</span>
                        <label class="toggle-switch">
                            <input type="checkbox">
                            <span class="toggle-slider"></span>
                        </label>
                    </div>
                </section>

                <section class="settings-section">
                    <h2>⚠️ Danger Zone</h2>
                    <button class="btn-danger" onclick="App.clearData()">Clear All Data</button>
                    <button class="btn-danger" onclick="Router.logout()">Logout</button>
                </section>

                <section class="settings-section">
                    <h2>ℹ️ About</h2>
                    <p>Vibe Social Network v${this.version}</p>
                    <p>Built with ❤️ using HTML, CSS, JS</p>
                </section>
            </div>
        `;

        // Dark mode toggle
        const darkToggle = document.getElementById('dark-mode-toggle');
        if (darkToggle) {
            darkToggle.addEventListener('change', (e) => {
                Theme.set(e.target.checked ? 'dark' : 'light');
            });
        }
    },

    // ---- Change Password ----
    changePassword() {
        Modals.prompt('Enter current password:', '', (currentPwd) => {
            if (currentPwd !== DataStore.currentUser.password) {
                Utils.showToast('Wrong password', 'error');
                return;
            }
            Modals.prompt('Enter new password (6+ chars):', '', (newPwd) => {
                if (newPwd.length < 6) {
                    Utils.showToast('Password too short', 'error');
                    return;
                }
                DataStore.updateUser(DataStore.currentUser.id, { password: newPwd });
                DataStore.currentUser.password = newPwd;
                DataStore.save();
                Utils.showToast('Password changed! 🔐', 'success');
            });
        });
    },

    // ---- Clear All Data ----
    clearData() {
        Modals.confirm(
            'This will DELETE ALL your data. Are you sure?',
            () => {
                Utils.storage.clear();
                Utils.showToast('All data cleared', 'success');
                setTimeout(() => location.reload(), 1500);
            }
        );
    },

    // ---- Start Background Tasks ----
    startBackgroundTasks() {
        // Remove expired stories every minute
        setInterval(() => {
            const now = new Date();
            const before = DataStore.stories.length;
            DataStore.stories = DataStore.stories.filter(s => new Date(s.expiresAt) > now);
            if (DataStore.stories.length !== before) {
                DataStore.save();
                if (typeof Feed !== 'undefined') Feed.setupStoriesBar();
            }
        }, 60000);

        // Check achievements every 30 seconds
        setInterval(() => {
            if (DataStore.currentUser) {
                Achievements.checkAllAchievements(DataStore.currentUser.id);
            }
        }, 30000);
    }
};

window.App = App;

// ---- BOOT THE APP ----
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});