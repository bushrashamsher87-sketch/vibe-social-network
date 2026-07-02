// ============================================
// follow.js - Follow System
// ============================================

const Follow = {

    // ---- Toggle Follow ----
    toggle(userId) {
        const currentUser = DataStore.currentUser;
        const targetUser = DataStore.getUserById(userId);

        if (!currentUser || !targetUser) return;

        if (currentUser.id === userId) {
            Utils.showToast("You can't follow yourself!", 'warning');
            return;
        }

        const isFollowing = currentUser.following.includes(userId);

        if (isFollowing) {
            // Unfollow
            currentUser.following = currentUser.following.filter(id => id !== userId);
            targetUser.followers = targetUser.followers.filter(id => id !== currentUser.id);
            Utils.showToast(`Unfollowed ${targetUser.name}`, 'info');
        } else {
            // Follow
            currentUser.following.push(userId);
            targetUser.followers.push(currentUser.id);

            // Send notification
            DataStore.addNotification({
                recipientId: targetUser.id,
                senderId: currentUser.id,
                type: 'follow',
                postId: null,
                message: 'started following you'
            });

            Utils.showToast(`Following ${targetUser.name} ✨`, 'success');

            // Achievement check
            if (typeof Achievements !== 'undefined') {
                Achievements.checkFollowAchievements(targetUser.id);
            }
        }

        DataStore.save();
        this.updateAllFollowButtons(userId);

        Utils.events.emit('followToggled', { userId, isFollowing: !isFollowing });
        return !isFollowing;
    },

    // ---- Update All Follow Buttons for a User ----
    updateAllFollowButtons(userId) {
        const isFollowing = DataStore.currentUser.following.includes(userId);
        const buttons = document.querySelectorAll(
            `[data-follow-user="${userId}"], .post-follow-btn[onclick*="${userId}"]`
        );

        buttons.forEach(btn => {
            btn.textContent = isFollowing ? 'Following' : '+ Follow';
            btn.classList.toggle('following', isFollowing);
        });
    },

    // ---- Get Followers ----
    getFollowers(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return [];
        return user.followers.map(id => DataStore.getUserById(id)).filter(Boolean);
    },

    // ---- Get Following ----
    getFollowing(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return [];
        return user.following.map(id => DataStore.getUserById(id)).filter(Boolean);
    },

    // ---- Show Followers Modal ----
    showFollowers(userId) {
        const followers = this.getFollowers(userId);
        const user = DataStore.getUserById(userId);

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content followers-modal">
                <div class="modal-header">
                    <h3>${user.name}'s Followers (${followers.length})</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
                </div>
                <div class="modal-body">
                    ${followers.length === 0 ? '<p class="empty-text">No followers yet</p>' :
                    followers.map(u => this.renderUserItem(u)).join('')}
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    },

    // ---- Show Following Modal ----
    showFollowing(userId) {
        const following = this.getFollowing(userId);
        const user = DataStore.getUserById(userId);

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content followers-modal">
                <div class="modal-header">
                    <h3>${user.name} is following (${following.length})</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
                </div>
                <div class="modal-body">
                    ${following.length === 0 ? '<p class="empty-text">Not following anyone yet</p>' :
                    following.map(u => this.renderUserItem(u)).join('')}
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    },

    // ---- Render User Item (for modals & lists) ----
    renderUserItem(user) {
        const currentUser = DataStore.currentUser;
        const isFollowing = currentUser.following.includes(user.id);
        const isCurrentUser = user.id === currentUser.id;

        return `
            <div class="user-item" onclick="Profile.viewProfile('${user.username}')">
                ${Utils.getAvatarHTML(user, 'md')}
                <div class="user-info">
                    <div class="user-name">
                        ${user.name}
                        ${user.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                    </div>
                    <div class="user-username">@${user.username}</div>
                    ${user.bio ? `<div class="user-bio">${user.bio.substring(0, 60)}${user.bio.length > 60 ? '...' : ''}</div>` : ''}
                </div>
                ${!isCurrentUser ? `
                    <button class="btn-follow ${isFollowing ? 'following' : ''}" 
                            data-follow-user="${user.id}"
                            onclick="event.stopPropagation(); Follow.toggle('${user.id}')">
                        ${isFollowing ? 'Following' : '+ Follow'}
                    </button>
                ` : ''}
            </div>
        `;
    },

    // ---- Get Suggested Users (Who to Follow) ----
    getSuggestions(limit = 5) {
        const currentUser = DataStore.currentUser;

        return DataStore.users
            .filter(u =>
                u.id !== currentUser.id &&
                !currentUser.following.includes(u.id)
            )
            .sort((a, b) => b.followers.length - a.followers.length)
            .slice(0, limit);
    },

    // ---- Render Suggestions Widget ----
    renderSuggestions(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const suggestions = this.getSuggestions();

        if (suggestions.length === 0) {
            container.innerHTML = '<p class="empty-text">No suggestions available</p>';
            return;
        }

        container.innerHTML = `
            <h3 class="widget-title">Who to Follow ✨</h3>
            <div class="suggestions-list">
                ${suggestions.map(u => `
                    <div class="suggestion-item">
                        ${Utils.getAvatarHTML(u, 'sm')}
                        <div class="suggestion-info">
                            <div class="suggestion-name">
                                ${u.name}
                                ${u.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                            </div>
                            <div class="suggestion-username">@${u.username}</div>
                        </div>
                        <button class="btn-follow-sm" 
                                data-follow-user="${u.id}"
                                onclick="Follow.toggle('${u.id}')">
                            Follow
                        </button>
                    </div>
                `).join('')}
            </div>
        `;
    },

    // ---- Check if User Follows Another ----
    isFollowing(followerId, targetId) {
        const follower = DataStore.getUserById(followerId);
        return follower ? follower.following.includes(targetId) : false;
    },

    // ---- Get Mutual Followers ----
    getMutual(userId) {
        const currentUser = DataStore.currentUser;
        const targetUser = DataStore.getUserById(userId);
        if (!targetUser) return [];

        const mutualIds = currentUser.following.filter(id =>
            targetUser.followers.includes(id)
        );
        return mutualIds.map(id => DataStore.getUserById(id)).filter(Boolean);
    }
};

window.Follow = Follow;