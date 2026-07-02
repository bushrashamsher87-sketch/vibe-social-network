// ============================================
// api.js - Django Backend Integration
// ============================================

const API = {

    BASE_URL: 'http://127.0.0.1:8000/api',

    // ----- HELPER -----
    async request(endpoint, method = 'GET', data = null) {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
            }
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        try {
            const res = await fetch(`${this.BASE_URL}${endpoint}`, options);
            return await res.json();
        } catch (err) {
            console.error('API Error:', err);
            return { error: 'Connection failed. Is backend running?' };
        }
    },

    // ----- AUTH -----

    async register(userData) {
        const data = await this.request('/register/', 'POST', userData);
        if (data.user) {
            localStorage.setItem('vibe_user', JSON.stringify(data.user));
        }
        return data;
    },

    async login(email, password) {
        const data = await this.request('/login/', 'POST', { email, password });
        if (data.user) {
            localStorage.setItem('vibe_user', JSON.stringify(data.user));
        }
        return data;
    },

    logout() {
        localStorage.removeItem('vibe_user');
        window.location.href = 'login.html';
    },

    getCurrentUser() {
        const user = localStorage.getItem('vibe_user');
        return user ? JSON.parse(user) : null;
    },

    // ----- USERS -----

    async getUsers() {
        return await this.request('/users/');
    },

    async getUser(userId) {
        return await this.request(`/users/${userId}/`);
    },

    async updateUser(userId, updates) {
        return await this.request(`/users/${userId}/update/`, 'PUT', updates);
    },

    async followUser(targetId, followerId) {
        return await this.request(`/users/${targetId}/follow/`, 'POST', {
            follower_id: followerId
        });
    },

    async unfollowUser(targetId, followerId) {
        return await this.request(`/users/${targetId}/unfollow/`, 'POST', {
            follower_id: followerId
        });
    },

    // ----- POSTS -----

    async getPosts() {
        return await this.request('/posts/');
    },

    async createPost(postData) {
        return await this.request('/posts/create/', 'POST', postData);
    },

    async getPost(postId) {
        return await this.request(`/posts/${postId}/`);
    },

    async deletePost(postId) {
        return await this.request(`/posts/${postId}/delete/`, 'DELETE');
    },

    async likePost(postId, userId) {
        return await this.request(`/posts/${postId}/like/`, 'POST', {
            user_id: userId
        });
    },

    // ----- COMMENTS -----

    async getComments(postId) {
        return await this.request(`/posts/${postId}/comments/`);
    },

    async addComment(postId, userId, content) {
        return await this.request(`/posts/${postId}/comments/add/`, 'POST', {
            user_id: userId,
            content
        });
    },

    async deleteComment(commentId) {
        return await this.request(`/comments/${commentId}/delete/`, 'DELETE');
    },

    // ----- NOTIFICATIONS -----

    async getNotifications(userId) {
        return await this.request(`/notifications/${userId}/`);
    },

    async markNotificationRead(notifId) {
        return await this.request(`/notifications/${notifId}/read/`, 'POST');
    },

    async markAllNotificationsRead(userId) {
        return await this.request(`/notifications/${userId}/read-all/`, 'POST');
    }
};

window.API = API;
console.log('✅ Django API loaded:', API.BASE_URL);