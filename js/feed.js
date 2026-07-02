// ============================================
// feed.js - Feed Page Functionality
// ============================================

const Feed = {

    currentFilter: 'all', // all, following, trending
    postsPerPage: 10,
    currentPage: 1,

    // ---- Initialize Feed ----
    init() {
        this.render();
        this.setupCreatePost();
        this.setupFilters();
        this.setupStoriesBar();
        Utils.events.on('postCreated', () => this.render());
        Utils.events.on('postDeleted', () => this.render());
    },

    // ---- Render Feed ----
    render() {
        const feedContainer = document.getElementById('feed-container') 
                            || document.querySelector('.feed-posts');
        if (!feedContainer) return;

        let posts = this.getFilteredPosts();

        if (posts.length === 0) {
            feedContainer.innerHTML = this.renderEmpty();
            return;
        }

        feedContainer.innerHTML = posts
            .map(post => Posts.renderPost(post))
            .join('');
    },

    // ---- Get Filtered Posts ----
    getFilteredPosts() {
        const currentUser = DataStore.currentUser;

        switch (this.currentFilter) {
            case 'following':
                return DataStore.getFeedPosts(currentUser.id);

            case 'trending':
                return DataStore.getAllPosts()
                    .map(p => ({
                        ...p,
                        score: p.likes.length + p.comments.length * 2 + (p.shares || 0) * 3
                    }))
                    .sort((a, b) => b.score - a.score);

            case 'all':
            default:
                return DataStore.getAllPosts();
        }
    },

    // ---- Render Empty State ----
    renderEmpty() {
        return `
            <div class="empty-feed">
                <div class="empty-icon">📭</div>
                <h3>No posts yet</h3>
                <p>${this.currentFilter === 'following' 
                    ? 'Follow some users to see their posts here!' 
                    : 'Be the first to share something amazing!'}</p>
            </div>
        `;
    },

    // ---- Setup Create Post Form ----
    setupCreatePost() {
        const createForm = document.querySelector('.create-post-card');
        if (!createForm) return;

        const textarea = createForm.querySelector('textarea, input[type="text"]');
        const postBtn = createForm.querySelector('.post-submit-btn, .btn-post');
        const imageBtn = createForm.querySelector('.action-image, .btn-image');
        const moodBtn = createForm.querySelector('.action-mood, .btn-mood');
        const locationBtn = createForm.querySelector('.action-location, .btn-location');

        let selectedMood = '';
        let selectedLocation = '';
        let selectedImage = null;

        // Post button click
        if (postBtn) {
            postBtn.addEventListener('click', () => {
                const content = textarea.value.trim();
                if (!content) {
                    Utils.showToast('Write something first!', 'warning');
                    textarea.focus();
                    return;
                }

                const newPost = Posts.create(content, {
                    mood: selectedMood,
                    location: selectedLocation,
                    image: selectedImage
                });

                if (newPost) {
                    textarea.value = '';
                    selectedMood = '';
                    selectedLocation = '';
                    selectedImage = null;
                    this.render();
                }
            });
        }

        // Enter to post (with Shift+Enter for new line)
        if (textarea) {
            textarea.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey && e.ctrlKey) {
                    e.preventDefault();
                    postBtn.click();
                }
            });

            // Character counter
            textarea.addEventListener('input', () => {
                const remaining = 1000 - textarea.value.length;
                const counter = createForm.querySelector('.char-counter');
                if (counter) {
                    counter.textContent = remaining;
                    counter.style.color = remaining < 50 ? '#e74c3c' : '#999';
                }
            });
        }

        // Image upload
        if (imageBtn) {
            imageBtn.addEventListener('click', () => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/*';
                input.onchange = (e) => {
                    const file = e.target.files[0];
                    if (file && Utils.validateImage(file)) {
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                            selectedImage = ev.target.result;
                            Utils.showToast('Image attached', 'success');
                        };
                        reader.readAsDataURL(file);
                    }
                };
                input.click();
            });
        }

        // Mood picker
        if (moodBtn) {
            moodBtn.addEventListener('click', () => {
                const moods = ['😊', '😢', '😍', '🔥', '💪', '🤔', '😴', '✨'];
                const picker = document.createElement('div');
                picker.className = 'mood-picker';
                picker.innerHTML = moods.map(m => 
                    `<button class="mood-option" data-mood="${m}">${m}</button>`
                ).join('');

                moodBtn.parentElement.appendChild(picker);

                picker.querySelectorAll('.mood-option').forEach(btn => {
                    btn.addEventListener('click', () => {
                        selectedMood = btn.dataset.mood;
                        Utils.showToast(`Mood: ${selectedMood}`, 'info');
                        picker.remove();
                    });
                });

                setTimeout(() => {
                    document.addEventListener('click', function closer(e) {
                        if (!picker.contains(e.target) && e.target !== moodBtn) {
                            picker.remove();
                            document.removeEventListener('click', closer);
                        }
                    });
                }, 100);
            });
        }

        // Location picker
        if (locationBtn) {
            locationBtn.addEventListener('click', () => {
                const loc = prompt('Add location:', '');
                if (loc) {
                    selectedLocation = loc;
                    Utils.showToast(`📍 ${loc}`, 'info');
                }
            });
        }
    },

    // ---- Setup Filter Tabs ----
    setupFilters() {
        const tabs = document.querySelectorAll('.feed-tab, .filter-tab');
        if (!tabs.length) return;

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                this.currentFilter = tab.dataset.filter || 'all';
                this.render();
            });
        });
    },

    // ---- Setup Stories Bar ----
    setupStoriesBar() {
        const storiesBar = document.querySelector('.stories-bar, .stories-container');
        if (!storiesBar) return;

        const currentUser = DataStore.currentUser;
        const activeStories = DataStore.getActiveStories();

        // Group stories by user
        const grouped = {};
        activeStories.forEach(s => {
            if (!grouped[s.userId]) grouped[s.userId] = [];
            grouped[s.userId].push(s);
        });

        let html = `
            <div class="story-item story-add" onclick="Stories.create()">
                <div class="story-avatar story-add-avatar">
                    ${Utils.getAvatarHTML(currentUser, 'lg')}
                    <span class="story-add-icon">+</span>
                </div>
                <span class="story-name">Your Story</span>
            </div>
        `;

        Object.keys(grouped).forEach(userId => {
            const user = DataStore.getUserById(userId);
            if (!user) return;

            const hasUnviewed = grouped[userId].some(
                s => !s.views.includes(currentUser.id)
            );

            html += `
                <div class="story-item" onclick="Stories.view('${userId}')">
                    <div class="story-avatar ${hasUnviewed ? 'has-story' : 'viewed'}">
                        ${Utils.getAvatarHTML(user, 'lg')}
                    </div>
                    <span class="story-name">${user.name.split(' ')[0]}</span>
                </div>
            `;
        });

        storiesBar.innerHTML = html;
    },

    // ---- Refresh Feed ----
    refresh() {
        Utils.showToast('Refreshing feed...', 'info', 1000);
        setTimeout(() => {
            this.render();
            this.setupStoriesBar();
            Utils.showToast('Feed updated! ✨', 'success');
        }, 500);
    },

    // ---- Load More (For Infinite Scroll) ----
    loadMore() {
        this.currentPage++;
        // Implementation in infinite-scroll.js
    }
};

window.Feed = Feed;

// ---- Auto-init if on Feed Page ----
document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('.feed-container, #feed-container, .feed-posts')) {
        Feed.init();
    }
});