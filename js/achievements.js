// ============================================
// achievements.js - Gamification System
// ============================================

const Achievements = {

    // ---- Initialize ----
    init() {
        // Auto-check on user load
        if (DataStore.currentUser) {
            this.checkAllAchievements(DataStore.currentUser.id);
        }
    },

    // ---- Check All Achievements for User ----
    checkAllAchievements(userId) {
        this.checkPostAchievements(userId);
        this.checkFollowAchievements(userId);
        this.checkLikeAchievements(userId);
        this.checkCommentAchievements(userId);
    },

    // ---- Check Post Achievements ----
    checkPostAchievements(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return;

        const postCount = DataStore.getPostsByUserId(userId).length;

        // First Post
        if (postCount >= 1 && !this.hasAchievement(user, 'first_post')) {
            this.unlock(userId, 'first_post');
        }

        // Daily Streak (7 days posting)
        if (this.hasPostingStreak(userId, 7) && !this.hasAchievement(user, 'daily_streak')) {
            this.unlock(userId, 'daily_streak');
        }
    },

    // ---- Check Follow Achievements ----
    checkFollowAchievements(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return;

        const followers = user.followers.length;

        // 50 Followers
        if (followers >= 50 && !this.hasAchievement(user, '50_followers')) {
            this.unlock(userId, '50_followers');
        }

        // 1000 Followers (Influencer)
        if (followers >= 1000 && !this.hasAchievement(user, 'influencer')) {
            this.unlock(userId, 'influencer');
            // Auto-verify
            DataStore.updateUser(userId, { isVerified: true });
        }
    },

    // ---- Check Like Achievements ----
    checkLikeAchievements(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return;

        const totalLikes = DataStore.getPostsByUserId(userId)
            .reduce((sum, p) => sum + p.likes.length, 0);

        // 100 Likes
        if (totalLikes >= 100 && !this.hasAchievement(user, '100_likes')) {
            this.unlock(userId, '100_likes');
        }
    },

    // ---- Check Comment Achievements ----
    checkCommentAchievements(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return;

        const totalComments = DataStore.getPostsByUserId(userId)
            .reduce((sum, p) => sum + p.comments.length, 0);

        // 50 Comments
        if (totalComments >= 50 && !this.hasAchievement(user, 'conversation_starter')) {
            this.unlock(userId, 'conversation_starter');
        }
    },

    // ---- Has Achievement ----
    hasAchievement(user, achievementId) {
        return user.achievements.includes(achievementId);
    },

    // ---- Unlock Achievement ----
    unlock(userId, achievementId) {
        const user = DataStore.getUserById(userId);
        const achievement = DataStore.achievementsList.find(a => a.id === achievementId);

        if (!user || !achievement || user.achievements.includes(achievementId)) return;

        user.achievements.push(achievementId);
        user.points += achievement.points;
        user.level = Math.floor(user.points / 100) + 1;

        DataStore.save();

        // Show unlock animation
        this.showUnlockAnimation(achievement);

        // Send notification
        DataStore.addNotification({
            recipientId: userId,
            senderId: userId,
            type: 'achievement',
            postId: null,
            message: `unlocked "${achievement.name}" ${achievement.icon}`
        });

        Utils.events.emit('achievementUnlocked', { user, achievement });
    },

    // ---- Show Unlock Animation ----
    showUnlockAnimation(achievement) {
        const popup = document.createElement('div');
        popup.className = 'achievement-popup';
        popup.innerHTML = `
            <div class="achievement-popup-content">
                <div class="achievement-icon-big">${achievement.icon}</div>
                <div class="achievement-text">
                    <div class="achievement-title">Achievement Unlocked!</div>
                    <div class="achievement-name">${achievement.name}</div>
                    <div class="achievement-desc">${achievement.description}</div>
                    <div class="achievement-points">+${achievement.points} points</div>
                </div>
            </div>
        `;
        popup.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            padding: 20px;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            z-index: 10000;
            animation: achievementSlideIn 0.5s ease-out;
            max-width: 350px;
        `;

        document.body.appendChild(popup);

        // Inject animation CSS
        if (!document.getElementById('achievement-anim-style')) {
            const style = document.createElement('style');
            style.id = 'achievement-anim-style';
            style.textContent = `
                @keyframes achievementSlideIn {
                    from { transform: translateX(400px); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes achievementSlideOut {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(400px); opacity: 0; }
                }
                .achievement-popup-content {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                }
                .achievement-icon-big {
                    font-size: 50px;
                    animation: spin 2s linear infinite;
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .achievement-title { font-size: 12px; opacity: 0.9; text-transform: uppercase; }
                .achievement-name { font-size: 18px; font-weight: 700; margin: 4px 0; }
                .achievement-desc { font-size: 13px; opacity: 0.9; }
                .achievement-points { font-size: 14px; font-weight: 600; margin-top: 6px; }
            `;
            document.head.appendChild(style);
        }

        // Auto remove
        setTimeout(() => {
            popup.style.animation = 'achievementSlideOut 0.5s ease-in forwards';
            setTimeout(() => popup.remove(), 500);
        }, 5000);
    },

    // ---- Check Posting Streak ----
    hasPostingStreak(userId, days) {
        const posts = DataStore.getPostsByUserId(userId)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        if (posts.length < days) return false;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let i = 0; i < days; i++) {
            const checkDate = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
            const hasPost = posts.some(p => {
                const postDate = new Date(p.createdAt);
                postDate.setHours(0, 0, 0, 0);
                return postDate.getTime() === checkDate.getTime();
            });
            if (!hasPost) return false;
        }
        return true;
    },

    // ---- Get User Achievements ----
    getUserAchievements(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return [];

        return user.achievements
            .map(aid => DataStore.achievementsList.find(a => a.id === aid))
            .filter(Boolean);
    },

    // ---- Get Available (Locked) Achievements ----
    getAvailable(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return [];

        return DataStore.achievementsList.filter(a => !user.achievements.includes(a.id));
    },

    // ---- Render Achievements Page ----
    renderAll(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return '';

        const unlocked = this.getUserAchievements(userId);
        const locked = this.getAvailable(userId);

        return `
            <div class="achievements-container">
                <div class="achievements-header">
                    <h2>🏆 Achievements</h2>
                    <div class="achievements-stats">
                        <span>Level ${user.level}</span>
                        <span>${user.points} points</span>
                        <span>${unlocked.length}/${DataStore.achievementsList.length} unlocked</span>
                    </div>
                </div>

                <section class="achievements-section">
                    <h3>✨ Unlocked (${unlocked.length})</h3>
                    <div class="achievements-grid">
                        ${unlocked.length === 0 ? '<p class="empty-text">No achievements yet</p>' :
                        unlocked.map(a => `
                            <div class="achievement-card unlocked">
                                <div class="achievement-icon">${a.icon}</div>
                                <div class="achievement-info">
                                    <div class="achievement-name">${a.name}</div>
                                    <div class="achievement-desc">${a.description}</div>
                                    <div class="achievement-points">+${a.points} pts</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </section>

                <section class="achievements-section">
                    <h3>🔒 Locked (${locked.length})</h3>
                    <div class="achievements-grid">
                        ${locked.map(a => `
                            <div class="achievement-card locked">
                                <div class="achievement-icon" style="filter: grayscale(1); opacity: 0.5;">${a.icon}</div>
                                <div class="achievement-info">
                                    <div class="achievement-name">${a.name}</div>
                                    <div class="achievement-desc">${a.description}</div>
                                    <div class="achievement-points">+${a.points} pts</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </section>
            </div>
        `;
    }
};

window.Achievements = Achievements;

document.addEventListener('DOMContentLoaded', () => Achievements.init());