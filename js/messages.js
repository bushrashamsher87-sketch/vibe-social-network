// ============================================
// messages.js - Chat/Messages System
// ============================================

const Messages = {

    currentConversationId: null,
    pollInterval: null,

    // ---- Initialize ----
    init() {
        if (window.location.pathname.includes('messages.html')) {
            this.renderConversations();
            this.startPolling();
        }
    },

    // ---- Start Polling for New Messages ----
    startPolling() {
        this.pollInterval = setInterval(() => {
            if (this.currentConversationId) {
                this.renderMessages(this.currentConversationId);
            }
            this.renderConversations();
        }, 3000);
    },

    // ---- Render Conversations List ----
    renderConversations() {
        const container = document.getElementById('conversations-list') 
                       || document.querySelector('.conversations-list');
        if (!container) return;

        const currentUser = DataStore.currentUser;
        const conversations = DataStore.getConversationsByUserId(currentUser.id);

        if (conversations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">💬</div>
                    <h3>No conversations yet</h3>
                    <p>Start chatting with your friends!</p>
                    <button class="btn-primary" onclick="Messages.showNewChatModal()">
                        + New Chat
                    </button>
                </div>
            `;
            return;
        }

        // Sort by latest message
        conversations.sort((a, b) =>
            new Date(b.lastMessageTime || 0) - new Date(a.lastMessageTime || 0)
        );

        container.innerHTML = conversations.map(conv => {
            const otherUserId = conv.participants.find(id => id !== currentUser.id);
            const otherUser = DataStore.getUserById(otherUserId);
            if (!otherUser) return '';

            const unreadCount = conv.messages.filter(
                m => !m.isRead && m.senderId !== currentUser.id
            ).length;

            const isActive = conv.id === this.currentConversationId;

            return `
                <div class="conversation-item ${isActive ? 'active' : ''} ${unreadCount > 0 ? 'has-unread' : ''}" 
                     onclick="Messages.openConversation('${conv.id}')">
                    ${Utils.getAvatarHTML(otherUser, 'md')}
                    <div class="conv-info">
                        <div class="conv-header">
                            <span class="conv-name">
                                ${otherUser.name}
                                ${otherUser.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                            </span>
                            <span class="conv-time">
                                ${conv.lastMessageTime ? Utils.timeAgo(conv.lastMessageTime) : ''}
                            </span>
                        </div>
                        <div class="conv-preview">
                            ${conv.lastMessage ? this.truncate(conv.lastMessage, 40) : 'Start chatting...'}
                        </div>
                    </div>
                    ${unreadCount > 0 ? `<span class="unread-count">${unreadCount}</span>` : ''}
                </div>
            `;
        }).join('');
    },

    // ---- Open Conversation ----
    openConversation(convId) {
        this.currentConversationId = convId;
        const conv = DataStore.getConversationById(convId);
        if (!conv) return;

        const currentUser = DataStore.currentUser;
        const otherUserId = conv.participants.find(id => id !== currentUser.id);
        const otherUser = DataStore.getUserById(otherUserId);

        // Mark messages as read
        conv.messages.forEach(m => {
            if (m.senderId !== currentUser.id) m.isRead = true;
        });
        DataStore.save();

        // Render chat window
        const chatWindow = document.getElementById('chat-window') 
                        || document.querySelector('.chat-window');
        if (!chatWindow) return;

        chatWindow.innerHTML = `
            <div class="chat-header">
                <button class="chat-back-btn" onclick="Messages.closeChat()">←</button>
                ${Utils.getAvatarHTML(otherUser, 'md')}
                <div class="chat-user-info" onclick="Profile.viewProfile('${otherUser.username}')">
                    <div class="chat-user-name">
                        ${otherUser.name}
                        ${otherUser.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                    </div>
                    <div class="chat-user-status">@${otherUser.username}</div>
                </div>
                <div class="chat-actions">
                    <button class="chat-action-btn" title="Video Call">📹</button>
                    <button class="chat-action-btn" title="Voice Call">📞</button>
                    <button class="chat-action-btn" title="Info">ℹ️</button>
                </div>
            </div>

            <div class="messages-area" id="messages-area">
                ${this.renderMessagesList(conv)}
            </div>

            <div class="message-input-area">
                <button class="msg-input-btn" onclick="Messages.attachImage()">📷</button>
                <button class="msg-input-btn" onclick="Messages.pickEmoji()">😊</button>
                <input type="text" 
                       class="message-input" 
                       id="message-input"
                       placeholder="Type a message..."
                       onkeypress="if(event.key==='Enter') Messages.send()">
                <button class="msg-send-btn" onclick="Messages.send()">➤</button>
            </div>
        `;

        // Scroll to bottom
        this.scrollToBottom();
        this.renderConversations();
    },

    // ---- Render Messages List ----
    renderMessagesList(conv) {
        const currentUser = DataStore.currentUser;
        if (conv.messages.length === 0) {
            return '<div class="no-messages">Say hello! 👋</div>';
        }

        return conv.messages.map((msg, idx) => {
            const isOwn = msg.senderId === currentUser.id;
            const sender = DataStore.getUserById(msg.senderId);
            const showAvatar = !isOwn && (
                idx === 0 || 
                conv.messages[idx - 1].senderId !== msg.senderId
            );

            return `
                <div class="message ${isOwn ? 'message-own' : 'message-other'}">
                    ${showAvatar ? Utils.getAvatarHTML(sender, 'sm') : '<div class="msg-avatar-spacer"></div>'}
                    <div class="message-bubble">
                        <div class="message-content">${Utils.sanitizeHTML(msg.content)}</div>
                        <div class="message-time">
                            ${Utils.timeAgo(msg.createdAt)}
                            ${isOwn ? (msg.isRead ? ' ✓✓' : ' ✓') : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    },

    // ---- Render Messages (Refresh) ----
    renderMessages(convId) {
        const conv = DataStore.getConversationById(convId);
        const area = document.getElementById('messages-area');
        if (!area || !conv) return;

        const wasAtBottom = area.scrollHeight - area.scrollTop <= area.clientHeight + 50;
        area.innerHTML = this.renderMessagesList(conv);
        if (wasAtBottom) this.scrollToBottom();
    },

    // ---- Send Message ----
    send() {
        const input = document.getElementById('message-input');
        if (!input) return;

        const content = input.value.trim();
        if (!content) return;

        const newMsg = DataStore.addMessage(this.currentConversationId, {
            senderId: DataStore.currentUser.id,
            content
        });

        input.value = '';
        this.renderMessages(this.currentConversationId);
        this.renderConversations();
        this.scrollToBottom();
    },

    // ---- Scroll to Bottom ----
    scrollToBottom() {
        const area = document.getElementById('messages-area');
        if (area) {
            setTimeout(() => {
                area.scrollTop = area.scrollHeight;
            }, 50);
        }
    },

    // ---- Close Chat ----
    closeChat() {
        this.currentConversationId = null;
        const chatWindow = document.getElementById('chat-window') 
                        || document.querySelector('.chat-window');
        if (chatWindow) {
            chatWindow.innerHTML = `
                <div class="chat-empty-state">
                    <div class="empty-icon">💬</div>
                    <h3>Select a conversation</h3>
                    <p>Choose from your existing chats or start a new one</p>
                </div>
            `;
        }
        this.renderConversations();
    },

    // ---- Show New Chat Modal ----
    showNewChatModal() {
        const currentUser = DataStore.currentUser;
        const users = DataStore.users.filter(u => u.id !== currentUser.id);

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>New Message</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
                </div>
                <div class="modal-body">
                    <input type="text" 
                           class="search-input" 
                           placeholder="Search users..."
                           oninput="Messages.filterUsers(this.value)">
                    <div class="users-list" id="new-chat-users-list">
                        ${users.map(u => `
                            <div class="user-item" onclick="Messages.startChat('${u.id}')">
                                ${Utils.getAvatarHTML(u, 'md')}
                                <div class="user-info">
                                    <div class="user-name">
                                        ${u.name}
                                        ${u.isVerified ? '<span class="verified-badge">✓</span>' : ''}
                                    </div>
                                    <div class="user-username">@${u.username}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    },

    // ---- Filter Users in New Chat ----
    filterUsers(query) {
        const items = document.querySelectorAll('#new-chat-users-list .user-item');
        const q = query.toLowerCase();
        items.forEach(item => {
            const text = item.textContent.toLowerCase();
            item.style.display = text.includes(q) ? 'flex' : 'none';
        });
    },

    // ---- Start New Chat ----
    startChat(userId) {
        const currentUser = DataStore.currentUser;

        // Check if conversation exists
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

        document.querySelector('.modal-overlay')?.remove();
        this.openConversation(conv.id);
    },

    // ---- Attach Image ----
    attachImage() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file && Utils.validateImage(file)) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    DataStore.addMessage(this.currentConversationId, {
                        senderId: DataStore.currentUser.id,
                        content: `📷 [Image]`
                    });
                    this.renderMessages(this.currentConversationId);
                };
                reader.readAsDataURL(file);
            }
        };
        input.click();
    },

    // ---- Pick Emoji ----
    pickEmoji() {
        const emojis = ['😊', '😂', '❤️', '👍', '🔥', '🎉', '💯', '✨', '😍', '🤔'];
        const emoji = prompt(`Pick emoji: ${emojis.join(' ')}`);
        const input = document.getElementById('message-input');
        if (emoji && input) {
            input.value += emoji;
            input.focus();
        }
    },

    // ---- Truncate Text ----
    truncate(text, maxLength) {
        return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
    },

    // ---- Get Unread Total ----
    getTotalUnread() {
        const currentUser = DataStore.currentUser;
        let total = 0;
        DataStore.conversations.forEach(conv => {
            if (conv.participants.includes(currentUser.id)) {
                total += conv.messages.filter(
                    m => !m.isRead && m.senderId !== currentUser.id
                ).length;
            }
        });
        return total;
    }
};

window.Messages = Messages;

document.addEventListener('DOMContentLoaded', () => Messages.init());