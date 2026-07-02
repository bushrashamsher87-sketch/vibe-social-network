// ============================================
// posts.js - Post CRUD Operations
// ============================================

const Posts = {

    // ---- Create New Post ----
    create(content, options = {}) {
        if (!content || content.trim().length === 0) {
            Utils.showToast('Post cannot be empty', 'error');
            return null;
        }

        if (content.length > 1000) {
            Utils.showToast('Post too long (max 1000 chars)', 'error');
            return null;
        }

        const currentUser = DataStore.currentUser;
        if (!currentUser) {
            Utils.showToast('Please login first', 'error');
            return null;
        }

        // Extract hashtags & mentions
        const hashtags = Utils.extractHashtags(content);
        const mentions = Utils.extractMentions(content);

        const newPost = DataStore.addPost({
            userId: currentUser.id,
            content: content.trim(),
            image: options.image || null,
            mood: options.mood || '',
            location: options.location || '',
            hashtags,
            mentions
        });

        // Achievement check
        if (typeof Achievements !== 'undefined') {
            Achievements.checkPostAchievements(currentUser.id);
        }

        Utils.showToast('Post created! ✨', 'success');
        Utils.events.emit('postCreated', newPost);

        return newPost;
    },

    // ---- Delete Post ----
    delete(postId) {
        const post = DataStore.getPostById(postId);
        if (!post) return;

        if (post.userId !== DataStore.currentUser.id) {
            Utils.showToast('You can only delete your own posts', 'error');
            return;
        }

        if (confirm('Are you sure you want to delete this post?')) {
            DataStore.deletePost(postId);
            Utils.showToast('Post deleted', 'success');
            Utils.events.emit('postDeleted', postId);

            // Remove from DOM
            const el = document.querySelector(`[data-post-id="${postId}"]`);
            if (el) {
                el.style.transition = 'all 0.3s';
                el.style.opacity = '0';
                el.style.transform = 'scale(0.95)';
                setTimeout(() => el.remove(), 300);
            }
        }
    },

    // ---- Edit Post ----
    edit(postId, newContent) {
        const post = DataStore.getPostById(postId);
        if (!post) return;

        if (post.userId !== DataStore.currentUser.id) {
            Utils.showToast('You can only edit your own posts', 'error');
            return;
        }

        const hashtags = Utils.extractHashtags(newContent);
        const mentions = Utils.extractMentions(newContent);

        DataStore.updatePost(postId, {
            content: newContent.trim(),
            hashtags,
            mentions,
            editedAt: new Date().toISOString()
        });

        Utils.showToast('Post updated', 'success');
        Utils.events.emit('postUpdated', postId);
    },

    // ---- Pin/Unpin Post ----
    togglePin(postId) {
        const post = DataStore.getPostById(postId);
        if (!post) return;

        if (post.userId !== DataStore.currentUser.id) {
            Utils.showToast('You can only pin your own posts', 'error');
            return;
        }

        post.isPinned = !post.isPinned;
        DataStore.save();

        Utils.showToast(
            post.isPinned ? 'Post pinned 📌' : 'Post unpinned',
            'success'
        );
    },

    // ---- Save Post (Bookmark) ----
    toggleSave(postId) {
        const currentUser = DataStore.currentUser;
        if (!currentUser) return;

        const index = currentUser.savedPosts.indexOf(postId);

        if (index > -1) {
            currentUser.savedPosts.splice(index, 1);
            Utils.showToast('Removed from saved', 'info');
        } else {
            currentUser.savedPosts.push(postId);
            Utils.showToast('Saved! 🔖', 'success');
        }

        DataStore.save();
        return currentUser.savedPosts.includes(postId);
    },

    // ---- Share Post ----
    share(postId) {
        const post = DataStore.getPostById(postId);
        if (!post) return;

        post.shares = (post.shares || 0) + 1;
        DataStore.save();

        // Copy share link
        const shareUrl = `${window.location.origin}/post-detail.html?id=${postId}`;
        Utils.copyToClipboard(shareUrl);
        Utils.events.emit('postShared', postId);
    },

    // ---- Render Single Post HTML ----
    renderPost(post) {
        const user = DataStore.getUserById(post.userId);
        if (!user) return '';

        const currentUser = DataStore.currentUser;
        const isLiked = post.likes.includes(currentUser.id);
        const isSaved = currentUser.savedPosts.includes(post.id);
        const isOwner = post.userId === currentUser.id;
        const timeAgo = Utils.timeAgo(post.createdAt);

        return `
            <article class="post-card" data-post-id="${post.id}">
                <header class="post-header">
                    <div class="post-user-info">
                        ${Utils.getAvatarHTML(user, 'md')}
                        <div class="post-user-details">
                            <div class="post-user-name">
                                ${user.name}
                                ${user.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                            </div>
                            <div class="post-meta">
                                @${user.username} · ${timeAgo}
                                ${post.location ? `· 📍 ${post.location}` : ''}
                                ${post.mood ? `· ${post.mood}` : ''}
                            </div>
                        </div>
                    </div>
                    ${isOwner ? `
                        <button class="post-menu-btn" onclick="Posts.showMenu('${post.id}')">
                            ⋯
                        </button>
                    ` : `
                        <button class="post-follow-btn" onclick="Follow.toggle('${user.id}')">
                            ${currentUser.following.includes(user.id) ? 'Following' : '+ Follow'}
                        </button>
                    `}
                </header>

                <div class="post-content">
                    ${Utils.highlightText(post.content)}
                </div>

                ${post.image ? `
                    <div class="post-image">
                        <img src="${post.image}" alt="Post image" onclick="Posts.viewImage('${post.image}')">
                    </div>
                ` : ''}

                <footer class="post-actions">
                    <button class="post-action ${isLiked ? 'liked' : ''}" 
                            onclick="Likes.toggle('${post.id}')">
                        <span class="action-icon">${isLiked ? '💜' : '🤍'}</span>
                        <span class="action-count">${Utils.formatCount(post.likes.length)}</span>
                    </button>

                    <button class="post-action" 
                            onclick="Comments.toggleSection('${post.id}')">
                        <span class="action-icon">💬</span>
                        <span class="action-count">${Utils.formatCount(post.comments.length)}</span>
                    </button>

                    <button class="post-action" onclick="Posts.share('${post.id}')">
                        <span class="action-icon">🔄</span>
                        <span class="action-count">${Utils.formatCount(post.shares || 0)}</span>
                    </button>

                    <button class="post-action post-save ${isSaved ? 'saved' : ''}" 
                            onclick="Posts.toggleSave('${post.id}'); this.classList.toggle('saved')">
                        <span class="action-icon">${isSaved ? '🔖' : '📑'}</span>
                    </button>
                </footer>

                <div class="post-comments-section" id="comments-${post.id}" style="display:none;">
                    <div class="comments-list" id="comments-list-${post.id}">
                        ${post.comments.map(c => Comments.renderComment(c, post.id)).join('')}
                    </div>
                    <div class="comment-form">
                        ${Utils.getAvatarHTML(currentUser, 'sm')}
                        <input type="text" 
                               class="comment-input" 
                               id="comment-input-${post.id}"
                               placeholder="Write a comment..."
                               onkeypress="if(event.key==='Enter') Comments.add('${post.id}', this.value), this.value=''">
                        <button class="comment-submit" 
                                onclick="const inp=document.getElementById('comment-input-${post.id}'); Comments.add('${post.id}', inp.value); inp.value=''">
                            Post
                        </button>
                    </div>
                </div>
            </article>
        `;
    },

    // ---- Show Post Menu ----
    showMenu(postId) {
        const existing = document.querySelector('.post-menu-dropdown');
        if (existing) existing.remove();

        const post = DataStore.getPostById(postId);
        const menu = document.createElement('div');
        menu.className = 'post-menu-dropdown';
        menu.innerHTML = `
            <button onclick="Posts.editPrompt('${postId}'); this.parentElement.remove()">
                ✏️ Edit
            </button>
            <button onclick="Posts.togglePin('${postId}'); this.parentElement.remove()">
                📌 ${post.isPinned ? 'Unpin' : 'Pin'}
            </button>
            <button onclick="Posts.delete('${postId}'); this.parentElement.remove()" class="danger">
                🗑️ Delete
            </button>
        `;

        const postEl = document.querySelector(`[data-post-id="${postId}"]`);
        postEl.querySelector('.post-header').appendChild(menu);

        // Close on outside click
        setTimeout(() => {
            document.addEventListener('click', function closer(e) {
                if (!menu.contains(e.target)) {
                    menu.remove();
                    document.removeEventListener('click', closer);
                }
            });
        }, 100);
    },

    // ---- Edit Prompt ----
    editPrompt(postId) {
        const post = DataStore.getPostById(postId);
        const newContent = prompt('Edit your post:', post.content);
        if (newContent && newContent !== post.content) {
            this.edit(postId, newContent);
            if (typeof Feed !== 'undefined') Feed.render();
        }
    },

    // ---- View Image Full Screen ----
    viewImage(src) {
        const modal = document.createElement('div');
        modal.className = 'image-modal';
        modal.innerHTML = `
            <div class="image-modal-overlay" onclick="this.parentElement.remove()">
                <img src="${src}" alt="Full image">
                <button class="image-modal-close">✕</button>
            </div>
        `;
        document.body.appendChild(modal);
    },

    // ---- Get Post Stats ----
    getStats(postId) {
        const post = DataStore.getPostById(postId);
        if (!post) return null;

        return {
            likes: post.likes.length,
            comments: post.comments.length,
            shares: post.shares || 0,
            engagement: post.likes.length + post.comments.length * 2 + (post.shares || 0) * 3
        };
    }
};

window.Posts = Posts;