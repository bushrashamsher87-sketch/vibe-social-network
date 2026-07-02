// ============================================
// infinite-scroll.js - Infinite Scroll System
// ============================================

const InfiniteScroll = {

    isLoading: false,
    hasMore: true,
    currentPage: 1,
    itemsPerPage: 10,
    threshold: 500, // pixels from bottom

    // ---- Initialize ----
    init() {
        this.setupScrollListener();
    },

    // ---- Setup Scroll Listener ----
    setupScrollListener() {
        const throttledHandler = Utils.throttle(() => this.handleScroll(), 200);
        window.addEventListener('scroll', throttledHandler);
    },

    // ---- Handle Scroll Event ----
    handleScroll() {
        if (this.isLoading || !this.hasMore) return;

        const scrollPos = window.innerHeight + window.scrollY;
        const docHeight = document.body.offsetHeight;

        if (scrollPos >= docHeight - this.threshold) {
            this.loadMore();
        }
    },

    // ---- Load More Posts ----
    loadMore() {
        this.isLoading = true;
        this.showLoader();

        // Simulate API delay
        setTimeout(() => {
            const allPosts = Feed.getFilteredPosts();
            const start = this.currentPage * this.itemsPerPage;
            const end = start + this.itemsPerPage;
            const newPosts = allPosts.slice(start, end);

            if (newPosts.length === 0) {
                this.hasMore = false;
                this.showEndMessage();
            } else {
                this.appendPosts(newPosts);
                this.currentPage++;
            }

            this.isLoading = false;
            this.hideLoader();
        }, 800);
    },

    // ---- Append Posts to Feed ----
    appendPosts(posts) {
        const container = document.getElementById('feed-container') 
                       || document.querySelector('.feed-posts');
        if (!container) return;

        const html = posts.map(p => Posts.renderPost(p)).join('');
        container.insertAdjacentHTML('beforeend', html);
    },

    // ---- Show Loader ----
    showLoader() {
        let loader = document.getElementById('infinite-loader');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'infinite-loader';
            loader.className = 'infinite-loader';
            loader.innerHTML = `
                <div class="loader-spinner"></div>
                <p>Loading more posts...</p>
            `;
            const container = document.getElementById('feed-container') 
                           || document.querySelector('.feed-posts');
            if (container) container.parentElement.appendChild(loader);

            // Inject CSS
            if (!document.getElementById('loader-style')) {
                const style = document.createElement('style');
                style.id = 'loader-style';
                style.textContent = `
                    .infinite-loader {
                        text-align: center;
                        padding: 20px;
                        color: #999;
                    }
                    .loader-spinner {
                        width: 40px;
                        height: 40px;
                        border: 3px solid #f3f3f3;
                        border-top: 3px solid #667eea;
                        border-radius: 50%;
                        animation: spin 1s linear infinite;
                        margin: 0 auto 10px;
                    }
                    @keyframes spin {
                        to { transform: rotate(360deg); }
                    }
                `;
                document.head.appendChild(style);
            }
        }
        loader.style.display = 'block';
    },

    // ---- Hide Loader ----
    hideLoader() {
        const loader = document.getElementById('infinite-loader');
        if (loader) loader.style.display = 'none';
    },

    // ---- Show End Message ----
    showEndMessage() {
        const loader = document.getElementById('infinite-loader');
        if (loader) {
            loader.innerHTML = `
                <div class="end-message">
                    <span class="end-icon">🎉</span>
                    <p>You're all caught up!</p>
                </div>
            `;
        }
    },

    // ---- Reset ----
    reset() {
        this.currentPage = 1;
        this.hasMore = true;
        this.isLoading = false;
        const loader = document.getElementById('infinite-loader');
        if (loader) loader.remove();
    }
};

window.InfiniteScroll = InfiniteScroll;

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('.feed-container, #feed-container, .feed-posts')) {
        InfiniteScroll.init();
    }
});