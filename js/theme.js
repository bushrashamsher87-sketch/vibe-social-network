// ============================================
// theme.js - Dark Mode Toggle
// ============================================

const Theme = {

    currentTheme: 'light',

    // ---- Initialize ----
    init() {
        this.currentTheme = Utils.storage.get('vibe_theme', this.getSystemPreference());
        this.apply(this.currentTheme);
        this.setupToggle();
        this.watchSystemPreference();
    },

    // ---- Get System Preference ----
    getSystemPreference() {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }
        return 'light';
    },

    // ---- Apply Theme ----
    apply(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        document.body.setAttribute('data-theme', theme);
        this.currentTheme = theme;
        Utils.storage.set('vibe_theme', theme);

        // Update toggle button icons
        const toggles = document.querySelectorAll('.theme-toggle, #theme-toggle');
        toggles.forEach(toggle => {
            toggle.textContent = theme === 'dark' ? '☀️' : '🌙';
            toggle.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
        });

        Utils.events.emit('themeChanged', theme);
    },

    // ---- Toggle Theme ----
    toggle() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.apply(newTheme);
        Utils.showToast(
            newTheme === 'dark' ? '🌙 Dark mode enabled' : '☀️ Light mode enabled',
            'info',
            2000
        );
    },

    // ---- Setup Toggle Buttons ----
    setupToggle() {
        const toggles = document.querySelectorAll('.theme-toggle, #theme-toggle');
        toggles.forEach(toggle => {
            toggle.addEventListener('click', () => this.toggle());
        });

        // Keyboard shortcut: Ctrl+Shift+D
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key === 'D') {
                e.preventDefault();
                this.toggle();
            }
        });
    },

    // ---- Watch System Preference Changes ----
    watchSystemPreference() {
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            mediaQuery.addEventListener('change', (e) => {
                // Only auto-switch if user hasn't manually set a preference recently
                const userSet = Utils.storage.get('vibe_theme_user_set', false);
                if (!userSet) {
                    this.apply(e.matches ? 'dark' : 'light');
                }
            });
        }
    },

    // ---- Set Specific Theme ----
    set(theme) {
        if (theme === 'dark' || theme === 'light') {
            Utils.storage.set('vibe_theme_user_set', true);
            this.apply(theme);
        }
    },

    // ---- Get Current Theme ----
    get() {
        return this.currentTheme;
    },

    // ---- Reset to System ----
    reset() {
        Utils.storage.remove('vibe_theme_user_set');
        const system = this.getSystemPreference();
        this.apply(system);
        Utils.showToast('Theme reset to system preference', 'info');
    }
};

window.Theme = Theme;

// ---- Initialize ASAP (before DOMContentLoaded to prevent flash) ----
Theme.init();

// ---- Re-setup on DOM ready (for toggles that load later) ----
document.addEventListener('DOMContentLoaded', () => {
    Theme.setupToggle();
});