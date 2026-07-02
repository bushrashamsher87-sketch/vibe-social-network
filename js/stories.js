// ============================================
// stories.js - Stories Feature
// ============================================

const Stories = {

    currentStoryIndex: 0,
    currentUserStories: [],
    storyTimer: null,
    storyDuration: 5000, // 5 seconds per story

    // ---- Create New Story ----
    create() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay story-create-modal';
        modal.innerHTML = `
            <div class="modal-content story-create-content">
                <div class="modal-header">
                    <h3>Create Story ✨</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
                </div>
                <div class="modal-body">
                    <div class="story-preview" id="story-preview">
                        <div class="story-preview-placeholder">
                            <span class="placeholder-icon">📸</span>
                            <p>Add a photo or text to your story</p>
                        </div>
                    </div>
                    <textarea class="story-text-input" 
                              id="story-text" 
                              placeholder="What's on your mind?"
                              maxlength="200"></textarea>
                    <div class="story-options">
                        <button class="story-option-btn" onclick="Stories.addImage()">
                            📷 Add Photo
                        </button>
                        <button class="story-option-btn" onclick="Stories.pickMood()">
                            😊 Mood
                        </button>
                    </div>
                    <button class="btn-primary btn-full" onclick="Stories.submit()">
                        Share Story ✨
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    },

    // ---- Add Image to Story ----
    addImage() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file && Utils.validateImage(file)) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const preview = document.getElementById('story-preview');
                    if (preview) {
                        preview.innerHTML = `<img src="${ev.target.result}" class="story-preview-img">`;
                        preview.dataset.image = ev.target.result;
                    }
                };
                reader.readAsDataURL(file);
            }
        };
        input.click();
    },

    // ---- Pick Mood ----
    pickMood() {
        const moods = ['😊', '😢', '😍', '🔥', '💪', '🤔', '😴', '✨'];
        const mood = prompt(`Pick a mood: ${moods.join(' ')}`);
        if (mood) {
            const preview = document.getElementById('story-preview');
            if (preview) preview.dataset.mood = mood;
            Utils.showToast(`Mood: ${mood}`, 'success');
        }
    },

    // ---- Submit Story ----
    submit() {
        const text = document.getElementById('story-text').value.trim();
        const preview = document.getElementById('story-preview');
        const image = preview?.dataset.image || null;
        const mood = preview?.dataset.mood || '';

        if (!text && !image) {
            Utils.showToast('Add some content first', 'warning');
            return;
        }

        const newStory = DataStore.addStory({
            userId: DataStore.currentUser.id,
            content: text,
            image,
            mood
        });

        Utils.showToast('Story posted! 🎉', 'success');
        document.querySelector('.story-create-modal')?.remove();

        // Refresh stories bar
        if (typeof Feed !== 'undefined') Feed.setupStoriesBar();

        Utils.events.emit('storyCreated', newStory);
    },

    // ---- View User's Stories ----
    view(userId) {
        const stories = DataStore.getStoriesByUserId(userId);
        if (stories.length === 0) {
            Utils.showToast('No stories to view', 'info');
            return;
        }

        this.currentUserStories = stories;
        this.currentStoryIndex = 0;
        this.showViewer();
    },

    // ---- Show Story Viewer ----
    showViewer() {
        const story = this.currentUserStories[this.currentStoryIndex];
        if (!story) {
            this.closeViewer();
            return;
        }

        const user = DataStore.getUserById(story.userId);
        const total = this.currentUserStories.length;

        // Mark as viewed
        if (!story.views.includes(DataStore.currentUser.id)) {
            story.views.push(DataStore.currentUser.id);
            DataStore.save();
        }

        let viewer = document.getElementById('story-viewer');
        if (!viewer) {
            viewer = document.createElement('div');
            viewer.id = 'story-viewer';
            viewer.className = 'story-viewer';
            document.body.appendChild(viewer);
        }

        viewer.innerHTML = `
            <div class="story-viewer-overlay">
                <div class="story-viewer-content">
                    <div class="story-progress-bar">
                        ${this.currentUserStories.map((s, i) => `
                            <div class="progress-segment">
                                <div class="progress-fill ${i < this.currentStoryIndex ? 'completed' : i === this.currentStoryIndex ? 'active' : ''}"></div>
                            </div>
                        `).join('')}
                    </div>

                    <div class="story-viewer-header">
                        <div class="story-user-info">
                            ${Utils.getAvatarHTML(user, 'md')}
                            <div>
                                <div class="story-user-name">${user.name}</div>
                                <div class="story-time">${Utils.timeAgo(story.createdAt)}</div>
                            </div>
                        </div>
                        <button class="story-close-btn" onclick="Stories.closeViewer()">✕</button>
                    </div>

                    <div class="story-viewer-body">
                        ${story.image ? `<img src="${story.image}" class="story-image">` : ''}
                        ${story.content ? `<div class="story-text">${story.content}</div>` : ''}
                        ${story.mood ? `<div class="story-mood">${story.mood}</div>` : ''}
                    </div>

                    <div class="story-viewer-footer">
                        <div class="story-views">
                            👁️ ${story.views.length} ${story.views.length === 1 ? 'view' : 'views'}
                        </div>
                        ${story.userId === DataStore.currentUser.id ? `
                            <button class="story-delete-btn" onclick="Stories.delete('${story.id}')">
                                🗑️ Delete
                            </button>
                        ` : `
                            <input type="text" 
                                   class="story-reply-input" 
                                   placeholder="Reply to story..."
                                   onkeypress="if(event.key==='Enter') Stories.reply('${story.userId}', this.value), this.value=''">
                        `}
                    </div>

                    <button class="story-nav story-nav-prev" onclick="Stories.prev()">‹</button>
                    <button class="story-nav story-nav-next" onclick="Stories.next()">›</button>
                </div>
            </div>
        `;

        // Start auto-progress timer
        this.startTimer();
    },

    // ---- Start Timer ----
    startTimer() {
        clearTimeout(this.storyTimer);
        this.storyTimer = setTimeout(() => this.next(), this.storyDuration);
    },

    // ---- Next Story ----
    next() {
        clearTimeout(this.storyTimer);
        this.currentStoryIndex++;

        if (this.currentStoryIndex >= this.currentUserStories.length) {
            this.closeViewer();
        } else {
            this.showViewer();
        }
    },

    // ---- Previous Story ----
    prev() {
        clearTimeout(this.storyTimer);
        this.currentStoryIndex--;

        if (this.currentStoryIndex < 0) {
            this.currentStoryIndex = 0;
        }
        this.showViewer();
    },

    // ---- Close Viewer ----
    closeViewer() {
        clearTimeout(this.storyTimer);
        document.getElementById('story-viewer')?.remove();
    },

    // ---- Delete Story ----
    delete(storyId) {
        if (!confirm('Delete this story?')) return;

        DataStore.stories = DataStore.stories.filter(s => s.id !== storyId);
        DataStore.save();

        Utils.showToast('Story deleted', 'success');
        this.closeViewer();

        if (typeof Feed !== 'undefined') Feed.setupStoriesBar();
    },

    // ---- Reply to Story ----
    reply(userId, message) {
        if (!message.trim()) return;

        // Find or create conversation
        let conv = DataStore.conversations.find(c =>
            c.participants.includes(userId) &&
            c.participants.includes(DataStore.currentUser.id)
        );

        if (!conv) {
            conv = {
                id: Utils.generateId(),
                participants: [DataStore.currentUser.id, userId],
                lastMessage: '',
                lastMessageTime: '',
                unreadCount: 0,
                messages: []
            };
            DataStore.conversations.push(conv);
        }

        DataStore.addMessage(conv.id, {
            senderId: DataStore.currentUser.id,
            content: `📖 Replied to story: ${message}`
        });

        Utils.showToast('Reply sent! 💬', 'success');
    },

    // ---- Get Active Stories Count for User ----
    getActiveCount(userId) {
        return DataStore.getStoriesByUserId(userId).length;
    }
};

window.Stories = Stories;