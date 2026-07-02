// ============================================
// search.js - Search & Discover Functionality
// ============================================

const Search = {

    currentFilter: 'all', // all, users, posts, hashtags
    searchHistory: [],

    // ---- Initialize ----
    init() {
        this.searchHistory = Utils.storage.get('vibe_search_history', []);
        this.setupSearchBar();

        if (window.location.pathname.includes('discover.html')) {
            this.renderDiscoverPage();
        }
    },

    // ---- Setup Search Bar ----
    setupSearchBar() {
        const searchInputs = document.querySelectorAll('.search-input, #search-input, .global-search');

        searchInputs.forEach(input => {
            // Debounced search on type
            const debouncedSearch = Utils.debounce((value) => {
                if (value.length >= 2) this.search(value);
                else this.clearResults();
            }, 300);

            input.addEventListener('input', (e) => debouncedSearch(e.target.value));

            // Enter to navigate to discover page
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.addToHistory(e.target.value);
                    window.location.href = `discover.html?q=${encodeURIComponent(e.target.value)}`;
                }
            });
        });

        // Check URL for query
        const urlParams = new URLSearchParams(window.location.search);
        const q = urlParams.get('q');
        if (q) {
            const input = document.querySelector('.search-input, #search-input');
            if (input) input.value = q;
            this.search(q);
        }
    },

    // ---- Perform Search ----
    search(query) {
        if (!query || query.trim().length < 1) return;

        const results = {
            users: DataStore.searchUsers(query),
            posts: DataStore.searchPosts(query),
            hashtags: this.searchHashtags(query)
        };

        this.renderResults(results, query);
        Utils.events.emit('searchPerformed', { query, results });
    },

    // ---- Search Hashtags ----
    searchHashtags(query) {
        const q = query.toLowerCase().replace('#', '');
        return DataStore.trendingHashtags.filter(h =>
            h.name.toLowerCase().includes(q)
        );
    },

    // ---- Search by Hashtag ----
    searchHashtag(hashtag) {
        const tag = hashtag.replace('#', '');
        window.location.href = `discover.html?q=%23${tag}`;
    },

    // ---- Render Search Results ----
    renderResults(results, query) {
        const container = document.getElementById('search-results') 
                       || document.querySelector('.search-results-container');
        if (!container) return;

        const totalResults = results.users.length + results.posts.length + results.hashtags.length;

        if (totalResults === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🔍</div>
                    <h3>No results found</h3>
                    <p>Try different keywords for "${Utils.sanitizeHTML(query)}"</p>
                </div>
            `;
            return;
        }

        let html = `
            <div class="search-tabs">
                <button class="search-tab ${this.currentFilter === 'all' ? 'active' : ''}" 
                        onclick="Search.setFilter('all')">All (${totalResults})</button>
                <button class="search-tab ${this.currentFilter === 'users' ? 'active' : ''}" 
                        onclick="Search.setFilter('users')">People (${results.users.length})</button>
                <button class="search-tab ${this.currentFilter === 'posts' ? 'active' : ''}" 
                        onclick="Search.setFilter('posts')">Posts (${results.posts.length})</button>
                <button class="search-tab ${this.currentFilter === 'hashtags' ? 'active' : ''}" 
                        onclick="Search.setFilter('hashtags')">Tags (${results.hashtags.length})</button>
            </div>
            <div class="search-results-content">
        `;

        // Users Section
        if ((this.currentFilter === 'all' || this.currentFilter === 'users') && results.users.length > 0) {
            html += `
                <section class="results-section">
                    <h3 class="section-title">👤 People</h3>
                    <div class="users-grid">
                        ${results.users.slice(0, this.currentFilter === 'users' ? 50 : 5)
                            .map(u => Follow.renderUserItem(u)).join('')}
                    </div>
                </section>
            `;
        }

        // Hashtags Section
        if ((this.currentFilter === 'all' || this.currentFilter === 'hashtags') && results.hashtags.length > 0) {
            html += `
                <section class="results-section">
                    <h3 class="section-title"># Hashtags</h3>
                    <div class="hashtags-list">
                        ${results.hashtags.map(h => `
                            <div class="hashtag-item" onclick="Search.searchHashtag('${h.name}')">
                                <div class="hashtag-icon">#</div>
                                <div class="hashtag-info">
                                    <div class="hashtag-name">#${h.name}</div>
                                    <div class="hashtag-count">${Utils.formatCount(h.count)} posts</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </section>
            `;
        }

        // Posts Section
        if ((this.currentFilter === 'all' || this.currentFilter === 'posts') && results.posts.length > 0) {
            html += `
                <section class="results-section">
                    <h3 class="section-title">📝 Posts</h3>
                    <div class="posts-list">
                        ${results.posts.slice(0, this.currentFilter === 'posts' ? 50 : 5)
                            .map(p => Posts.renderPost(p)).join('')}
                    </div>
                </section>
            `;
        }

        html += '</div>';
        container.innerHTML = html;
    },

    // ---- Set Filter ----
    setFilter(filter) {
        this.currentFilter = filter;
        const input = document.querySelector('.search-input, #search-input');
        if (input && input.value) this.search(input.value);
    },

    // ---- Clear Results ----
    clearResults() {
        const container = document.getElementById('search-results');
        if (container) container.innerHTML = '';
    },

    // ---- Add to Search History ----
    addToHistory(query) {
        if (!query.trim()) return;

        this.searchHistory = this.searchHistory.filter(q => q !== query);
        this.searchHistory.unshift(query);
        this.searchHistory = this.searchHistory.slice(0, 10);

        Utils.storage.set('vibe_search_history', this.searchHistory);
    },

    // ---- Clear History ----
    clearHistory() {
        this.searchHistory = [];
        Utils.storage.remove('vibe_search_history');
        Utils.showToast('Search history cleared', 'success');
    },

    // ---- Render Discover Page ----
    renderDiscoverPage() {
        const container = document.querySelector('.discover-content, #discover-container');
        if (!container) return;

        const urlParams = new URLSearchParams(window.location.search);
        const query = urlParams.get('q');

        if (query) {
            this.search(query);
            return;
        }

        // Show default discover content
        container.innerHTML = `
            <section class="discover-section">
                <h2 class="section-title">🔥 Trending Hashtags</h2>
                <div class="trending-grid">
                    ${DataStore.trendingHashtags.map((h, i) => `
                        <div class="trending-item" onclick="Search.searchHashtag('${h.name}')">
                            <span class="trending-rank">${i + 1}</span>
                            <div class="trending-info">
                                <div class="trending-tag">#${h.name}</div>
                                <div class="trending-count">${Utils.formatCount(h.count)} posts</div>
                            </div>
                            <span class="trending-arrow">→</span>
                        </div>
                    `).join('')}
                </div>
            </section>

            <section class="discover-section">
                <h2 class="section-title">✨ Suggested Users</h2>
                <div class="suggested-users-grid" id="suggested-users-grid"></div>
            </section>

            <section class="discover-section">
                <h2 class="section-title">🚀 Popular Posts</h2>
                <div class="popular-posts" id="popular-posts"></div>
            </section>
        `;

        // Render suggested users
        const suggestedContainer = document.getElementById('suggested-users-grid');
        if (suggestedContainer) {
            const suggestions = Follow.getSuggestions(8);
            suggestedContainer.innerHTML = suggestions.map(u => Follow.renderUserItem(u)).join('');
        }

        // Render popular posts
        const popularContainer = document.getElementById('popular-posts');
        if (popularContainer) {
            const popular = DataStore.getAllPosts()
                .map(p => ({ ...p, score: p.likes.length + p.comments.length * 2 }))
                .sort((a, b) => b.score - a.score)
                .slice(0, 5);
            popularContainer.innerHTML = popular.map(p => Posts.renderPost(p)).join('');
        }
    }
};

window.Search = Search;

document.addEventListener('DOMContentLoaded', () => Search.init());