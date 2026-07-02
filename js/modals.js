// ============================================
// modals.js - Modal Management System
// ============================================

const Modals = {

    activeModals: [],

    // ---- Open Modal ----
    open(options = {}) {
        const {
            title = '',
            content = '',
            footer = '',
            size = 'md', // sm, md, lg, xl, full
            closeOnOverlay = true,
            showClose = true,
            className = '',
            onOpen = null,
            onClose = null
        } = options;

        const modalId = Utils.generateId();

        const modal = document.createElement('div');
        modal.id = `modal-${modalId}`;
        modal.className = `modal-overlay ${className}`;
        modal.dataset.modalId = modalId;

        modal.innerHTML = `
            <div class="modal-content modal-${size}">
                ${title || showClose ? `
                    <div class="modal-header">
                        <h3 class="modal-title">${title}</h3>
                        ${showClose ? `
                            <button class="modal-close" onclick="Modals.close('${modalId}')">✕</button>
                        ` : ''}
                    </div>
                ` : ''}
                <div class="modal-body">
                    ${content}
                </div>
                ${footer ? `
                    <div class="modal-footer">
                        ${footer}
                    </div>
                ` : ''}
            </div>
        `;

        if (closeOnOverlay) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.close(modalId);
            });
        }

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';

        // Animation
        setTimeout(() => modal.classList.add('modal-show'), 10);

        this.activeModals.push({ id: modalId, onClose });

        if (onOpen) onOpen(modalId);

        return modalId;
    },

    // ---- Close Modal ----
    close(modalId) {
        const modal = document.getElementById(`modal-${modalId}`);
        if (!modal) return;

        modal.classList.remove('modal-show');
        modal.classList.add('modal-hide');

        const modalData = this.activeModals.find(m => m.id === modalId);

        setTimeout(() => {
            modal.remove();
            this.activeModals = this.activeModals.filter(m => m.id !== modalId);

            if (this.activeModals.length === 0) {
                document.body.style.overflow = '';
            }

            if (modalData?.onClose) modalData.onClose();
        }, 300);
    },

    // ---- Close All Modals ----
    closeAll() {
        this.activeModals.forEach(m => this.close(m.id));
    },

    // ---- Confirm Dialog ----
    confirm(message, onConfirm, onCancel) {
        const modalId = this.open({
            title: '⚠️ Confirm',
            content: `<p class="confirm-message">${message}</p>`,
            footer: `
                <button class="btn-secondary" onclick="Modals.handleCancel('${Utils.generateId()}')">Cancel</button>
                <button class="btn-primary btn-confirm">Confirm</button>
            `,
            size: 'sm',
            closeOnOverlay: false
        });

        const modal = document.getElementById(`modal-${modalId}`);
        modal.querySelector('.btn-confirm').onclick = () => {
            this.close(modalId);
            if (onConfirm) onConfirm();
        };
        modal.querySelector('.btn-secondary').onclick = () => {
            this.close(modalId);
            if (onCancel) onCancel();
        };
    },

    // ---- Alert Dialog ----
    alert(message, title = '📢 Alert') {
        return this.open({
            title,
            content: `<p>${message}</p>`,
            footer: `<button class="btn-primary" onclick="Modals.closeAll()">OK</button>`,
            size: 'sm'
        });
    },

    // ---- Prompt Dialog ----
    prompt(message, defaultValue = '', onSubmit) {
        const inputId = `prompt-input-${Utils.generateId()}`;
        const modalId = this.open({
            title: '✏️ Input',
            content: `
                <p>${message}</p>
                <input type="text" 
                       id="${inputId}" 
                       class="prompt-input" 
                       value="${defaultValue}"
                       style="width: 100%; padding: 10px; margin-top: 10px; border-radius: 8px; border: 1px solid #ddd;">
            `,
            footer: `
                <button class="btn-secondary btn-cancel-prompt">Cancel</button>
                <button class="btn-primary btn-submit-prompt">Submit</button>
            `,
            size: 'sm',
            onOpen: () => {
                setTimeout(() => {
                    const input = document.getElementById(inputId);
                    if (input) input.focus();
                }, 100);
            }
        });

        const modal = document.getElementById(`modal-${modalId}`);
        modal.querySelector('.btn-submit-prompt').onclick = () => {
            const value = document.getElementById(inputId).value;
            this.close(modalId);
            if (onSubmit) onSubmit(value);
        };
        modal.querySelector('.btn-cancel-prompt').onclick = () => this.close(modalId);
    },

    // ---- Create Post Modal ----
    openCreatePost() {
        const currentUser = DataStore.currentUser;

        const modalId = this.open({
            title: 'Create Post ✨',
            content: `
                <div class="create-post-modal">
                    <div class="post-user-info">
                        ${Utils.getAvatarHTML(currentUser, 'md')}
                        <div>
                            <div class="post-user-name">${currentUser.name}</div>
                            <div class="post-privacy">🌍 Public</div>
                        </div>
                    </div>
                    <textarea id="modal-post-content" 
                              class="post-textarea" 
                              placeholder="What's on your mind, ${currentUser.name.split(' ')[0]}? ✨"
                              maxlength="1000"
                              rows="5"></textarea>
                    <div id="modal-image-preview"></div>
                    <div class="post-actions-bar">
                        <button class="post-action-btn" onclick="Modals.attachImageToPost()">
                            📷 Photo
                        </button>
                        <button class="post-action-btn" onclick="Modals.pickMoodForPost()">
                            😊 Mood
                        </button>
                        <button class="post-action-btn" onclick="Modals.pickLocationForPost()">
                            📍 Location
                        </button>
                    </div>
                    <div class="char-counter">
                        <span id="modal-char-count">1000</span> characters left
                    </div>
                </div>
            `,
            footer: `
                <button class="btn-secondary" onclick="Modals.close('${Utils.generateId()}')">Cancel</button>
                <button class="btn-primary" id="modal-post-submit">Post ✨</button>
            `,
            size: 'md'
        });

        const modal = document.getElementById(`modal-${modalId}`);
        const textarea = modal.querySelector('#modal-post-content');
        const charCount = modal.querySelector('#modal-char-count');

        textarea.addEventListener('input', () => {
            charCount.textContent = 1000 - textarea.value.length;
        });

        modal.querySelector('#modal-post-submit').onclick = () => {
            const content = textarea.value.trim();
            const image = modal.dataset.image || null;
            const mood = modal.dataset.mood || '';
            const location = modal.dataset.location || '';

            const newPost = Posts.create(content, { image, mood, location });
            if (newPost) {
                this.close(modalId);
                if (typeof Feed !== 'undefined') Feed.render();
            }
        };

        modal.querySelector('.btn-secondary').onclick = () => this.close(modalId);

        textarea.focus();
    },

    // ---- Attach Image to Post Modal ----
    attachImageToPost() {
        ImageHandler.pick((base64) => {
            const modal = document.querySelector('.modal-overlay:last-child');
            if (modal) {
                modal.dataset.image = base64;
                const preview = modal.querySelector('#modal-image-preview');
                if (preview) {
                    preview.innerHTML = `
                        <div class="image-preview-wrap">
                            <img src="${base64}" class="image-preview" style="max-width:100%; max-height:300px; border-radius:12px; margin-top:10px;">
                            <button onclick="this.parentElement.parentElement.parentElement.closest('.modal-overlay').dataset.image=''; this.parentElement.remove()" 
                                    style="position:absolute; top:15px; right:5px; background:rgba(0,0,0,0.7); color:white; border:none; border-radius:50%; width:30px; height:30px; cursor:pointer;">✕</button>
                        </div>
                    `;
                }
            }
        });
    },

    // ---- Pick Mood for Post ----
    pickMoodForPost() {
        const moods = ['😊', '😢', '😍', '🔥', '💪', '🤔', '😴', '✨', '🥳', '😎'];
        const buttons = moods.map(m => 
            `<button class="mood-btn-lg" data-mood="${m}" style="font-size:30px; padding:10px; margin:5px; border:none; background:#f0f0f0; border-radius:12px; cursor:pointer;">${m}</button>`
        ).join('');

        const subModalId = this.open({
            title: 'Pick a mood',
            content: `<div style="text-align:center;">${buttons}</div>`,
            size: 'sm'
        });

        const subModal = document.getElementById(`modal-${subModalId}`);
        subModal.querySelectorAll('.mood-btn-lg').forEach(btn => {
            btn.onclick = () => {
                const mood = btn.dataset.mood;
                const parentModal = document.querySelectorAll('.modal-overlay')[0];
                if (parentModal) parentModal.dataset.mood = mood;
                Utils.showToast(`Mood: ${mood}`, 'success');
                this.close(subModalId);
            };
        });
    },

    // ---- Pick Location for Post ----
    pickLocationForPost() {
        this.prompt('Add location:', '', (location) => {
            if (location) {
                const modal = document.querySelector('.modal-overlay:last-child');
                if (modal) modal.dataset.location = location;
                Utils.showToast(`📍 ${location}`, 'success');
            }
        });
    }
};

window.Modals = Modals;

// ---- Setup ESC to Close ----
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && Modals.activeModals.length > 0) {
        const last = Modals.activeModals[Modals.activeModals.length - 1];
        Modals.close(last.id);
    }
});