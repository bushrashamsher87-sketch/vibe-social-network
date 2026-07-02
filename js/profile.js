// ============================================
// profile.js - Profile Management
// ============================================

const Profile = {

    viewingUser: null,
    currentTab: 'posts',

    // ---- Initialize ----
    init() {
        if (window.location.pathname.includes('profile.html')) {
            this.loadProfile();
        }
    },

    // ---- Load Profile from URL ----
    loadProfile() {
        const urlParams = new URLSearchParams(window.location.search);
        const username = urlParams.get('user');

        this.viewingUser = username
            ? DataStore.getUserByUsername(username)
            : DataStore.currentUser;

        if (!this.viewingUser) {
            this.showNotFound();
            return;
        }

        this.render();
    },

    // ---- View User Profile (Navigation) ----
    viewProfile(username) {
        window.location.href = `profile.html?user=${username}`;
    },

    // ---- Render Profile ----
    render() {
        const container = document.querySelector('.profile-container, #profile-container');
        if (!container) return;

        const user = this.viewingUser;
        const currentUser = DataStore.currentUser;
        const isOwn = user.id === currentUser.id;
        const isFollowing = currentUser.following.includes(user.id);

        container.innerHTML = `
            <div class="profile-cover" style="background: ${user.cover ? `url(${user.cover})` : 'linear-gradient(135deg, #667eea, #764ba2)'};">
                ${isOwn ? '<button class="cover-edit-btn" onclick="Profile.editCover()">📷 Edit Cover</button>' : ''}
            </div>

            <div class="profile-header">
                <div class="profile-avatar-wrap">
                    ${Utils.getAvatarHTML(user, 'xl')}
                    ${isOwn ? '<button class="avatar-edit-btn" onclick="Profile.editAvatar()">📷</button>' : ''}
                </div>

                <div class="profile-actions">
                    ${isOwn ? `
                        <button class="btn-primary" onclick="Profile.editProfile()">
                            ✏️ Edit Profile
                        </button>
                        <button class="btn-secondary" onclick="window.location.href='settings.html'">
                            ⚙️ Settings
                        </button>
                    ` : `
                        <button class="btn-primary ${isFollowing ? 'following' : ''}" 
                                data-follow-user="${user.id}"
                                onclick="Follow.toggle('${user.id}')">
                            ${isFollowing ? '✓ Following' : '+ Follow'}
                        </button>
                        <button class="btn-secondary" onclick="Profile.message('${user.id}')">
                            💬 Message
                        </button>
                    `}
                </div>
            </div>

            <div class="profile-info">
                <h1 class="profile-name">
                    ${user.name}
                    ${user.isVerified ? '<span class="verified-badge-lg">✓</span>' : ''}
                </h1>
                <div class="profile-username">@${user.username}</div>
                ${user.bio ? `<div class="profile-bio">${Utils.highlightText(user.bio)}</div>` : ''}

                <div class="profile-meta">
                    ${user.location ? `<span class="meta-item">📍 ${user.location}</span>` : ''}
                    ${user.website ? `<span class="meta-item">🔗 <a href="https://${user.website}" target="_blank">${user.website}</a></span>` : ''}
                    <span class="meta-item">📅 Joined ${new Date(user.joinedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                </div>

                <div class="profile-stats">
                    <div class="stat-item" onclick="Profile.viewPosts()">
                        <span class="stat-number">${user.posts.length}</span>
                        <span class="stat-label">Posts</span>
                    </div>
                    <div class="stat-item" onclick="Follow.showFollowers('${user.id}')">
                        <span class="stat-number">${Utils.formatCount(user.followers.length)}</span>
                        <span class="stat-label">Followers</span>
                    </div>
                    <div class="stat-item" onclick="Follow.showFollowing('${user.id}')">
                        <span class="stat-number">${Utils.formatCount(user.following.length)}</span>
                        <span class="stat-label">Following</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">Lvl ${user.level}</span>
                        <span class="stat-label">${user.points} pts</span>
                    </div>
                </div>

                ${user.achievements.length > 0 ? `
                    <div class="profile-achievements">
                        <h4>🏆 Achievements</h4>
                        <div class="achievements-list">
                            ${user.achievements.map(aid => {
                                const a = DataStore.achievementsList.find(x => x.id === aid);
                                return a ? `<span class="achievement-badge" title="${a.description}">${a.icon} ${a.name}</span>` : '';
                            }).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>

            <div class="profile-tabs">
                <button class="profile-tab ${this.currentTab === 'posts' ? 'active' : ''}" 
                        onclick="Profile.setTab('posts')">📝 Posts</button>
                <button class="profile-tab ${this.currentTab === 'media' ? 'active' : ''}" 
                        onclick="Profile.setTab('media')">🖼️ Media</button>
                <button class="profile-tab ${this.currentTab === 'likes' ? 'active' : ''}" 
                        onclick="Profile.setTab('likes')">💜 Likes</button>
                ${isOwn ? `
                    <button class="profile-tab ${this.currentTab === 'saved' ? 'active' : ''}" 
                            onclick="Profile.setTab('saved')">🔖 Saved</button>
                ` : ''}
            </div>

            <div class="profile-content" id="profile-content">
                ${this.renderTabContent()}
            </div>
        `;
    },

    // ---- Set Active Tab ----
    setTab(tab) {
        this.currentTab = tab;
        const tabs = document.querySelectorAll('.profile-tab');
        tabs.forEach(t => t.classList.remove('active'));
        event.target.classList.add('active');

        document.getElementById('profile-content').innerHTML = this.renderTabContent();
    },

    // ---- Render Tab Content ----
    renderTabContent() {
        const user = this.viewingUser;
        let posts = [];

        switch (this.currentTab) {
            case 'posts':
                posts = DataStore.getPostsByUserId(user.id);
                break;
            case 'media':
                posts = DataStore.getPostsByUserId(user.id).filter(p => p.image);
                break;
            case 'likes':
                posts = DataStore.posts.filter(p => p.likes.includes(user.id));
                break;
            case 'saved':
                posts = user.savedPosts.map(id => DataStore.getPostById(id)).filter(Boolean);
                break;
        }

        if (posts.length === 0) {
            return `
                <div class="empty-state">
                    <div class="empty-icon">📭</div>
                    <h3>Nothing here yet</h3>
                    <p>${user.id === DataStore.currentUser.id ? 'Start sharing!' : 'No content to show'}</p>
                </div>
            `;
        }

        if (this.currentTab === 'media') {
            return `
                <div class="media-grid">
                    ${posts.map(p => `
                        <div class="media-item" onclick="window.location.href='post-detail.html?id=${p.id}'">
                            <img src="${p.image}" alt="Post media">
                        </div>
                    `).join('')}
                </div>
            `;
        }

        return posts.map(p => Posts.renderPost(p)).join('');
    },

    // ---- Edit Profile Modal ----
    editProfile() {
        const user = DataStore.currentUser;

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content edit-profile-modal">
                <div class="modal-header">
                    <h3>Edit Profile</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label>Name</label>
                        <input type="text" id="edit-name" value="${user.name}" maxlength="50">
                    </div>
                    <div class="form-group">
                        <label>Username</label>
                        <input type="text" id="edit-username" value="${user.username}" maxlength="30">
                    </div>
                    <div class="form-group">
                        <label>Bio</label>
                        <textarea id="edit-bio" maxlength="160" rows="3">${user.bio || ''}</textarea>
                    </div>
                    <div class="form-group">
                        <label>Location</label>
                        <input type="text" id="edit-location" value="${user.location || ''}" maxlength="50">
                    </div>
                    <div class="form-group">
                        <label>Website</label>
                        <input type="text" id="edit-website" value="${user.website || ''}" maxlength="100">
                    </div>
                    <button class="btn-primary btn-full" onclick="Profile.saveProfile()">
                        Save Changes
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    },

    // ---- Save Profile Changes ----
    saveProfile() {
        const updates = {
            name: document.getElementById('edit-name').value.trim(),
            username: document.getElementById('edit-username').value.trim().toLowerCase(),
            bio: document.getElementById('edit-bio').value.trim(),
            location: document.getElementById('edit-location').value.trim(),
            website: document.getElementById('edit-website').value.trim()
        };

        if (!updates.name || !updates.username) {
            Utils.showToast('Name and username are required', 'error');
            return;
        }

        DataStore.updateUser(DataStore.currentUser.id, updates);
        DataStore.currentUser = DataStore.getUserById(DataStore.currentUser.id);
        DataStore.save();

        Utils.showToast('Profile updated! ✨', 'success');
        document.querySelector('.modal-overlay')?.remove();

        this.viewingUser = DataStore.currentUser;
        this.render();
    },

    // ---- Edit Avatar ----
    editAvatar() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file && Utils.validateImage(file)) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    DataStore.updateUser(DataStore.currentUser.id, { avatar: ev.target.result });
                    DataStore.currentUser.avatar = ev.target.result;
                    DataStore.save();
                    Utils.showToast('Avatar updated! 📸', 'success');
                    this.viewingUser = DataStore.currentUser;
                    this.render();
                };
                reader.readAsDataURL(file);
            }
        };
        input.click();
    },

    // ---- Edit Cover ----
    editCover() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file && Utils.validateImage(file)) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    DataStore.updateUser(DataStore.currentUser.id, { cover: ev.target.result });
                    DataStore.currentUser.cover = ev.target.result;
                    DataStore.save();
                    Utils.showToast('Cover updated! 🎨', 'success');
                    this.viewingUser = DataStore.currentUser;
                    this.render();
                };
                reader.readAsDataURL(file);
            }
        };
        input.click();
    },

    // ---- Message User ----
    message(userId) {
        const currentUser = DataStore.currentUser;
        let conv = DataStore.conversations.find(c =>
            c.participants.includes(userId) &&
            c.participants.includes(currentUser.id)
        );

        if (!conv) {
            conv = {
                id: Utils.generateId(),
                participants: [currentUser.id, userId],
                lastMessage: '',
                lastMessageTime: '',
                unreadCount: 0,
                messages: []
            };
            DataStore.conversations.push(conv);
            DataStore.save();
        }

        window.location.href = `messages.html?conv=${conv.id}`;
    },

    // ---- View Posts Tab ----
    viewPosts() {
        this.setTab('posts');
    },

    // ---- Show Not Found ----
    showNotFound() {
        const container = document.querySelector('.profile-container, #profile-container');
        if (container) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">👻</div>
                    <h2>User not found</h2>
                    <p>This user doesn't exist or has been deleted</p>
                    <button class="btn-primary" onclick="window.location.href='index.html'">
                        Go Home
                    </button>
                </div>
            `;
        }
    }
};

window.Profile = Profile;

document.addEventListener('DOMContentLoaded', () => Profile.init());