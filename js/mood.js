// ============================================
// mood.js - Mood/Emotion Tracker System
// ============================================

const Mood = {

    // ---- Available Moods ----
    moods: [
        { emoji: '😊', name: 'Happy', color: '#FFD93D', category: 'positive' },
        { emoji: '😍', name: 'Loved', color: '#FF6B9D', category: 'positive' },
        { emoji: '🔥', name: 'Excited', color: '#FF6B35', category: 'positive' },
        { emoji: '💪', name: 'Motivated', color: '#06D6A0', category: 'positive' },
        { emoji: '✨', name: 'Inspired', color: '#A06CD5', category: 'positive' },
        { emoji: '🥳', name: 'Celebrating', color: '#F72585', category: 'positive' },
        { emoji: '😎', name: 'Cool', color: '#4361EE', category: 'positive' },
        { emoji: '🤔', name: 'Thoughtful', color: '#7B7B7B', category: 'neutral' },
        { emoji: '😴', name: 'Tired', color: '#8E9AAF', category: 'neutral' },
        { emoji: '😢', name: 'Sad', color: '#6C757D', category: 'negative' },
        { emoji: '😡', name: 'Angry', color: '#DC3545', category: 'negative' },
        { emoji: '😰', name: 'Anxious', color: '#9B59B6', category: 'negative' }
    ],

    currentUserMood: null,

    // ---- Initialize ----
    init() {
        this.loadUserMood();
        this.setupMoodPickers();
        this.renderMoodIndicator();
    },

    // ---- Load Current User Mood ----
    loadUserMood() {
        if (DataStore.currentUser) {
            this.currentUserMood = DataStore.currentUser.mood || null;
        }
    },

    // ---- Set User Mood ----
    setUserMood(emoji) {
        const moodData = this.moods.find(m => m.emoji === emoji);
        if (!moodData) return;

        this.currentUserMood = emoji;
        DataStore.updateUser(DataStore.currentUser.id, { mood: emoji });
        DataStore.currentUser.mood = emoji;
        DataStore.save();

        Utils.showToast(`Mood set to ${emoji} ${moodData.name}`, 'success');
        this.renderMoodIndicator();
        Utils.events.emit('moodChanged', emoji);
    },

    // ---- Clear User Mood ----
    clearUserMood() {
        this.currentUserMood = null;
        DataStore.updateUser(DataStore.currentUser.id, { mood: '' });
        DataStore.currentUser.mood = '';
        DataStore.save();
        this.renderMoodIndicator();
        Utils.showToast('Mood cleared', 'info');
    },

    // ---- Open Mood Picker ----
    openPicker(callback) {
        const modal = document.createElement('div');
        modal.className = 'mood-picker-overlay';
        modal.innerHTML = `
            <div class="mood-picker-modal">
                <div class="mood-picker-header">
                    <h3>How are you feeling? 💭</h3>
                    <button class="mood-picker-close" onclick="this.closest('.mood-picker-overlay').remove()">✕</button>
                </div>
                <div class="mood-picker-body">
                    <div class="mood-category">
                        <h4>😊 Positive</h4>
                        <div class="mood-grid">
                            ${this.moods.filter(m => m.category === 'positive').map(m => `
                                <button class="mood-option" 
                                        data-mood="${m.emoji}" 
                                        style="--mood-color: ${m.color}"
                                        title="${m.name}">
                                    <span class="mood-emoji">${m.emoji}</span>
                                    <span class="mood-name">${m.name}</span>
                                </button>
                            `).join('')}
                        </div>
                    </div>

                    <div class="mood-category">
                        <h4>😐 Neutral</h4>
                        <div class="mood-grid">
                            ${this.moods.filter(m => m.category === 'neutral').map(m => `
                                <button class="mood-option" 
                                        data-mood="${m.emoji}" 
                                        style="--mood-color: ${m.color}"
                                        title="${m.name}">
                                    <span class="mood-emoji">${m.emoji}</span>
                                    <span class="mood-name">${m.name}</span>
                                </button>
                            `).join('')}
                        </div>
                    </div>

                    <div class="mood-category">
                        <h4>😔 Need Support</h4>
                        <div class="mood-grid">
                            ${this.moods.filter(m => m.category === 'negative').map(m => `
                                <button class="mood-option" 
                                        data-mood="${m.emoji}" 
                                        style="--mood-color: ${m.color}"
                                        title="${m.name}">
                                    <span class="mood-emoji">${m.emoji}</span>
                                    <span class="mood-name">${m.name}</span>
                                </button>
                            `).join('')}
                        </div>
                    </div>
                </div>
                <div class="mood-picker-footer">
                    <button class="btn-clear-mood" onclick="Mood.clearUserMood(); this.closest('.mood-picker-overlay').remove()">
                        Clear Mood
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Inject styles
        this.injectPickerStyles();

        // Setup click handlers
        modal.querySelectorAll('.mood-option').forEach(btn => {
            btn.addEventListener('click', () => {
                const emoji = btn.dataset.mood;
                if (callback) {
                    callback(emoji);
                } else {
                    this.setUserMood(emoji);
                }
                modal.remove();
            });
        });

        // Close on overlay click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // ---- Render Mood Indicator (Avatar Badge) ----
    renderMoodIndicator() {
        const indicators = document.querySelectorAll('.user-mood-indicator, #current-mood');
        indicators.forEach(indicator => {
            indicator.textContent = this.currentUserMood || '';
            indicator.style.display = this.currentUserMood ? 'inline-block' : 'none';
        });
    },

    // ---- Get Mood by Emoji ----
    getMoodData(emoji) {
        return this.moods.find(m => m.emoji === emoji);
    },

    // ---- Setup Mood Pickers (Buttons) ----
    setupMoodPickers() {
        document.querySelectorAll('.mood-picker-btn, [data-action="pick-mood"]').forEach(btn => {
            btn.addEventListener('click', () => this.openPicker());
        });
    },

    // ---- Get User's Mood Stats ----
    getUserMoodStats(userId) {
        const posts = DataStore.getPostsByUserId(userId);
        const moodCounts = {};

        posts.forEach(post => {
            if (post.mood) {
                moodCounts[post.mood] = (moodCounts[post.mood] || 0) + 1;
            }
        });

        const total = Object.values(moodCounts).reduce((sum, c) => sum + c, 0);
        const stats = Object.entries(moodCounts)
            .map(([emoji, count]) => {
                const moodData = this.getMoodData(emoji);
                return {
                    emoji,
                    count,
                    percentage: total > 0 ? ((count / total) * 100).toFixed(1) : 0,
                    name: moodData?.name || 'Unknown',
                    color: moodData?.color || '#999',
                    category: moodData?.category || 'neutral'
                };
            })
            .sort((a, b) => b.count - a.count);

        return {
            total,
            stats,
            dominant: stats[0] || null,
            positivity: this.calculatePositivity(stats)
        };
    },

    // ---- Calculate Positivity Score ----
    calculatePositivity(stats) {
        if (stats.length === 0) return 50;

        let positiveCount = 0;
        let negativeCount = 0;
        let totalCount = 0;

        stats.forEach(s => {
            totalCount += s.count;
            if (s.category === 'positive') positiveCount += s.count;
            if (s.category === 'negative') negativeCount += s.count;
        });

        if (totalCount === 0) return 50;
        return Math.round(((positiveCount - negativeCount + totalCount) / (totalCount * 2)) * 100);
    },

    // ---- Render Mood Analytics Dashboard ----
    renderAnalytics(userId) {
        const stats = this.getUserMoodStats(userId);

        if (stats.total === 0) {
            return `
                <div class="mood-analytics-empty">
                    <div class="empty-icon">📊</div>
                    <h3>No mood data yet</h3>
                    <p>Add moods to your posts to see analytics!</p>
                </div>
            `;
        }

        return `
            <div class="mood-analytics">
                <div class="mood-summary">
                    <div class="mood-summary-card">
                        <div class="summary-label">Dominant Mood</div>
                        <div class="summary-value">
                            ${stats.dominant.emoji}
                            <span class="summary-name">${stats.dominant.name}</span>
                        </div>
                    </div>
                    <div class="mood-summary-card">
                        <div class="summary-label">Positivity Score</div>
                        <div class="summary-value">
                            <div class="positivity-circle" style="--score: ${stats.positivity}">
                                ${stats.positivity}%
                            </div>
                        </div>
                    </div>
                    <div class="mood-summary-card">
                        <div class="summary-label">Total Tracked</div>
                        <div class="summary-value">${stats.total} <small>moods</small></div>
                    </div>
                </div>

                <div class="mood-breakdown">
                    <h3>📊 Mood Distribution</h3>
                    <div class="mood-bars">
                        ${stats.stats.map(s => `
                            <div class="mood-bar-row">
                                <div class="mood-bar-label">
                                    <span class="mood-bar-emoji">${s.emoji}</span>
                                    <span class="mood-bar-name">${s.name}</span>
                                </div>
                                <div class="mood-bar-track">
                                    <div class="mood-bar-fill" 
                                         style="width: ${s.percentage}%; background: ${s.color};">
                                    </div>
                                </div>
                                <span class="mood-bar-count">${s.count} (${s.percentage}%)</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    },

    // ---- Get Mood Suggestion Based on Time ----
    getSuggestion() {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) return { emoji: '😊', message: 'Good morning! How are you feeling?' };
        if (hour >= 12 && hour < 17) return { emoji: '💪', message: 'Keep that afternoon energy!' };
        if (hour >= 17 && hour < 21) return { emoji: '✨', message: 'How was your day?' };
        return { emoji: '😴', message: 'Wind down time. How do you feel?' };
    },

    // ---- Inject Picker Styles ----
    injectPickerStyles() {
        if (document.getElementById('mood-picker-styles')) return;

        const style = document.createElement('style');
        style.id = 'mood-picker-styles';
        style.textContent = `
            .mood-picker-overlay {
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0,0,0,0.6); z-index: 10000;
                display: flex; align-items: center; justify-content: center;
                animation: fadeIn 0.3s ease;
            }
            .mood-picker-modal {
                background: white; border-radius: 20px; padding: 25px;
                max-width: 500px; width: 90%; max-height: 80vh; overflow-y: auto;
                animation: slideUp 0.3s ease;
            }
            .mood-picker-header {
                display: flex; justify-content: space-between; align-items: center;
                margin-bottom: 20px; padding-bottom: 15px;
                border-bottom: 1px solid #eee;
            }
            .mood-picker-header h3 { margin: 0; font-size: 22px; }
            .mood-picker-close {
                background: #f0f0f0; border: none; width: 36px; height: 36px;
                border-radius: 50%; cursor: pointer; font-size: 16px;
            }
            .mood-category { margin-bottom: 20px; }
            .mood-category h4 {
                margin: 0 0 12px 0; font-size: 14px; color: #666;
                text-transform: uppercase; letter-spacing: 1px;
            }
            .mood-grid {
                display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;
            }
            .mood-option {
                background: #f8f9fa; border: 2px solid transparent;
                border-radius: 14px; padding: 15px 10px; cursor: pointer;
                display: flex; flex-direction: column; align-items: center;
                gap: 6px; transition: all 0.2s; position: relative;
            }
            .mood-option:hover {
                background: white; border-color: var(--mood-color);
                transform: translateY(-3px);
                box-shadow: 0 6px 16px rgba(0,0,0,0.1);
            }
            .mood-option .mood-emoji { font-size: 32px; }
            .mood-option .mood-name {
                font-size: 12px; font-weight: 600; color: #333;
            }
            .mood-picker-footer {
                margin-top: 20px; padding-top: 15px;
                border-top: 1px solid #eee; text-align: center;
            }
            .btn-clear-mood {
                background: none; border: 1px solid #ddd;
                padding: 10px 20px; border-radius: 8px; cursor: pointer;
                color: #666; font-weight: 500;
            }
            .btn-clear-mood:hover { background: #f0f0f0; }
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes slideUp {
                from { transform: translateY(30px); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
};

window.Mood = Mood;

document.addEventListener('DOMContentLoaded', () => Mood.init());