// ============================================
// chat.js - Advanced Real-Time Chat System
// ============================================

const Chat = {

    // ---- State ----
    activeChat: null,
    typingTimers: {},
    typingUsers: {},
    onlineUsers: new Set(),
    messageQueue: [],
    pollInterval: null,
    typingInterval: null,

    // ---- Settings ----
    pollFrequency: 2000, // 2 seconds
    typingTimeout: 3000, // 3 seconds

    // ---- Initialize ----
    init() {
        this.simulateOnlineStatus();
        this.startPolling();
        this.setupTypingDetection();
        this.setupMessageInput();
        this.setupEmojiPicker();
        this.setupFileUpload();
        this.loadActiveConvFromURL();
    },

    // ---- Load Conversation from URL ----
    loadActiveConvFromURL() {
        const params = new URLSearchParams(window.location.search);
        const convId = params.get('conv');
        if (convId) {
            this.openChat(convId);
        }
    },

    // ---- Start Polling ----
    startPolling() {
        this.pollInterval = setInterval(() => {
            if (this.activeChat) {
                this.refreshMessages();
            }
            this.renderConversationsList();
            this.updateOnlineStatuses();
        }, this.pollFrequency);
    },

    // ---- Stop Polling ----
    stopPolling() {
        if (this.pollInterval) clearInterval(this.pollInterval);
    },

    // ---- Simulate Online Status (Mock) ----
    simulateOnlineStatus() {
        DataStore.users.forEach(user => {
            // Random 60% online
            if (Math.random() > 0.4) {
                this.onlineUsers.add(user.id);
            }
        });

        // Add current user
        if (DataStore.currentUser) {
            this.onlineUsers.add(DataStore.currentUser.id);
        }

        // Randomly change online status
        setInterval(() => {
            DataStore.users.forEach(user => {
                if (user.id === DataStore.currentUser?.id) return;
                if (Math.random() > 0.95) {
                    if (this.onlineUsers.has(user.id)) {
                        this.onlineUsers.delete(user.id);
                    } else {
                        this.onlineUsers.add(user.id);
                    }
                }
            });
        }, 10000);
    },

    // ---- Render Conversations List ----
    renderConversationsList() {
        const container = document.getElementById('conversations-list') ||
                       document.querySelector('.conversations-list');
        if (!container) return;

        const currentUser = DataStore.currentUser;
        if (!currentUser) return;

        const conversations = DataStore.getConversationsByUserId(currentUser.id)
            .sort((a, b) => new Date(b.lastMessageTime || 0) - new Date(a.lastMessageTime || 0));

        if (conversations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">💬</div>
                    <h3>No conversations</h3>
                    <p>Start a new chat to begin!</p>
                    <button class="btn-primary" onclick="Chat.showNewChatModal()">
                        + Start New Chat
                    </button>
                </div>
            `;
            return;
        }

        let html = `
            <div class="chat-list-header">
                <h2>Messages</h2>
                <button class="btn-new-chat" onclick="Chat.showNewChatModal()">✏️</button>
            </div>
            <div class="chat-search">
                <input type="text" 
                       placeholder="Search conversations..." 
                       oninput="Chat.searchConversations(this.value)">
            </div>
        `;

        html += conversations.map(conv => {
            const otherUserId = conv.participants.find(id => id !== currentUser.id);
            const otherUser = DataStore.getUserById(otherUserId);
            if (!otherUser) return '';

            const unread = conv.messages.filter(
                m => !m.isRead && m.senderId !== currentUser.id
            ).length;

            const isActive = conv.id === this.activeChat;
            const isOnline = this.onlineUsers.has(otherUserId);
            const isTyping = this.typingUsers[conv.id] === otherUserId;

            return `
                <div class="conversation-card ${isActive ? 'active' : ''} ${unread > 0 ? 'unread' : ''}"
                     data-conv-id="${conv.id}"
                     onclick="Chat.openChat('${conv.id}')">
                    <div class="conv-avatar-wrap">
                        ${Utils.getAvatarHTML(otherUser, 'md')}
                        ${isOnline ? '<span class="online-dot"></span>' : ''}
                    </div>
                    <div class="conv-details">
                        <div class="conv-top">
                            <span class="conv-name">
                                ${otherUser.name}
                                ${otherUser.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                            </span>
                            <span class="conv-time">
                                ${conv.lastMessageTime ? Utils.timeAgo(conv.lastMessageTime) : ''}
                            </span>
                        </div>
                        <div class="conv-bottom">
                            <span class="conv-preview">
                                ${isTyping 
                                    ? '<span class="typing-indicator-text">typing...</span>'
                                    : (conv.lastMessage ? this.truncate(conv.lastMessage, 35) : 'Start a conversation')
                                }
                            </span>
                            ${unread > 0 ? `<span class="unread-badge">${unread}</span>` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    },

    // ---- Open Chat ----
    openChat(convId) {
        this.activeChat = convId;
        const conv = DataStore.getConversationById(convId);
        if (!conv) return;

        const currentUser = DataStore.currentUser;
        const otherUserId = conv.participants.find(id => id !== currentUser.id);
        const otherUser = DataStore.getUserById(otherUserId);

        // Mark all as read
        conv.messages.forEach(m => {
            if (m.senderId !== currentUser.id) m.isRead = true;
        });
        DataStore.save();

        const chatArea = document.getElementById('chat-area') ||
                       document.querySelector('.chat-area, .chat-window');
        if (!chatArea) return;

        const isOnline = this.onlineUsers.has(otherUserId);

        chatArea.innerHTML = `
            <div class="chat-conversation">
                <div class="chat-conv-header">
                    <button class="chat-back" onclick="Chat.closeChat()">←</button>
                    <div class="chat-user-block" onclick="Profile.viewProfile('${otherUser.username}')">
                        <div class="chat-avatar-wrap">
                            ${Utils.getAvatarHTML(otherUser, 'md')}
                            ${isOnline ? '<span class="online-dot"></span>' : ''}
                        </div>
                        <div class="chat-user-meta">
                            <div class="chat-user-name">
                                ${otherUser.name}
                                ${otherUser.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                            </div>
                            <div class="chat-user-status">
                                ${isOnline 
                                    ? '<span class="status-online">🟢 Online</span>'
                                    : '<span class="status-offline">Last seen recently</span>'
                                }
                            </div>
                        </div>
                    </div>
                    <div class="chat-conv-actions">
                        <button class="chat-action-icon" title="Voice Call" onclick="Chat.startCall('audio')">📞</button>
                        <button class="chat-action-icon" title="Video Call" onclick="Chat.startCall('video')">📹</button>
                        <button class="chat-action-icon" title="Info" onclick="Chat.showInfo('${convId}')">ℹ️</button>
                    </div>
                </div>

                <div class="chat-messages" id="chat-messages-area">
                    ${this.renderMessages(conv)}
                </div>

                <div class="chat-typing-indicator" id="typing-indicator" style="display:none;">
                    <div class="typing-bubble">
                        <span></span><span></span><span></span>
                    </div>
                </div>

                <div class="chat-input-area">
                    <button class="chat-input-btn" onclick="Chat.attachFile()" title="Attach">📎</button>
                    <button class="chat-input-btn" onclick="Chat.toggleEmojiPicker()" title="Emoji">😊</button>
                    <input type="text" 
                           class="chat-message-input" 
                           id="chat-message-input"
                           placeholder="Type a message..."
                           oninput="Chat.handleTyping()"
                           onkeypress="if(event.key==='Enter' && !event.shiftKey) { event.preventDefault(); Chat.sendMessage(); }">
                    <button class="chat-input-btn voice-btn" onclick="Chat.recordVoice()" title="Voice">🎤</button>
                    <button class="chat-send-btn" onclick="Chat.sendMessage()">➤</button>
                </div>
            </div>
        `;

        this.scrollToBottom();
        this.renderConversationsList();

        // Update URL
        window.history.replaceState({}, '', `messages.html?conv=${convId}`);
    },

    // ---- Render Messages ----
    renderMessages(conv) {
        const currentUser = DataStore.currentUser;

        if (conv.messages.length === 0) {
            return `
                <div class="chat-empty-conversation">
                    <div class="empty-icon">👋</div>
                    <p>Say hello to start the conversation!</p>
                </div>
            `;
        }

        // Group messages by date
        const grouped = this.groupMessagesByDate(conv.messages);
        let html = '';

        Object.keys(grouped).forEach(date => {
            html += `<div class="chat-date-separator"><span>${date}</span></div>`;

            grouped[date].forEach((msg, idx) => {
                const isOwn = msg.senderId === currentUser.id;
                const sender = DataStore.getUserById(msg.senderId);
                const prevMsg = grouped[date][idx - 1];
                const showAvatar = !isOwn && (!prevMsg || prevMsg.senderId !== msg.senderId);
                const isLastInGroup = idx === grouped[date].length - 1 ||
                                     grouped[date][idx + 1].senderId !== msg.senderId;

                html += `
                    <div class="chat-message ${isOwn ? 'own' : 'other'} ${isLastInGroup ? 'last-in-group' : ''}">
                        ${showAvatar 
                            ? Utils.getAvatarHTML(sender, 'sm') 
                            : '<div class="avatar-spacer"></div>'
                        }
                        <div class="message-content-wrap">
                            <div class="message-bubble">
                                ${this.renderMessageContent(msg)}
                            </div>
                            ${isLastInGroup ? `
                                <div class="message-meta">
                                    <span class="message-time">${this.formatTime(msg.createdAt)}</span>
                                    ${isOwn ? `<span class="message-status">${msg.isRead ? '✓✓' : '✓'}</span>` : ''}
                                </div>
                            ` : ''}
                        </div>
                        ${isOwn ? `
                            <button class="message-options-btn" onclick="Chat.showMessageOptions('${msg.id}', '${conv.id}')">⋯</button>
                        ` : ''}
                    </div>
                `;
            });
        });

        return html;
    },

    // ---- Render Message Content (handle different types) ----
    renderMessageContent(msg) {
        const content = msg.content;

        // Image message
        if (content.startsWith('📷 [Image]') && msg.image) {
            return `<img src="${msg.image}" class="message-image" onclick="ImageHandler.showFullScreen('${msg.image}')">`;
        }

        // Voice message
        if (content.startsWith('🎤 [Voice]') && msg.audio) {
            return VoiceNote.renderPlayer(msg.audio, msg.duration || 0);
        }

        // File message
        if (content.startsWith('📎 [File]')) {
            return `<div class="message-file">📎 ${msg.fileName || 'File'}</div>`;
        }

        // Reaction
        if (content.startsWith('❤️') || content.startsWith('😂') || /^[\u{1F300}-\u{1F9FF}]+$/u.test(content)) {
            return `<span class="message-emoji-large">${content}</span>`;
        }

        // Regular text with link detection
        return this.parseLinks(Utils.sanitizeHTML(content));
    },

    // ---- Parse Links ----
    parseLinks(text) {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        return text.replace(urlRegex, '<a href="$1" target="_blank" class="message-link">$1</a>');
    },

    // ---- Group Messages by Date ----
    groupMessagesByDate(messages) {
        const grouped = {};
        messages.forEach(msg => {
            const date = new Date(msg.createdAt);
            const today = new Date();
            const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

            let key;
            if (date.toDateString() === today.toDateString()) {
                key = 'Today';
            } else if (date.toDateString() === yesterday.toDateString()) {
                key = 'Yesterday';
            } else {
                key = date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
            }

            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(msg);
        });
        return grouped;
    },

    // ---- Format Time ----
    formatTime(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    },

    // ---- Send Message ----
    sendMessage() {
        const input = document.getElementById('chat-message-input');
        if (!input || !this.activeChat) return;

        const content = input.value.trim();
        if (!content) return;

        const message = DataStore.addMessage(this.activeChat, {
            senderId: DataStore.currentUser.id,
            content
        });

        input.value = '';
        this.refreshMessages();
        this.renderConversationsList();
        this.scrollToBottom();

        // Stop typing indicator
        this.stopTyping();

        // Simulate auto-reply (demo)
        this.simulateReply();
    },

    // ---- Simulate Reply (Demo) ----
    simulateReply() {
        const conv = DataStore.getConversationById(this.activeChat);
        if (!conv) return;

        const otherUserId = conv.participants.find(id => id !== DataStore.currentUser.id);

        // Show typing indicator
        setTimeout(() => {
            this.typingUsers[this.activeChat] = otherUserId;
            this.showTypingIndicator();
        }, 1000);

        // Send reply after random time
        setTimeout(() => {
            const replies = [
                'That sounds great! 😊',
                'Cool! 👍',
                'Awesome!',
                'I agree 💯',
                'Tell me more!',
                'Haha 😂',
                'Really?',
                'Sounds good!',
                'I see... 🤔',
                'Nice! ✨'
            ];
            const reply = replies[Math.floor(Math.random() * replies.length)];

            DataStore.addMessage(this.activeChat, {
                senderId: otherUserId,
                content: reply
            });

            delete this.typingUsers[this.activeChat];
            this.hideTypingIndicator();
            this.refreshMessages();
            this.renderConversationsList();
            this.scrollToBottom();
            this.playMessageSound();
        }, 3000 + Math.random() * 2000);
    },

    // ---- Refresh Messages ----
    refreshMessages() {
        const conv = DataStore.getConversationById(this.activeChat);
        const area = document.getElementById('chat-messages-area');
        if (!area || !conv) return;

        const wasAtBottom = area.scrollHeight - area.scrollTop <= area.clientHeight + 100;
        area.innerHTML = this.renderMessages(conv);
        if (wasAtBottom) this.scrollToBottom();
    },

    // ---- Scroll to Bottom ----
    scrollToBottom() {
        const area = document.getElementById('chat-messages-area');
        if (area) {
            setTimeout(() => {
                area.scrollTop = area.scrollHeight;
            }, 50);
        }
    },

    // ---- Typing Detection ----
    handleTyping() {
        if (!this.activeChat) return;

        clearTimeout(this.typingTimers[this.activeChat]);

        // Notify others (mock)
        // In real app, send via WebSocket

        this.typingTimers[this.activeChat] = setTimeout(() => {
            this.stopTyping();
        }, this.typingTimeout);
    },

    stopTyping() {
        clearTimeout(this.typingTimers[this.activeChat]);
    },

    setupTypingDetection() {
        // Already in handleTyping
    },

    // ---- Show/Hide Typing Indicator ----
    showTypingIndicator() {
        const indicator = document.getElementById('typing-indicator');
        if (indicator) indicator.style.display = 'block';
    },

    hideTypingIndicator() {
        const indicator = document.getElementById('typing-indicator');
        if (indicator) indicator.style.display = 'none';
    },

    // ---- Close Chat ----
    closeChat() {
        this.activeChat = null;
        const chatArea = document.getElementById('chat-area') ||
                       document.querySelector('.chat-area, .chat-window');
        if (chatArea) {
            chatArea.innerHTML = `
                <div class="chat-empty-state">
                    <div class="empty-icon">💬</div>
                    <h3>Select a conversation</h3>
                    <p>Choose a chat from the sidebar or start a new one</p>
                </div>
            `;
        }
        window.history.replaceState({}, '', 'messages.html');
        this.renderConversationsList();
    },

    // ---- New Chat Modal ----
    showNewChatModal() {
        const currentUser = DataStore.currentUser;
        const users = DataStore.users.filter(u => u.id !== currentUser.id);

        if (typeof Modals !== 'undefined') {
            Modals.open({
                title: 'New Message',
                content: `
                    <input type="text" 
                           class="search-input" 
                           placeholder="Search users..."
                           oninput="Chat.filterNewChatUsers(this.value)"
                           style="width:100%; padding:12px; border-radius:8px; border:1px solid #ddd; margin-bottom:15px;">
                    <div id="new-chat-users-list" style="max-height:400px; overflow-y:auto;">
                        ${users.map(u => `
                            <div class="user-item" onclick="Chat.startNewChat('${u.id}')"
                                 style="padding:10px; cursor:pointer; display:flex; align-items:center; gap:10px; border-radius:8px;"
                                 onmouseover="this.style.background='#f0f0f0'"
                                 onmouseout="this.style.background='white'">
                                ${Utils.getAvatarHTML(u, 'md')}
                                <div>
                                    <div style="font-weight:600;">${u.name} ${u.isVerified ? '✓' : ''}</div>
                                    <div style="font-size:13px; color:#999;">@${u.username}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `,
                size: 'md'
            });
        }
    },

    // ---- Filter Users in New Chat ----
    filterNewChatUsers(query) {
        const items = document.querySelectorAll('#new-chat-users-list .user-item');
        const q = query.toLowerCase();
        items.forEach(item => {
            item.style.display = item.textContent.toLowerCase().includes(q) ? 'flex' : 'none';
        });
    },

    // ---- Start New Chat ----
    startNewChat(userId) {
        const currentUser = DataStore.currentUser;

        let conv = DataStore.conversations.find(c =>
            c.participants.includes(userId) &&
            c.participants.includes(currentUser.id)
        );

        if (!conv) {
            conv = {
                id: Utils.generateId(),
                participants: [currentUser.id, userId],
                lastMessage: '',
                lastMessageTime: '',
                unreadCount: 0,
                messages: []
            };
            DataStore.conversations.push(conv);
            DataStore.save();
        }

        Modals.closeAll();
        this.openChat(conv.id);
    },

    // ---- Show Message Options ----
    showMessageOptions(msgId, convId) {
        const conv = DataStore.getConversationById(convId);
        const msg = conv?.messages.find(m => m.id === msgId);
        if (!msg) return;

        if (typeof Modals !== 'undefined') {
            Modals.open({
                title: 'Message Options',
                content: `
                    <button class="msg-option-btn" onclick="Utils.copyToClipboard('${msg.content.replace(/'/g, "\\'")}'); Modals.closeAll()">
                        📋 Copy
                    </button>
                    <button class="msg-option-btn" onclick="Chat.deleteMessage('${msgId}', '${convId}'); Modals.closeAll()">
                        🗑️ Delete
                    </button>
                    <button class="msg-option-btn" onclick="Chat.replyTo('${msgId}'); Modals.closeAll()">
                        ↩️ Reply
                    </button>
                `,
                size: 'sm'
            });
        }
    },

    // ---- Delete Message ----
    deleteMessage(msgId, convId) {
        const conv = DataStore.getConversationById(convId);
        if (!conv) return;

        conv.messages = conv.messages.filter(m => m.id !== msgId);

        // Update last message
        const last = conv.messages[conv.messages.length - 1];
        conv.lastMessage = last ? last.content : '';
        conv.lastMessageTime = last ? last.createdAt : '';

        DataStore.save();
        this.refreshMessages();
        this.renderConversationsList();
        Utils.showToast('Message deleted', 'success');
    },

    // ---- Reply To ----
    replyTo(msgId) {
        const input = document.getElementById('chat-message-input');
        if (input) {
            input.focus();
            Utils.showToast('Reply feature: type your reply', 'info');
        }
    },

    // ---- Start Call (Mock) ----
    startCall(type) {
        Utils.showToast(`${type === 'video' ? '📹 Video' : '📞 Voice'} call coming soon!`, 'info');
    },

    // ---- Show Chat Info ----
    showInfo(convId) {
        const conv = DataStore.getConversationById(convId);
        const otherUserId = conv.participants.find(id => id !== DataStore.currentUser.id);
        const otherUser = DataStore.getUserById(otherUserId);

        if (typeof Modals !== 'undefined') {
            Modals.open({
                title: 'Chat Info',
                content: `
                    <div style="text-align:center; padding:20px;">
                        ${Utils.getAvatarHTML(otherUser, 'xl')}
                        <h2 style="margin:15px 0 5px;">${otherUser.name} ${otherUser.isVerified ? '✓' : ''}</h2>
                        <p style="color:#999;">@${otherUser.username}</p>
                        <p style="margin-top:15px;">${otherUser.bio || 'No bio'}</p>
                        <div style="margin-top:20px; display:flex; gap:10px; justify-content:center;">
                            <button class="btn-primary" onclick="Profile.viewProfile('${otherUser.username}'); Modals.closeAll()">View Profile</button>
                            <button class="btn-secondary" onclick="Chat.clearChat('${convId}')">Clear Chat</button>
                        </div>
                    </div>
                `,
                size: 'sm'
            });
        }
    },

    // ---- Clear Chat ----
    clearChat(convId) {
        if (typeof Modals !== 'undefined') {
            Modals.confirm('Clear all messages in this chat?', () => {
                const conv = DataStore.getConversationById(convId);
                if (conv) {
                    conv.messages = [];
                    conv.lastMessage = '';
                    conv.lastMessageTime = '';
                    DataStore.save();
                    this.refreshMessages();
                    this.renderConversationsList();
                    Utils.showToast('Chat cleared', 'success');
                }
            });
        }
    },

    // ---- Attach File ----
    attachFile() {
        if (typeof ImageHandler === 'undefined') return;

        ImageHandler.pick((base64) => {
            DataStore.addMessage(this.activeChat, {
                senderId: DataStore.currentUser.id,
                content: '📷 [Image]',
                image: base64
            });
            this.refreshMessages();
            this.renderConversationsList();
            this.scrollToBottom();
        });
    },

    // ---- Record Voice ----
    recordVoice() {
        if (typeof VoiceNote === 'undefined') {
            Utils.showToast('Voice notes not available', 'warning');
            return;
        }

        VoiceNote.start((result) => {
            DataStore.addMessage(this.activeChat, {
                senderId: DataStore.currentUser.id,
                content: '🎤 [Voice]',
                audio: result.audio,
                duration: result.duration
            });
            this.refreshMessages();
            this.renderConversationsList();
            this.scrollToBottom();
        });
    },

    // ---- Emoji Picker ----
    toggleEmojiPicker() {
        const existing = document.getElementById('chat-emoji-picker');
        if (existing) {
            existing.remove();
            return;
        }

        const emojis = ['😊', '😂', '❤️', '👍', '🔥', '🎉', '💯', '✨', '😍', '🤔',
                       '😢', '😎', '🙏', '👏', '💪', '🚀', '⭐', '💜', '😴', '🥳'];

        const picker = document.createElement('div');
        picker.id = 'chat-emoji-picker';
        picker.className = 'emoji-picker';
        picker.style.cssText = `
            position: absolute; bottom: 70px; left: 50px;
            background: white; padding: 12px; border-radius: 12px;
            box-shadow: 0 8px 24px rgba(0,0,0,0.15);
            display: grid; grid-template-columns: repeat(5, 1fr);
            gap: 5px; z-index: 1000;
        `;

        picker.innerHTML = emojis.map(e => 
            `<button style="font-size:24px; padding:8px; border:none; background:none; cursor:pointer; border-radius:6px;"
                     onmouseover="this.style.background='#f0f0f0'"
                     onmouseout="this.style.background='none'"
                     onclick="Chat.insertEmoji('${e}')">${e}</button>`
        ).join('');

        const inputArea = document.querySelector('.chat-input-area');
        if (inputArea) {
            inputArea.style.position = 'relative';
            inputArea.appendChild(picker);
        }

        setTimeout(() => {
            document.addEventListener('click', function close(e) {
                if (!picker.contains(e.target) && !e.target.matches('[onclick*="toggleEmojiPicker"]')) {
                    picker.remove();
                    document.removeEventListener('click', close);
                }
            });
        }, 100);
    },

    setupEmojiPicker() {
        // Setup is dynamic
    },

    // ---- Insert Emoji ----
    insertEmoji(emoji) {
        const input = document.getElementById('chat-message-input');
        if (input) {
            input.value += emoji;
            input.focus();
        }
        document.getElementById('chat-emoji-picker')?.remove();
    },

    // ---- Setup File Upload ----
    setupFileUpload() {
        // Setup is dynamic
    },

    // ---- Setup Message Input ----
    setupMessageInput() {
        // Setup is dynamic
    },

    // ---- Search Conversations ----
    searchConversations(query) {
        const cards = document.querySelectorAll('.conversation-card');
        const q = query.toLowerCase();
        cards.forEach(card => {
            card.style.display = card.textContent.toLowerCase().includes(q) ? 'flex' : 'none';
        });
    },

    // ---- Update Online Statuses ----
    updateOnlineStatuses() {
        document.querySelectorAll('.online-dot').forEach(dot => {
            // Re-render dots based on current online status
        });
    },

    // ---- Play Message Sound ----
    playMessageSound() {
        try {
            const audio = new Audio('assets/sounds/notification.mp3');
            audio.volume = 0.2;
            audio.play().catch(() => {});
        } catch (e) {}
    },

    // ---- Truncate ----
    truncate(text, max) {
        return text.length > max ? text.substring(0, max) + '...' : text;
    },

    // ---- Get Total Unread ----
    getTotalUnread() {
        const currentUser = DataStore.currentUser;
        if (!currentUser) return 0;

        let total = 0;
        DataStore.conversations.forEach(conv => {
            if (conv.participants.includes(currentUser.id)) {
                total += conv.messages.filter(
                    m => !m.isRead && m.senderId !== currentUser.id
                ).length;
            }
        });
        return total;
    },

    // ---- Is User Online ----
    isOnline(userId) {
        return this.onlineUsers.has(userId);
    }
};

window.Chat = Chat;

// ---- Auto-init on messages page ----
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('messages.html')) {
        Chat.init();
        Chat.renderConversationsList();
    }
});