// ============================================
// hashtags.js - Hashtag System
// ============================================

const Hashtags = {

    // ---- Extract Hashtags from Text ----
    extract(text) {
        const regex = /#(\w+)/g;
        const matches = text.match(regex) || [];
        return [...new Set(matches.map(tag => tag.slice(1).toLowerCase()))];
    },

    // ---- Get All Hashtags with Counts ----
    getAllWithCounts() {
        const counts = {};
        DataStore.posts.forEach(post => {
            post.hashtags.forEach(tag => {
                counts[tag] = (counts[tag] || 0) + 1;
            });
        });
        return Object.entries(counts)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
    },

    // ---- Get Trending Hashtags ----
    getTrending(timeframe = 'week', limit = 10) {
        const now = new Date();
        let cutoff;

        switch (timeframe) {
            case 'day':
                cutoff = new Date(now - 24 * 60 * 60 * 1000);
                break;
            case 'week':
                cutoff = new Date(now - 7 * 24 * 60 * 60 * 1000);
                break;
            case 'month':
                cutoff = new Date(now - 30 * 24 * 60 * 60 * 1000);
                break;
            default:
                cutoff = new Date(0);
        }

        const counts = {};
        DataStore.posts
            .filter(p => new Date(p.createdAt) >= cutoff)
            .forEach(post => {
                post.hashtags.forEach(tag => {
                    counts[tag] = (counts[tag] || 0) + 1;
                });
            });

        return Object.entries(counts)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, limit);
    },

    // ---- Get Posts by Hashtag ----
    getPosts(tag) {
        const cleanTag = tag.replace('#', '').toLowerCase();
        return DataStore.posts
            .filter(p => p.hashtags.some(h => h.toLowerCase() === cleanTag))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },

    // ---- Render Hashtag Page ----
    renderHashtagPage(tag) {
        const posts = this.getPosts(tag);
        const cleanTag = tag.replace('#', '');

        return `
            <div class="hashtag-page">
                <div class="hashtag-page-header">
                    <div class="hashtag-icon-large">#</div>
                    <h1 class="hashtag-page-title">#${cleanTag}</h1>
                    <p class="hashtag-page-count">${posts.length} ${posts.length === 1 ? 'post' : 'posts'}</p>
                </div>
                <div class="hashtag-posts">
                    ${posts.length === 0
                        ? '<div class="empty-state"><div class="empty-icon">📭</div><p>No posts with this hashtag yet</p></div>'
                        : posts.map(p => Posts.renderPost(p)).join('')
                    }
                </div>
            </div>
        `;
    },

    // ---- Render Trending Widget ----
    renderTrendingWidget(containerId, limit = 5) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const trending = this.getTrending('week', limit);

        if (trending.length === 0) {
            container.innerHTML = '<p class="empty-text">No trending hashtags yet</p>';
            return;
        }

        container.innerHTML = `
            <h3 class="widget-title">🔥 Trending</h3>
            <div class="trending-list">
                ${trending.map((h, i) => `
                    <div class="trending-item-sm" onclick="Search.searchHashtag('${h.name}')">
                        <span class="trending-rank">${i + 1}</span>
                        <div class="trending-info">
                            <div class="trending-tag">#${h.name}</div>
                            <div class="trending-count">${Utils.formatCount(h.count)} posts</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    },

    // ---- Suggest Hashtags (Autocomplete) ----
    suggest(query, limit = 5) {
        const q = query.toLowerCase().replace('#', '');
        if (!q) return [];

        return this.getAllWithCounts()
            .filter(h => h.name.startsWith(q))
            .slice(0, limit);
    },

    // ---- Setup Hashtag Autocomplete ----
    setupAutocomplete(inputElement) {
        if (!inputElement) return;

        let dropdown = null;

        inputElement.addEventListener('input', (e) => {
            const value = e.target.value;
            const cursorPos = e.target.selectionStart;
            const textBeforeCursor = value.substring(0, cursorPos);
            const match = textBeforeCursor.match(/#(\w*)$/);

            if (match) {
                const query = match[1];
                const suggestions = this.suggest(query, 5);

                if (suggestions.length > 0) {
                    this.showAutocomplete(inputElement, suggestions, (selected) => {
                        const before = value.substring(0, cursorPos - match[0].length);
                        const after = value.substring(cursorPos);
                        inputElement.value = before + '#' + selected.name + ' ' + after;
                        inputElement.focus();
                        this.hideAutocomplete();
                    });
                } else {
                    this.hideAutocomplete();
                }
            } else {
                this.hideAutocomplete();
            }
        });

        inputElement.addEventListener('blur', () => {
            setTimeout(() => this.hideAutocomplete(), 200);
        });
    },

    // ---- Show Autocomplete ----
    showAutocomplete(input, suggestions, onSelect) {
        this.hideAutocomplete();

        const rect = input.getBoundingClientRect();
        const dropdown = document.createElement('div');
        dropdown.id = 'hashtag-autocomplete';
        dropdown.className = 'hashtag-autocomplete';
        dropdown.style.cssText = `
            position: absolute;
            top: ${rect.bottom + window.scrollY}px;
            left: ${rect.left + window.scrollX}px;
            width: ${rect.width}px;
            background: white;
            border: 1px solid #e0e0e0;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            z-index: 1000;
            max-height: 200px;
            overflow-y: auto;
        `;

        dropdown.innerHTML = suggestions.map(s => `
            <div class="autocomplete-item" style="padding: 10px; cursor: pointer; display: flex; justify-content: space-between;">
                <span>#${s.name}</span>
                <span style="color: #999; font-size: 12px;">${s.count} posts</span>
            </div>
        `).join('');

        dropdown.querySelectorAll('.autocomplete-item').forEach((item, idx) => {
            item.addEventListener('mousedown', (e) => {
                e.preventDefault();
                onSelect(suggestions[idx]);
            });
            item.addEventListener('mouseenter', () => {
                item.style.background = '#f0f0f0';
            });
            item.addEventListener('mouseleave', () => {
                item.style.background = 'white';
            });
        });

        document.body.appendChild(dropdown);
    },

    // ---- Hide Autocomplete ----
    hideAutocomplete() {
        document.getElementById('hashtag-autocomplete')?.remove();
    },

    // ---- Initialize ----
    init() {
        // Setup autocomplete on all post inputs
        document.querySelectorAll('textarea, .post-input').forEach(input => {
            this.setupAutocomplete(input);
        });
    }
};

window.Hashtags = Hashtags;

document.addEventListener('DOMContentLoaded', () => Hashtags.init());