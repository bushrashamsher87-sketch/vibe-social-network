// ============================================
// image-handler.js - Image Upload & Preview
// ============================================

const ImageHandler = {

    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],

    // ---- Pick Image File ----
    pick(callback) {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file && this.validate(file)) {
                this.toBase64(file, callback);
            }
        };
        input.click();
    },

    // ---- Pick Multiple Images ----
    pickMultiple(callback) {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.multiple = true;
        input.onchange = (e) => {
            const files = Array.from(e.target.files);
            const validFiles = files.filter(f => this.validate(f));
            if (validFiles.length > 0) {
                Promise.all(validFiles.map(f => this.toBase64Promise(f)))
                    .then(results => callback(results));
            }
        };
        input.click();
    },

    // ---- Validate Image ----
    validate(file) {
        if (!this.allowedTypes.includes(file.type)) {
            Utils.showToast('Invalid file type. Use JPG, PNG, GIF, or WebP', 'error');
            return false;
        }
        if (file.size > this.maxSize) {
            Utils.showToast(`File too large. Max ${Utils.formatFileSize(this.maxSize)}`, 'error');
            return false;
        }
        return true;
    },

    // ---- Convert to Base64 (Callback) ----
    toBase64(file, callback) {
        const reader = new FileReader();
        reader.onload = (e) => callback(e.target.result);
        reader.onerror = () => {
            Utils.showToast('Failed to read file', 'error');
        };
        reader.readAsDataURL(file);
    },

    // ---- Convert to Base64 (Promise) ----
    toBase64Promise(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    // ---- Compress Image ----
    compress(base64, quality = 0.7, maxWidth = 1200) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                let { width, height } = img;
                if (width > maxWidth) {
                    height = (height * maxWidth) / width;
                    width = maxWidth;
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = base64;
        });
    },

    // ---- Show Preview ----
    showPreview(base64, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <div class="image-preview-wrap">
                <img src="${base64}" class="image-preview">
                <button class="image-remove-btn" onclick="ImageHandler.removePreview('${containerId}')">✕</button>
            </div>
        `;
    },

    // ---- Remove Preview ----
    removePreview(containerId) {
        const container = document.getElementById(containerId);
        if (container) container.innerHTML = '';
    },

    // ---- Show Full Screen ----
    showFullScreen(src) {
        const modal = document.createElement('div');
        modal.className = 'image-fullscreen-modal';
        modal.innerHTML = `
            <div class="image-fullscreen-overlay" onclick="this.parentElement.remove()">
                <img src="${src}" class="image-fullscreen">
                <button class="image-fullscreen-close">✕</button>
                <button class="image-fullscreen-download" onclick="event.stopPropagation(); ImageHandler.download('${src}')">⬇</button>
            </div>
        `;
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.95); z-index: 10000;
            display: flex; align-items: center; justify-content: center;
        `;
        document.body.appendChild(modal);
    },

    // ---- Download Image ----
    download(src, filename = 'vibe-image.jpg') {
        const a = document.createElement('a');
        a.href = src;
        a.download = filename;
        a.click();
        Utils.showToast('Image downloaded! 📥', 'success');
    },

    // ---- Get Image Dimensions ----
    getDimensions(base64) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve({ width: img.width, height: img.height });
            img.src = base64;
        });
    },

    // ---- Drag & Drop Setup ----
    setupDragDrop(elementId, callback) {
        const el = document.getElementById(elementId);
        if (!el) return;

        ['dragenter', 'dragover'].forEach(event => {
            el.addEventListener(event, (e) => {
                e.preventDefault();
                el.classList.add('drag-over');
            });
        });

        ['dragleave', 'drop'].forEach(event => {
            el.addEventListener(event, (e) => {
                e.preventDefault();
                el.classList.remove('drag-over');
            });
        });

        el.addEventListener('drop', (e) => {
            const file = e.dataTransfer.files[0];
            if (file && this.validate(file)) {
                this.toBase64(file, callback);
            }
        });
    }
};

window.ImageHandler = ImageHandler;