// ============================================
// utils.js - Utility Functions
// ============================================

const Utils = {

    // ---- Time Formatting ----
    timeAgo(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diff = Math.floor((now - date) / 1000);

        if (diff < 60) return `${diff}s ago`;
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
    },

    // ---- Format Numbers ----
    formatCount(num) {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    },

    // ---- Generate Unique ID ----
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // ---- Debounce ----
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // ---- Throttle ----
    throttle(func, limit) {
        let inThrottle;
        return function (...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => (inThrottle = false), limit);
            }
        };
    },

    // ---- Sanitize HTML ----
    sanitizeHTML(str) {
        const div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    },

    // ---- Extract Hashtags ----
    extractHashtags(text) {
        const regex = /#(\w+)/g;
        const matches = text.match(regex);
        return matches ? matches.map(tag => tag.slice(1).toLowerCase()) : [];
    },

    // ---- Extract Mentions ----
    extractMentions(text) {
        const regex = /@(\w+)/g;
        const matches = text.match(regex);
        return matches ? matches.map(mention => mention.slice(1).toLowerCase()) : [];
    },

    // ---- Highlight Hashtags & Mentions ----
    highlightText(text) {
        let result = this.sanitizeHTML(text);
        result = result.replace(
            /#(\w+)/g,
            '<span class="hashtag" onclick="Search.searchHashtag(\'$1\')">#$1</span>'
        );
        result = result.replace(
            /@(\w+)/g,
            '<span class="mention" onclick="Profile.viewProfile(\'$1\')">@$1</span>'
        );
        return result;
    },

    // ---- Local Storage Helpers ----
    storage: {
        set(key, value) {
            try {
                localStorage.setItem(key, JSON.stringify(value));
            } catch (e) {
                console.error('Storage error:', e);
            }
        },
        get(key, defaultValue = null) {
            try {
                const item = localStorage.getItem(key);
                return item ? JSON.parse(item) : defaultValue;
            } catch (e) {
                return defaultValue;
            }
        },
        remove(key) {
            localStorage.removeItem(key);
        },
        clear() {
            localStorage.clear();
        }
    },

    // ---- Show Toast Notification ----
    showToast(message, type = 'success', duration = 3000) {
        const existing = document.querySelector('.toast-notification');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = `toast-notification toast-${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${this.getToastIcon(type)}</span>
            <span class="toast-message">${message}</span>
        `;

        document.body.appendChild(toast);

        setTimeout(() => toast.classList.add('toast-show'), 10);
        setTimeout(() => {
            toast.classList.remove('toast-show');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    getToastIcon(type) {
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        return icons[type] || '✅';
    },

    // ---- Copy to Clipboard ----
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Copied to clipboard!', 'success');
        } catch (e) {
            this.showToast('Failed to copy', 'error');
        }
    },

    // ---- Format File Size ----
    formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    },

    // ---- Validate Image File ----
    validateImage(file) {
        const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        const maxSize = 5 * 1024 * 1024; // 5MB

        if (!validTypes.includes(file.type)) {
            this.showToast('Invalid file type. Use JPG, PNG, GIF, or WebP', 'error');
            return false;
        }
        if (file.size > maxSize) {
            this.showToast('File too large. Max size is 5MB', 'error');
            return false;
        }
        return true;
    },

    // ---- Scroll to Top ----
    scrollToTop(smooth = true) {
        window.scrollTo({
            top: 0,
            behavior: smooth ? 'smooth' : 'auto'
        });
    },

    // ---- Is Element in Viewport ----
    isInViewport(element) {
        const rect = element.getBoundingClientRect();
        return (
            rect.top >= 0 &&
            rect.left >= 0 &&
            rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
            rect.right <= (window.innerWidth || document.documentElement.clientWidth)
        );
    },

    // ---- Get Avatar HTML ----
    getAvatarHTML(user, size = 'md') {
        const sizes = { sm: 32, md: 44, lg: 60, xl: 100 };
        const px = sizes[size] || 44;

        if (user.avatar) {
            return `<img src="${user.avatar}" 
                        alt="${user.name}" 
                        class="avatar avatar-${size}"
                        style="width:${px}px;height:${px}px;">`;
        }

        const colors = [
            '#e74c3c', '#3498db', '#2ecc71',
            '#9b59b6', '#f39c12', '#1abc9c', '#e67e22'
        ];
        const colorIndex = user.name.charCodeAt(0) % colors.length;
        const bg = colors[colorIndex];
        const initial = user.name.charAt(0).toUpperCase();

        return `<div class="avatar avatar-${size} avatar-placeholder" 
                     style="width:${px}px;height:${px}px;background:${bg};
                            display:flex;align-items:center;justify-content:center;
                            border-radius:50%;color:white;font-weight:700;
                            font-size:${px * 0.4}px;">
                    ${initial}
                </div>`;
    },

    // ---- Random Between ----
    randomBetween(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    // ---- Deep Clone ----
    deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    },

    // ---- Event Emitter ----
    events: {
        listeners: {},
        on(event, callback) {
            if (!this.listeners[event]) this.listeners[event] = [];
            this.listeners[event].push(callback);
        },
        off(event, callback) {
            if (!this.listeners[event]) return;
            this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
        },
        emit(event, data) {
            if (!this.listeners[event]) return;
            this.listeners[event].forEach(cb => cb(data));
        }
    }
};

// ---- Export ----
window.Utils = Utils;