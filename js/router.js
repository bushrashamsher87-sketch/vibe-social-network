// ============================================
// router.js - SPA Navigation & Routing
// ============================================

const Router = {

    routes: {
        '/': 'index.html',
        '/feed': 'index.html',
        '/discover': 'discover.html',
        '/profile': 'profile.html',
        '/login': 'login.html',
        '/register': 'register.html',
        '/messages': 'messages.html',
        '/notifications': 'notifications.html',
        '/settings': 'settings.html',
        '/post': 'post-detail.html',
        '/analytics': 'analytics.html',
        '/stories': 'stories.html'
    },

    currentPage: '',

    // ---- Initialize ----
    init() {
        this.detectCurrentPage();
        this.setupNavLinks();
        this.checkAuth();
        this.updateActiveNav();
        this.setupBackButton();
    },

    // ---- Detect Current Page ----
    detectCurrentPage() {
        const path = window.location.pathname.split('/').pop() || 'index.html';
        this.currentPage = path;
    },

    // ---- Navigate to Page ----
    navigate(page, params = {}) {
        let url = page;

        // Build query string
        if (Object.keys(params).length > 0) {
            const queryString = new URLSearchParams(params).toString();
            url += '?' + queryString;
        }

        window.location.href = url;
    },

    // ---- Setup Nav Links ----
    setupNavLinks() {
        // Auto-handle navigation links
        document.querySelectorAll('[data-route]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const route = link.dataset.route;
                const params = link.dataset.params ? JSON.parse(link.dataset.params) : {};
                this.navigate(route, params);
            });
        });

        // Logo click → home
        document.querySelectorAll('.logo, .brand').forEach(logo => {
            logo.style.cursor = 'pointer';
            logo.addEventListener('click', () => this.navigate('index.html'));
        });
    },

    // ---- Check Authentication ----
    checkAuth() {
        const publicPages = ['login.html', 'register.html'];
        const isPublic = publicPages.includes(this.currentPage);
        const isLoggedIn = !!DataStore.currentUser;

        if (!isLoggedIn && !isPublic) {
            // Redirect to login
            Utils.showToast('Please login to continue', 'warning');
            setTimeout(() => this.navigate('login.html'), 1500);
            return false;
        }

        if (isLoggedIn && isPublic) {
            // Already logged in, redirect home
            this.navigate('index.html');
            return false;
        }

        return true;
    },

    // ---- Update Active Nav Item ----
    updateActiveNav() {
        const navItems = document.querySelectorAll('.nav-item, .bottom-nav-item, .sidebar-link');

        navItems.forEach(item => {
            item.classList.remove('active');

            const href = item.getAttribute('href') || item.dataset.route || '';
            const itemPage = href.split('/').pop().split('?')[0];

            if (itemPage === this.currentPage) {
                item.classList.add('active');
            }
        });
    },

    // ---- Setup Back Button ----
    setupBackButton() {
        const backBtns = document.querySelectorAll('.back-btn, .btn-back');
        backBtns.forEach(btn => {
            btn.addEventListener('click', () => history.back());
        });
    },

    // ---- Get URL Parameters ----
    getParams() {
        const params = {};
        const urlParams = new URLSearchParams(window.location.search);
        for (const [key, value] of urlParams) {
            params[key] = value;
        }
        return params;
    },

    // ---- Get Single Parameter ----
    getParam(key) {
        return new URLSearchParams(window.location.search).get(key);
    },

    // ---- Logout ----
    logout() {
        Modals.confirm('Are you sure you want to logout?', () => {
            DataStore.currentUser = null;
            DataStore.save();
            Utils.showToast('Logged out successfully', 'success');
            setTimeout(() => this.navigate('login.html'), 1000);
        });
    },

    // ---- Login User ----
    login(email, password) {
        const user = DataStore.getUserByEmail(email);

        if (!user) {
            Utils.showToast('User not found', 'error');
            return false;
        }

        if (user.password !== password) {
            Utils.showToast('Wrong password', 'error');
            return false;
        }

        DataStore.currentUser = user;
        DataStore.save();
        Utils.showToast(`Welcome back, ${user.name}! ✨`, 'success');
        setTimeout(() => this.navigate('index.html'), 1000);
        return true;
    },

    // ---- Register User ----
    register(userData) {
        if (DataStore.getUserByEmail(userData.email)) {
            Utils.showToast('Email already registered', 'error');
            return false;
        }

        if (DataStore.getUserByUsername(userData.username)) {
            Utils.showToast('Username already taken', 'error');
            return false;
        }

        const newUser = DataStore.addUser(userData);
        DataStore.currentUser = newUser;
        DataStore.save();

        Utils.showToast('Account created! Welcome 🎉', 'success');
        setTimeout(() => this.navigate('index.html'), 1000);
        return true;
    }
};

window.Router = Router;

document.addEventListener('DOMContentLoaded', () => Router.init());