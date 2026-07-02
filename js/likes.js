// ============================================
// likes.js - Like System
// ============================================

const Likes = {

    // ---- Toggle Like on Post ----
    toggle(postId) {
        const post = DataStore.getPostById(postId);
        if (!post) return;

        const currentUser = DataStore.currentUser;
        if (!currentUser) {
            Utils.showToast('Please login first', 'error');
            return;
        }

        const index = post.likes.indexOf(currentUser.id);
        let isLiked;

        if (index > -1) {
            // Unlike
            post.likes.splice(index, 1);
            isLiked = false;
        } else {
            // Like
            post.likes.push(currentUser.id);
            isLiked = true;

            // Play like sound (optional)
            this.playLikeSound();

            // Animate
            this.animateLike(postId);

            // Send notification
            if (post.userId !== currentUser.id) {
                DataStore.addNotification({
                    recipientId: post.userId,
                    senderId: currentUser.id,
                    type: 'like',
                    postId: post.id,
                    message: 'liked your post'
                });
            }

            // Achievement check
            if (typeof Achievements !== 'undefined') {
                Achievements.checkLikeAchievements(post.userId);
            }
        }

        DataStore.save();
        this.updateLikeUI(postId, isLiked);

        Utils.events.emit('likeToggled', { postId, isLiked });
        return isLiked;
    },

    // ---- Update Like UI ----
    updateLikeUI(postId, isLiked) {
        const post = DataStore.getPostById(postId);
        if (!post) return;

        const postEl = document.querySelector(`[data-post-id="${postId}"]`);
        if (!postEl) return;

        const likeBtn = postEl.querySelector('.post-action:first-child');
        if (!likeBtn) return;

        const icon = likeBtn.querySelector('.action-icon');
        const count = likeBtn.querySelector('.action-count');

        if (isLiked) {
            likeBtn.classList.add('liked');
            if (icon) icon.textContent = '💜';
        } else {
            likeBtn.classList.remove('liked');
            if (icon) icon.textContent = '🤍';
        }

        if (count) count.textContent = Utils.formatCount(post.likes.length);
    },

    // ---- Animate Like (Heart Burst) ----
    animateLike(postId) {
        const postEl = document.querySelector(`[data-post-id="${postId}"]`);
        if (!postEl) return;

        const likeBtn = postEl.querySelector('.post-action:first-child');
        if (!likeBtn) return;

        // Create burst hearts
        for (let i = 0; i < 6; i++) {
            const heart = document.createElement('span');
            heart.textContent = '💜';
            heart.className = 'heart-burst';
            heart.style.cssText = `
                position: absolute;
                font-size: 20px;
                pointer-events: none;
                animation: heartBurst 0.8s ease-out forwards;
                animation-delay: ${i * 0.05}s;
                --angle: ${i * 60}deg;
            `;
            likeBtn.style.position = 'relative';
            likeBtn.appendChild(heart);

            setTimeout(() => heart.remove(), 1000);
        }

        // Inject animation CSS if not present
        if (!document.getElementById('like-animation-style')) {
            const style = document.createElement('style');
            style.id = 'like-animation-style';
            style.textContent = `
                @keyframes heartBurst {
                    0% { 
                        transform: translate(0, 0) scale(0); 
                        opacity: 1; 
                    }
                    100% { 
                        transform: 
                            rotate(var(--angle)) 
                            translateY(-50px) 
                            scale(1.5); 
                        opacity: 0; 
                    }
                }
                .post-action.liked .action-icon {
                    animation: likeBounce 0.4s ease;
                }
                @keyframes likeBounce {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.4); }
                }
            `;
            document.head.appendChild(style);
        }
    },

    // ---- Play Like Sound ----
    playLikeSound() {
        try {
            const audio = new Audio('assets/sounds/like.mp3');
            audio.volume = 0.3;
            audio.play().catch(() => {});
        } catch (e) {
            // Silent fail
        }
    },

    // ---- Double Click to Like ----
    setupDoubleClickLike() {
        document.addEventListener('dblclick', (e) => {
            const postEl = e.target.closest('.post-card');
            if (!postEl) return;

            const postId = postEl.dataset.postId;
            if (!postId) return;

            const post = DataStore.getPostById(postId);
            if (post && !post.likes.includes(DataStore.currentUser.id)) {
                this.toggle(postId);

                // Show big heart animation
                const bigHeart = document.createElement('div');
                bigHeart.className = 'big-heart-animation';
                bigHeart.textContent = '💜';
                bigHeart.style.cssText = `
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%) scale(0);
                    font-size: 100px;
                    pointer-events: none;
                    animation: bigHeartPop 1s ease-out forwards;
                    z-index: 10;
                `;
                postEl.style.position = 'relative';
                postEl.appendChild(bigHeart);

                setTimeout(() => bigHeart.remove(), 1000);
            }
        });

        // Inject CSS
        if (!document.getElementById('big-heart-style')) {
            const style = document.createElement('style');
            style.id = 'big-heart-style';
            style.textContent = `
                @keyframes bigHeartPop {
                    0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
                    50% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
                    100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
    },

    // ---- Get Users Who Liked Post ----
    getLikers(postId) {
        const post = DataStore.getPostById(postId);
        if (!post) return [];
        return post.likes.map(uid => DataStore.getUserById(uid)).filter(Boolean);
    },

    // ---- Show Likers Modal ----
    showLikers(postId) {
        const likers = this.getLikers(postId);
        if (likers.length === 0) {
            Utils.showToast('No likes yet', 'info');
            return;
        }

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content likers-modal">
                <div class="modal-header">
                    <h3>Liked by ${likers.length} ${likers.length === 1 ? 'person' : 'people'}</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
                </div>
                <div class="modal-body">
                    ${likers.map(user => `
                        <div class="liker-item" onclick="Profile.viewProfile('${user.username}')">
                            ${Utils.getAvatarHTML(user, 'md')}
                            <div class="liker-info">
                                <div class="liker-name">
                                    ${user.name}
                                    ${user.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                                </div>
                                <div class="liker-username">@${user.username}</div>
                            </div>
                            ${user.id !== DataStore.currentUser.id ? `
                                <button class="btn-follow-sm" onclick="event.stopPropagation(); Follow.toggle('${user.id}')">
                                    ${DataStore.currentUser.following.includes(user.id) ? 'Following' : 'Follow'}
                                </button>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    },

    // ---- Initialize ----
    init() {
        this.setupDoubleClickLike();
    }
};

window.Likes = Likes;

document.addEventListener('DOMContentLoaded', () => Likes.init());