// ============================================
// data.js - Mock Data Store (Frontend Database)
// ============================================

const DataStore = {

    // ---- Current Logged In User ----
    currentUser: null,

    // ---- All Users ----
    users: [
        {
            id: 'u1',
            username: 'alexandra',
            name: 'alexa',
            email: 'alexa@vibe.com',
            password: '123456',
            avatar: null,
            cover: null,
            bio: '✨ Designer & Creator | Building beautiful things | Coffee lover ☕',
            location: 'San Francisco, CA',
            website: 'alexa.design',
            joinedDate: '2024-01-15',
            isVerified: true,
            followers: ['u2', 'u3', 'u4'],
            following: ['u2', 'u3'],
            posts: ['p1'],
            savedPosts: [],
            achievements: ['first_post', '50_followers'],
            points: 250,
            level: 3,
            mood: '😊'
        },
        {
            id: 'u2',
            username: 'alexdesign',
            name: 'Alex Rivera',
            email: 'alex@vibe.com',
            password: '123456',
            avatar: null,
            cover: null,
            bio: '🎨 UI/UX Designer | Creating digital experiences',
            location: 'New York, NY',
            website: 'alexrivera.io',
            joinedDate: '2024-02-10',
            isVerified: true,
            followers: ['u1', 'u3', 'u4', 'u5'],
            following: ['u1', 'u4'],
            posts: ['p2'],
            savedPosts: [],
            achievements: ['first_post'],
            points: 180,
            level: 2,
            mood: '🔥'
        },
        {
            id: 'u3',
            username: 'sarahcodes',
            name: 'Sarah Chen',
            email: 'sarah@vibe.com',
            password: '123456',
            avatar: null,
            cover: null,
            bio: '💻 Full Stack Developer | Open Source Enthusiast',
            location: 'Seattle, WA',
            website: 'sarahchen.dev',
            joinedDate: '2024-03-05',
            isVerified: false,
            followers: ['u1', 'u2'],
            following: ['u1', 'u2', 'u4'],
            posts: ['p3'],
            savedPosts: [],
            achievements: ['first_post'],
            points: 120,
            level: 2,
            mood: '💪'
        },
        {
            id: 'u4',
            username: 'mikephoto',
            name: 'Mike Johnson',
            email: 'mike@vibe.com',
            password: '123456',
            avatar: null,
            cover: null,
            bio: '📸 Photographer | Capturing moments',
            location: 'Los Angeles, CA',
            website: 'mikephoto.com',
            joinedDate: '2024-01-20',
            isVerified: true,
            followers: ['u1', 'u2', 'u3', 'u5'],
            following: ['u2'],
            posts: ['p4'],
            savedPosts: [],
            achievements: ['first_post', '100_likes'],
            points: 320,
            level: 4,
            mood: '😍'
        },
        {
            id: 'u5',
            username: 'emmawrites',
            name: 'Emma Wilson',
            email: 'emma@vibe.com',
            password: '123456',
            avatar: null,
            cover: null,
            bio: '✍️ Writer | Storyteller | Bookworm',
            location: 'London, UK',
            website: 'emmawilson.blog',
            joinedDate: '2024-02-28',
            isVerified: false,
            followers: ['u4'],
            following: ['u1', 'u2', 'u3', 'u4'],
            posts: [],
            savedPosts: [],
            achievements: [],
            points: 50,
            level: 1,
            mood: '🤔'
        }
    ],

    // ---- All Posts ----
    posts: [
        {
            id: 'p1',
            userId: 'u1',
            content: 'just building a small project',
            image: null,
            mood: '✨',
            location: '',
            hashtags: [],
            mentions: [],
            likes: [],
            comments: [],
            shares: 0,
            createdAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
            isPinned: false,
            isFlagged: false
        },
        {
            id: 'p2',
            userId: 'u2',
            content: 'Finished redesigning our company\'s dashboard. The new glassmorphism design looks absolutely stunning! 🎨✨ #design #ui',
            image: null,
            mood: '🔥',
            location: 'New York',
            hashtags: ['design', 'ui'],
            mentions: [],
            likes: ['u1', 'u3', 'u4'],
            comments: [
                {
                    id: 'c1',
                    userId: 'u1',
                    content: 'This looks amazing! 😍',
                    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
                    likes: ['u2']
                }
            ],
            shares: 5,
            createdAt: new Date(Date.now() - 13 * 60 * 1000).toISOString(),
            isPinned: false,
            isFlagged: false
        },
        {
            id: 'p3',
            userId: 'u3',
            content: 'Just deployed my first open-source project! 🚀 Check it out on GitHub. #coding #opensource #developer',
            image: null,
            mood: '💪',
            location: 'Seattle',
            hashtags: ['coding', 'opensource', 'developer'],
            mentions: [],
            likes: ['u1', 'u2', 'u4', 'u5'],
            comments: [],
            shares: 12,
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            isPinned: false,
            isFlagged: false
        },
        {
            id: 'p4',
            userId: 'u4',
            content: 'Golden hour magic at the beach today 🌅 Nature never fails to inspire me. #photography #goldenhour #nature',
            image: null,
            mood: '😍',
            location: 'Malibu Beach',
            hashtags: ['photography', 'goldenhour', 'nature'],
            mentions: [],
            likes: ['u1', 'u2', 'u3', 'u5'],
            comments: [
                {
                    id: 'c2',
                    userId: 'u5',
                    content: 'Absolutely breathtaking! 🌟',
                    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
                    likes: []
                }
            ],
            shares: 8,
            createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
            isPinned: false,
            isFlagged: false
        }
    ],

    // ---- Stories ----
    stories: [
        {
            id: 's1',
            userId: 'u2',
            image: null,
            content: 'Working late tonight 🌙',
            mood: '💪',
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            expiresAt: new Date(Date.now() + 22 * 60 * 60 * 1000).toISOString(),
            views: ['u1', 'u3']
        },
        {
            id: 's2',
            userId: 'u3',
            image: null,
            content: 'Coffee time ☕',
            mood: '😊',
            createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
            expiresAt: new Date(Date.now() + 20 * 60 * 60 * 1000).toISOString(),
            views: ['u1']
        },
        {
            id: 's3',
            userId: 'u4',
            image: null,
            content: 'Beautiful sunset 🌅',
            mood: '😍',
            createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
            expiresAt: new Date(Date.now() + 23 * 60 * 60 * 1000).toISOString(),
            views: []
        }
    ],

    // ---- Notifications ----
    notifications: [
        {
            id: 'n1',
            recipientId: 'u1',
            senderId: 'u2',
            type: 'like',
            postId: 'p1',
            message: 'liked your post',
            isRead: false,
            createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString()
        },
        {
            id: 'n2',
            recipientId: 'u1',
            senderId: 'u3',
            type: 'follow',
            postId: null,
            message: 'started following you',
            isRead: false,
            createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString()
        },
        {
            id: 'n3',
            recipientId: 'u1',
            senderId: 'u4',
            type: 'comment',
            postId: 'p1',
            message: 'commented on your post',
            isRead: true,
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
        }
    ],

    // ---- Chat Messages ----
    conversations: [
        {
            id: 'conv1',
            participants: ['u1', 'u2'],
            lastMessage: 'Hey, loved your design!',
            lastMessageTime: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
            unreadCount: 2,
            messages: [
                {
                    id: 'm1',
                    senderId: 'u2',
                    content: 'Hey Alexa!',
                    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
                    isRead: true
                },
                {
                    id: 'm2',
                    senderId: 'u1',
                    content: 'Hi Alex! How are you?',
                    createdAt: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
                    isRead: true
                },
                {
                    id: 'm3',
                    senderId: 'u2',
                    content: 'Hey, loved your design!',
                    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
                    isRead: false
                }
            ]
        }
    ],

    // ---- Achievements List ----
    achievementsList: [
        {
            id: 'first_post',
            name: 'First Steps',
            description: 'Created your first post',
            icon: '🎉',
            points: 10
        },
        {
            id: '50_followers',
            name: 'Rising Star',
            description: 'Got 50 followers',
            icon: '⭐',
            points: 50
        },
        {
            id: '100_likes',
            name: 'Popular',
            description: 'Received 100 likes',
            icon: '❤️',
            points: 100
        },
        {
            id: 'daily_streak',
            name: 'Consistent',
            description: '7 day posting streak',
            icon: '🔥',
            points: 70
        },
        {
            id: 'influencer',
            name: 'Influencer',
            description: '1000 followers',
            icon: '👑',
            points: 500
        },
        {
            id: 'conversation_starter',
            name: 'Conversation Starter',
            description: '50 comments on your posts',
            icon: '💬',
            points: 50
        }
    ],

    // ---- Trending Hashtags ----
    trendingHashtags: [
        { name: 'design', count: 1234 },
        { name: 'coding', count: 987 },
        { name: 'photography', count: 856 },
        { name: 'ui', count: 743 },
        { name: 'developer', count: 621 },
        { name: 'nature', count: 532 },
        { name: 'opensource', count: 421 },
        { name: 'tech', count: 398 }
    ],

    // ============================================
    // CRUD METHODS
    // ============================================

    // ---- User Methods ----
    getUserById(id) {
        return this.users.find(u => u.id === id);
    },

    getUserByUsername(username) {
        return this.users.find(u => u.username === username);
    },

    getUserByEmail(email) {
        return this.users.find(u => u.email === email);
    },

    addUser(userData) {
        const newUser = {
            id: Utils.generateId(),
            avatar: null,
            cover: null,
            bio: '',
            location: '',
            website: '',
            joinedDate: new Date().toISOString(),
            isVerified: false,
            followers: [],
            following: [],
            posts: [],
            savedPosts: [],
            achievements: [],
            points: 0,
            level: 1,
            mood: '',
            ...userData
        };
        this.users.push(newUser);
        this.save();
        return newUser;
    },

    updateUser(id, updates) {
        const user = this.getUserById(id);
        if (user) {
            Object.assign(user, updates);
            this.save();
        }
        return user;
    },

    // ---- Post Methods ----
    getPostById(id) {
        return this.posts.find(p => p.id === id);
    },

    getPostsByUserId(userId) {
        return this.posts.filter(p => p.userId === userId);
    },

    getAllPosts() {
        return [...this.posts].sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        );
    },

    getFeedPosts(userId) {
        const user = this.getUserById(userId);
        if (!user) return this.getAllPosts();

        const followingIds = [...user.following, userId];
        return this.posts
            .filter(p => followingIds.includes(p.userId))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },

    addPost(postData) {
        const newPost = {
            id: Utils.generateId(),
            image: null,
            mood: '',
            location: '',
            hashtags: [],
            mentions: [],
            likes: [],
            comments: [],
            shares: 0,
            createdAt: new Date().toISOString(),
            isPinned: false,
            isFlagged: false,
            ...postData
        };
        this.posts.unshift(newPost);

        const user = this.getUserById(postData.userId);
        if (user) user.posts.push(newPost.id);

        this.save();
        return newPost;
    },

    deletePost(id) {
        this.posts = this.posts.filter(p => p.id !== id);
        this.save();
    },

    updatePost(id, updates) {
        const post = this.getPostById(id);
        if (post) {
            Object.assign(post, updates);
            this.save();
        }
        return post;
    },

    // ---- Story Methods ----
    getActiveStories() {
        const now = new Date();
        return this.stories.filter(s => new Date(s.expiresAt) > now);
    },

    getStoriesByUserId(userId) {
        return this.getActiveStories().filter(s => s.userId === userId);
    },

    addStory(storyData) {
        const newStory = {
            id: Utils.generateId(),
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            views: [],
            ...storyData
        };
        this.stories.push(newStory);
        this.save();
        return newStory;
    },

    // ---- Notification Methods ----
    getNotificationsByUserId(userId) {
        return this.notifications
            .filter(n => n.recipientId === userId)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },

    getUnreadCount(userId) {
        return this.notifications.filter(
            n => n.recipientId === userId && !n.isRead
        ).length;
    },

    addNotification(data) {
        const newNotif = {
            id: Utils.generateId(),
            isRead: false,
            createdAt: new Date().toISOString(),
            ...data
        };
        this.notifications.unshift(newNotif);
        this.save();
        return newNotif;
    },

    markNotificationRead(id) {
        const notif = this.notifications.find(n => n.id === id);
        if (notif) {
            notif.isRead = true;
            this.save();
        }
    },

    markAllNotificationsRead(userId) {
        this.notifications
            .filter(n => n.recipientId === userId)
            .forEach(n => (n.isRead = true));
        this.save();
    },

    // ---- Conversation Methods ----
    getConversationsByUserId(userId) {
        return this.conversations.filter(c =>
            c.participants.includes(userId)
        );
    },

    getConversationById(id) {
        return this.conversations.find(c => c.id === id);
    },

    addMessage(convId, message) {
        const conv = this.getConversationById(convId);
        if (conv) {
            const newMsg = {
                id: Utils.generateId(),
                createdAt: new Date().toISOString(),
                isRead: false,
                ...message
            };
            conv.messages.push(newMsg);
            conv.lastMessage = newMsg.content;
            conv.lastMessageTime = newMsg.createdAt;
            this.save();
            return newMsg;
        }
    },

    // ---- Search Methods ----
    searchUsers(query) {
        const q = query.toLowerCase();
        return this.users.filter(u =>
            u.name.toLowerCase().includes(q) ||
            u.username.toLowerCase().includes(q)
        );
    },

    searchPosts(query) {
        const q = query.toLowerCase();
        return this.posts.filter(p =>
            p.content.toLowerCase().includes(q) ||
            p.hashtags.some(h => h.toLowerCase().includes(q))
        );
    },

    searchByHashtag(hashtag) {
        const tag = hashtag.toLowerCase().replace('#', '');
        return this.posts.filter(p =>
            p.hashtags.some(h => h.toLowerCase() === tag)
        );
    },

    // ============================================
    // LOCAL STORAGE PERSISTENCE
    // ============================================

    save() {
        Utils.storage.set('vibe_users', this.users);
        Utils.storage.set('vibe_posts', this.posts);
        Utils.storage.set('vibe_stories', this.stories);
        Utils.storage.set('vibe_notifications', this.notifications);
        Utils.storage.set('vibe_conversations', this.conversations);
        Utils.storage.set('vibe_currentUser', this.currentUser);
    },

    load() {
        const savedUsers = Utils.storage.get('vibe_users');
        const savedPosts = Utils.storage.get('vibe_posts');
        const savedStories = Utils.storage.get('vibe_stories');
        const savedNotifs = Utils.storage.get('vibe_notifications');
        const savedConvs = Utils.storage.get('vibe_conversations');
        const savedCurrent = Utils.storage.get('vibe_currentUser');

        if (savedUsers) this.users = savedUsers;
        if (savedPosts) this.posts = savedPosts;
        if (savedStories) this.stories = savedStories;
        if (savedNotifs) this.notifications = savedNotifs;
        if (savedConvs) this.conversations = savedConvs;
        if (savedCurrent) this.currentUser = savedCurrent;
    },

    reset() {
        Utils.storage.clear();
        location.reload();
    },

    // ---- Initialize ----
    init() {
        this.load();
        if (!this.currentUser) {
            this.currentUser = this.users[0]; // Default to alexa
            this.save();
        }
    }
};

// ---- Initialize on Load ----
window.DataStore = DataStore;
DataStore.init();