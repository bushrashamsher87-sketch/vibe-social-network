// ============================================
// notifications.js - Notifications System
// ============================================

const Notifications = {

    pollInterval: null,

    // ---- Initialize ----
    init() {
        this.updateBadge();
        this.startPolling();

        // Render on notifications page
        if (window.location.pathname.includes('notifications.html')) {
            this.renderAll();
        }
    },

    // ---- Start Polling for New Notifications ----
    startPolling() {
        this.pollInterval = setInterval(() => {
            this.updateBadge();
        }, 5000); // Every 5 seconds
    },

    // ---- Stop Polling ----
    stopPolling() {
        if (this.pollInterval) clearInterval(this.pollInterval);
    },

    // ---- Update Notification Badge ----
    updateBadge() {
        const currentUser = DataStore.currentUser;
        if (!currentUser) return;

        const count = DataStore.getUnreadCount(currentUser.id);
        const badges = document.querySelectorAll('.notification-badge, #notification-count');

        badges.forEach(badge => {
            if (count > 0) {
                badge.textContent = count > 99 ? '99+' : count;
                badge.style.display = 'flex';
                badge.classList.add('has-notifications');
            } else {
                badge.style.display = 'none';
                badge.classList.remove('has-notifications');
            }
        });
    },

    // ---- Render All Notifications ----
    renderAll() {
        const container = document.getElementById('notifications-list') 
                       || document.querySelector('.notifications-container');
        if (!container) return;

        const currentUser = DataStore.currentUser;
        const notifications = DataStore.getNotificationsByUserId(currentUser.id);

        if (notifications.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🔔</div>
                    <h3>No notifications yet</h3>
                    <p>When you get notifications, they'll show up here</p>
                </div>
            `;
            return;
        }

        // Group by today, this week, earlier
        const grouped = this.groupByTime(notifications);

        let html = '';
        Object.keys(grouped).forEach(group => {
            if (grouped[group].length === 0) return;
            html += `
                <div class="notification-group">
                    <h4 class="group-title">${group}</h4>
                    ${grouped[group].map(n => this.renderNotification(n)).join('')}
                </div>
            `;
        });

        // Add "Mark all read" button
        const unreadCount = notifications.filter(n => !n.isRead).length;
        if (unreadCount > 0) {
            html = `
                <div class="notifications-header">
                    <button class="btn-mark-read" onclick="Notifications.markAllRead()">
                        ✓ Mark all as read (${unreadCount})
                    </button>
                </div>
            ` + html;
        }

        container.innerHTML = html;
    },

    // ---- Render Single Notification ----
    renderNotification(notif) {
        const sender = DataStore.getUserById(notif.senderId);
        if (!sender) return '';

        const icon = this.getIcon(notif.type);
        const timeAgo = Utils.timeAgo(notif.createdAt);

        return `
            <div class="notification-item ${notif.isRead ? '' : 'unread'}" 
                 data-notif-id="${notif.id}"
                 onclick="Notifications.handleClick('${notif.id}')">
                <div class="notif-icon-wrap">
                    ${Utils.getAvatarHTML(sender, 'md')}
                    <span class="notif-type-icon">${icon}</span>
                </div>
                <div class="notif-content">
                    <div class="notif-text">
                        <strong>${sender.name}</strong>
                        ${sender.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                        ${notif.message}
                    </div>
                    <div class="notif-time">${timeAgo}</div>
                </div>
                ${notif.type === 'follow' ? `
                    <button class="btn-follow-sm" 
                            onclick="event.stopPropagation(); Follow.toggle('${sender.id}')">
                        ${DataStore.currentUser.following.includes(sender.id) ? 'Following' : '+ Follow'}
                    </button>
                ` : ''}
                ${!notif.isRead ? '<span class="unread-dot"></span>' : ''}
            </div>
        `;
    },

    // ---- Get Icon for Notification Type ----
    getIcon(type) {
        const icons = {
            like: '💜',
            comment: '💬',
            follow: '👤',
            mention: '@',
            share: '🔄',
            verified: '✓',
            achievement: '🏆',
            story: '📸'
        };
        return icons[type] || '🔔';
    },

    // ---- Group Notifications by Time ----
    groupByTime(notifications) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

        const grouped = {
            'Today': [],
            'This Week': [],
            'Earlier': []
        };

        notifications.forEach(n => {
            const date = new Date(n.createdAt);
            if (date >= today) {
                grouped['Today'].push(n);
            } else if (date >= weekAgo) {
                grouped['This Week'].push(n);
            } else {
                grouped['Earlier'].push(n);
            }
        });

        return grouped;
    },

    // ---- Handle Notification Click ----
    handleClick(notifId) {
        const notif = DataStore.notifications.find(n => n.id === notifId);
        if (!notif) return;

        // Mark as read
        if (!notif.isRead) {
            DataStore.markNotificationRead(notifId);
            this.updateBadge();
            this.renderAll();
        }

        // Navigate based on type
        switch (notif.type) {
            case 'like':
            case 'comment':
            case 'mention':
                if (notif.postId) {
                    window.location.href = `post-detail.html?id=${notif.postId}`;
                }
                break;
            case 'follow':
                const sender = DataStore.getUserById(notif.senderId);
                if (sender) {
                    window.location.href = `profile.html?user=${sender.username}`;
                }
                break;
        }
    },

    // ---- Mark All as Read ----
    markAllRead() {
        DataStore.markAllNotificationsRead(DataStore.currentUser.id);
        this.updateBadge();
        this.renderAll();
        Utils.showToast('All notifications marked as read', 'success');
    },

    // ---- Clear All Notifications ----
    clearAll() {
        if (!confirm('Delete all notifications? This cannot be undone.')) return;

        DataStore.notifications = DataStore.notifications.filter(
            n => n.recipientId !== DataStore.currentUser.id
        );
        DataStore.save();

        this.updateBadge();
        this.renderAll();
        Utils.showToast('All notifications cleared', 'success');
    },

    // ---- Show Toast for New Notification ----
    showNotificationToast(notif) {
        const sender = DataStore.getUserById(notif.senderId);
        if (!sender) return;

        const icon = this.getIcon(notif.type);
        Utils.showToast(
            `${icon} ${sender.name} ${notif.message}`,
            'info',
            4000
        );

        // Play sound
        this.playNotificationSound();
    },

    // ---- Play Sound ----
    playNotificationSound() {
        try {
            const audio = new Audio('assets/sounds/notification.mp3');
            audio.volume = 0.3;
            audio.play().catch(() => {});
        } catch (e) {
            // Silent fail
        }
    }
};

window.Notifications = Notifications;

document.addEventListener('DOMContentLoaded', () => Notifications.init());