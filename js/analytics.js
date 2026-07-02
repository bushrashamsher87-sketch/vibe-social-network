// ============================================
// analytics.js - User Analytics Dashboard
// ============================================

const Analytics = {

    // ---- Initialize ----
    init() {
        if (window.location.pathname.includes('analytics.html')) {
            this.renderDashboard();
        }
    },

    // ---- Render Full Dashboard ----
    renderDashboard() {
        const container = document.querySelector('.analytics-container, #analytics-container');
        if (!container) return;

        const user = DataStore.currentUser;
        const stats = this.getStats(user.id);

        container.innerHTML = `
            <div class="analytics-header">
                <h1>📊 Your Analytics</h1>
                <p>Track your growth and engagement</p>
            </div>

            <div class="stats-grid">
                <div class="stat-card stat-purple">
                    <div class="stat-icon">📝</div>
                    <div class="stat-value">${stats.totalPosts}</div>
                    <div class="stat-label">Total Posts</div>
                    <div class="stat-change">+${stats.postsThisWeek} this week</div>
                </div>

                <div class="stat-card stat-pink">
                    <div class="stat-icon">💜</div>
                    <div class="stat-value">${Utils.formatCount(stats.totalLikes)}</div>
                    <div class="stat-label">Total Likes</div>
                    <div class="stat-change">+${stats.likesThisWeek} this week</div>
                </div>

                <div class="stat-card stat-blue">
                    <div class="stat-icon">💬</div>
                    <div class="stat-value">${Utils.formatCount(stats.totalComments)}</div>
                    <div class="stat-label">Comments</div>
                    <div class="stat-change">+${stats.commentsThisWeek} this week</div>
                </div>

                <div class="stat-card stat-green">
                    <div class="stat-icon">👥</div>
                    <div class="stat-value">${Utils.formatCount(stats.followers)}</div>
                    <div class="stat-label">Followers</div>
                    <div class="stat-change">+${stats.newFollowers} this week</div>
                </div>

                <div class="stat-card stat-orange">
                    <div class="stat-icon">📈</div>
                    <div class="stat-value">${stats.engagementRate}%</div>
                    <div class="stat-label">Engagement</div>
                    <div class="stat-change">Rate per post</div>
                </div>

                <div class="stat-card stat-yellow">
                    <div class="stat-icon">⭐</div>
                    <div class="stat-value">Lvl ${user.level}</div>
                    <div class="stat-label">${user.points} points</div>
                    <div class="stat-change">${user.achievements.length} achievements</div>
                </div>
            </div>

            <div class="analytics-charts">
                <div class="chart-card">
                    <h3>📅 Posts This Week</h3>
                    <div class="bar-chart" id="weekly-chart">
                        ${this.renderBarChart(stats.weeklyActivity)}
                    </div>
                </div>

                <div class="chart-card">
                    <h3>🎭 Mood Distribution</h3>
                    <div class="mood-chart">
                        ${this.renderMoodChart(stats.moodStats)}
                    </div>
                </div>
            </div>

            <div class="analytics-insights">
                <div class="insight-card">
                    <h3>🏆 Top Performing Post</h3>
                    ${stats.topPost ? Posts.renderPost(stats.topPost) : '<p>No posts yet</p>'}
                </div>

                <div class="insight-card">
                    <h3># Top Hashtags</h3>
                    <div class="hashtags-stats">
                        ${stats.topHashtags.length === 0 ? '<p>No hashtags used</p>' :
                        stats.topHashtags.map(h => `
                            <div class="hashtag-stat">
                                <span class="hashtag-name">#${h.name}</span>
                                <span class="hashtag-count">${h.count} uses</span>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="insight-card">
                    <h3>⏰ Best Posting Time</h3>
                    <div class="best-time">
                        <div class="time-value">${stats.bestTime}:00</div>
                        <div class="time-label">Most engagement happens here</div>
                    </div>
                </div>

                <div class="insight-card">
                    <h3>🎯 Engagement Score</h3>
                    <div class="engagement-meter">
                        <div class="meter-bar">
                            <div class="meter-fill" style="width: ${Math.min(stats.engagementRate, 100)}%"></div>
                        </div>
                        <div class="meter-label">
                            ${stats.engagementRate < 20 ? 'Keep posting to grow!' :
                              stats.engagementRate < 50 ? 'Good engagement! 👍' :
                              'Amazing engagement! 🔥'}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    // ---- Get Complete Stats ----
    getStats(userId) {
        const user = DataStore.getUserById(userId);
        if (!user) return null;

        const posts = DataStore.getPostsByUserId(userId);
        const totalLikes = posts.reduce((sum, p) => sum + p.likes.length, 0);
        const totalComments = posts.reduce((sum, p) => sum + p.comments.length, 0);

        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const recentPosts = posts.filter(p => new Date(p.createdAt) >= weekAgo);
        const likesThisWeek = recentPosts.reduce((sum, p) => sum + p.likes.length, 0);
        const commentsThisWeek = recentPosts.reduce((sum, p) => sum + p.comments.length, 0);

        // Engagement Rate
        const engagementRate = posts.length > 0
            ? (((totalLikes + totalComments) / posts.length) * 10).toFixed(1)
            : 0;

        // Top Post
        const topPost = posts.length > 0
            ? posts.reduce((top, p) =>
                (p.likes.length + p.comments.length * 2) > (top.likes.length + top.comments.length * 2) ? p : top
            )
            : null;

        // Top Hashtags
        const hashtagMap = {};
        posts.forEach(p => {
            p.hashtags.forEach(tag => {
                hashtagMap[tag] = (hashtagMap[tag] || 0) + 1;
            });
        });
        const topHashtags = Object.entries(hashtagMap)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

        // Mood Stats
        const moodMap = {};
        posts.forEach(p => {
            if (p.mood) moodMap[p.mood] = (moodMap[p.mood] || 0) + 1;
        });
        const moodStats = Object.entries(moodMap)
            .map(([mood, count]) => ({ mood, count }))
            .sort((a, b) => b.count - a.count);

        // Weekly Activity (last 7 days)
        const weeklyActivity = [];
        for (let i = 6; i >= 0; i--) {
            const day = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
            day.setHours(0, 0, 0, 0);
            const nextDay = new Date(day.getTime() + 24 * 60 * 60 * 1000);
            const count = posts.filter(p => {
                const d = new Date(p.createdAt);
                return d >= day && d < nextDay;
            }).length;
            weeklyActivity.push({
                day: day.toLocaleDateString('en-US', { weekday: 'short' }),
                count
            });
        }

        // Best Posting Time
        const hourMap = {};
        posts.forEach(p => {
            const hour = new Date(p.createdAt).getHours();
            const engagement = p.likes.length + p.comments.length;
            hourMap[hour] = (hourMap[hour] || 0) + engagement;
        });
        const bestTime = Object.entries(hourMap).length > 0
            ? Object.entries(hourMap).sort((a, b) => b[1] - a[1])[0][0]
            : 12;

        return {
            totalPosts: posts.length,
            postsThisWeek: recentPosts.length,
            totalLikes,
            likesThisWeek,
            totalComments,
            commentsThisWeek,
            followers: user.followers.length,
            newFollowers: 0, // Would need historical data
            engagementRate,
            topPost,
            topHashtags,
            moodStats,
            weeklyActivity,
            bestTime
        };
    },

    // ---- Render Bar Chart ----
    renderBarChart(data) {
        const max = Math.max(...data.map(d => d.count), 1);
        return data.map(d => `
            <div class="bar-item">
                <div class="bar-wrap">
                    <div class="bar" style="height: ${(d.count / max) * 100}%">
                        <span class="bar-value">${d.count}</span>
                    </div>
                </div>
                <div class="bar-label">${d.day}</div>
            </div>
        `).join('');
    },

    // ---- Render Mood Chart ----
    renderMoodChart(moodStats) {
        if (moodStats.length === 0) {
            return '<p class="empty-text">No moods tracked yet</p>';
        }

        const total = moodStats.reduce((sum, m) => sum + m.count, 0);
        return moodStats.map(m => {
            const percent = ((m.count / total) * 100).toFixed(1);
            return `
                <div class="mood-bar-item">
                    <span class="mood-emoji">${m.mood}</span>
                    <div class="mood-bar-wrap">
                        <div class="mood-bar-fill" style="width: ${percent}%"></div>
                    </div>
                    <span class="mood-percent">${percent}%</span>
                </div>
            `;
        }).join('');
    }
};

window.Analytics = Analytics;

document.addEventListener('DOMContentLoaded', () => Analytics.init());