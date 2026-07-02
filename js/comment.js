// ============================================
// comments.js - Comment System
// ============================================

const Comments = {

    // ---- Add Comment ----
    add(postId, content) {
        if (!content || content.trim().length === 0) {
            Utils.showToast('Comment cannot be empty', 'warning');
            return null;
        }

        if (content.length > 500) {
            Utils.showToast('Comment too long (max 500 chars)', 'error');
            return null;
        }

        const post = DataStore.getPostById(postId);
        if (!post) return null;

        const currentUser = DataStore.currentUser;
        const newComment = {
            id: Utils.generateId(),
            userId: currentUser.id,
            content: content.trim(),
            createdAt: new Date().toISOString(),
            likes: []
        };

        post.comments.push(newComment);
        DataStore.save();

        // Create notification for post owner
        if (post.userId !== currentUser.id) {
            DataStore.addNotification({
                recipientId: post.userId,
                senderId: currentUser.id,
                type: 'comment',
                postId: post.id,
                message: 'commented on your post'
            });
        }

        // Re-render comments
        this.renderCommentsList(postId);
        this.updateCommentCount(postId);

        Utils.showToast('Comment added! 💬', 'success');
        Utils.events.emit('commentAdded', { postId, comment: newComment });

        return newComment;
    },

    // ---- Delete Comment ----
    delete(postId, commentId) {
        const post = DataStore.getPostById(postId);
        if (!post) return;

        const comment = post.comments.find(c => c.id === commentId);
        if (!comment) return;

        const currentUser = DataStore.currentUser;
        if (comment.userId !== currentUser.id && post.userId !== currentUser.id) {
            Utils.showToast('You cannot delete this comment', 'error');
            return;
        }

        if (confirm('Delete this comment?')) {
            post.comments = post.comments.filter(c => c.id !== commentId);
            DataStore.save();

            this.renderCommentsList(postId);
            this.updateCommentCount(postId);

            Utils.showToast('Comment deleted', 'success');
        }
    },

    // ---- Like Comment ----
    toggleLike(postId, commentId) {
        const post = DataStore.getPostById(postId);
        if (!post) return;

        const comment = post.comments.find(c => c.id === commentId);
        if (!comment) return;

        const currentUser = DataStore.currentUser;
        const index = comment.likes.indexOf(currentUser.id);

        if (index > -1) {
            comment.likes.splice(index, 1);
        } else {
            comment.likes.push(currentUser.id);
        }

        DataStore.save();
        this.renderCommentsList(postId);
    },

    // ---- Toggle Comments Section ----
    toggleSection(postId) {
        const section = document.getElementById(`comments-${postId}`);
        if (!section) return;

        const isVisible = section.style.display !== 'none';
        section.style.display = isVisible ? 'none' : 'block';

        if (!isVisible) {
            const input = document.getElementById(`comment-input-${postId}`);
            if (input) setTimeout(() => input.focus(), 100);
        }
    },

    // ---- Render Single Comment ----
    renderComment(comment, postId) {
        const user = DataStore.getUserById(comment.userId);
        if (!user) return '';

        const currentUser = DataStore.currentUser;
        const isLiked = comment.likes.includes(currentUser.id);
        const canDelete = comment.userId === currentUser.id 
                       || DataStore.getPostById(postId)?.userId === currentUser.id;

        return `
            <div class="comment-item" data-comment-id="${comment.id}">
                ${Utils.getAvatarHTML(user, 'sm')}
                <div class="comment-body">
                    <div class="comment-bubble">
                        <div class="comment-header">
                            <span class="comment-user-name">${user.name}</span>
                            ${user.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                            <span class="comment-time">${Utils.timeAgo(comment.createdAt)}</span>
                        </div>
                        <div class="comment-content">
                            ${Utils.highlightText(comment.content)}
                        </div>
                    </div>
                    <div class="comment-actions">
                        <button class="comment-action ${isLiked ? 'liked' : ''}" 
                                onclick="Comments.toggleLike('${postId}', '${comment.id}')">
                            ${isLiked ? '💜' : '🤍'} ${comment.likes.length || ''}
                        </button>
                        <button class="comment-action" 
                                onclick="Comments.replyTo('${postId}', '${user.username}')">
                            Reply
                        </button>
                        ${canDelete ? `
                            <button class="comment-action danger" 
                                    onclick="Comments.delete('${postId}', '${comment.id}')">
                                Delete
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    },

    // ---- Render All Comments for a Post ----
    renderCommentsList(postId) {
        const post = DataStore.getPostById(postId);
        const list = document.getElementById(`comments-list-${postId}`);
        if (!list || !post) return;

        if (post.comments.length === 0) {
            list.innerHTML = '<p class="no-comments">No comments yet. Be the first!</p>';
            return;
        }

        list.innerHTML = post.comments
            .map(c => this.renderComment(c, postId))
            .join('');
    },

    // ---- Update Comment Count Display ----
    updateCommentCount(postId) {
        const post = DataStore.getPostById(postId);
        if (!post) return;

        const postEl = document.querySelector(`[data-post-id="${postId}"]`);
        if (!postEl) return;

        const countEl = postEl.querySelector('.post-action:nth-child(2) .action-count');
        if (countEl) countEl.textContent = Utils.formatCount(post.comments.length);
    },

    // ---- Reply to Comment ----
    replyTo(postId, username) {
        const input = document.getElementById(`comment-input-${postId}`);
        if (input) {
            input.value = `@${username} `;
            input.focus();
        }
    },

    // ---- Get All Comments by User ----
    getCommentsByUser(userId) {
        const allComments = [];
        DataStore.posts.forEach(post => {
            post.comments.forEach(c => {
                if (c.userId === userId) {
                    allComments.push({ ...c, postId: post.id });
                }
            });
        });
        return allComments;
    }
};

window.Comments = Comments;