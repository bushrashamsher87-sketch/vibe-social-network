// ============================================
// voice-note.js - Voice Recording for Comments
// ============================================

const VoiceNote = {

    mediaRecorder: null,
    audioChunks: [],
    stream: null,
    isRecording: false,
    startTime: null,
    maxDuration: 60000, // 60 seconds

    // ---- Check Browser Support ----
    isSupported() {
        return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    },

    // ---- Start Recording ----
    async start(onComplete) {
        if (!this.isSupported()) {
            Utils.showToast('Voice recording not supported in this browser', 'error');
            return;
        }

        try {
            this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(this.stream);
            this.audioChunks = [];
            this.isRecording = true;
            this.startTime = Date.now();

            this.mediaRecorder.ondataavailable = (e) => {
                this.audioChunks.push(e.data);
            };

            this.mediaRecorder.onstop = () => {
                const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
                const reader = new FileReader();
                reader.onloadend = () => {
                    const duration = Math.floor((Date.now() - this.startTime) / 1000);
                    if (onComplete) onComplete({
                        audio: reader.result,
                        duration,
                        blob: audioBlob
                    });
                };
                reader.readAsDataURL(audioBlob);

                // Stop all tracks
                this.stream.getTracks().forEach(track => track.stop());
                this.stream = null;
            };

            this.mediaRecorder.start();
            this.showRecordingUI();

            // Auto-stop after max duration
            setTimeout(() => {
                if (this.isRecording) this.stop();
            }, this.maxDuration);

            Utils.showToast('🎙️ Recording started...', 'info');

        } catch (err) {
            Utils.showToast('Microphone access denied', 'error');
            console.error('Recording error:', err);
        }
    },

    // ---- Stop Recording ----
    stop() {
        if (!this.isRecording || !this.mediaRecorder) return;

        this.mediaRecorder.stop();
        this.isRecording = false;
        this.hideRecordingUI();

        Utils.showToast('Recording saved! 🎵', 'success');
    },

    // ---- Cancel Recording ----
    cancel() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            this.audioChunks = [];
            this.isRecording = false;

            if (this.stream) {
                this.stream.getTracks().forEach(track => track.stop());
            }

            this.hideRecordingUI();
            Utils.showToast('Recording cancelled', 'info');
        }
    },

    // ---- Show Recording UI ----
    showRecordingUI() {
        const ui = document.createElement('div');
        ui.id = 'voice-recording-ui';
        ui.className = 'voice-recording-overlay';
        ui.innerHTML = `
            <div class="voice-recording-panel">
                <div class="recording-indicator">
                    <span class="recording-dot"></span>
                    <span class="recording-text">Recording...</span>
                </div>
                <div class="recording-timer" id="recording-timer">00:00</div>
                <div class="recording-waveform">
                    ${[...Array(20)].map(() => '<span class="wave-bar"></span>').join('')}
                </div>
                <div class="recording-actions">
                    <button class="btn-cancel-recording" onclick="VoiceNote.cancel()">
                        ✕ Cancel
                    </button>
                    <button class="btn-stop-recording" onclick="VoiceNote.stop()">
                        ⏹ Stop & Send
                    </button>
                </div>
            </div>
        `;
        ui.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.7); z-index: 10000;
            display: flex; align-items: center; justify-content: center;
        `;
        document.body.appendChild(ui);

        // Inject CSS
        if (!document.getElementById('voice-style')) {
            const style = document.createElement('style');
            style.id = 'voice-style';
            style.textContent = `
                .voice-recording-panel {
                    background: white;
                    padding: 30px;
                    border-radius: 20px;
                    text-align: center;
                    min-width: 300px;
                }
                .recording-dot {
                    display: inline-block;
                    width: 12px; height: 12px;
                    background: red;
                    border-radius: 50%;
                    animation: pulse 1s infinite;
                    margin-right: 8px;
                }
                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.3; }
                }
                .recording-timer {
                    font-size: 40px; font-weight: 700;
                    margin: 20px 0; color: #333;
                }
                .recording-waveform {
                    display: flex; gap: 4px; justify-content: center;
                    margin: 20px 0; height: 40px; align-items: center;
                }
                .wave-bar {
                    width: 3px; background: #667eea;
                    animation: wave 1s infinite ease-in-out;
                }
                .wave-bar:nth-child(odd) { animation-delay: 0.3s; }
                .wave-bar:nth-child(3n) { animation-delay: 0.6s; }
                @keyframes wave {
                    0%, 100% { height: 10px; }
                    50% { height: 30px; }
                }
                .recording-actions {
                    display: flex; gap: 10px; margin-top: 20px;
                }
                .btn-cancel-recording, .btn-stop-recording {
                    flex: 1; padding: 12px; border-radius: 12px;
                    border: none; cursor: pointer; font-weight: 600;
                }
                .btn-cancel-recording { background: #f0f0f0; color: #666; }
                .btn-stop-recording { background: #667eea; color: white; }
            `;
            document.head.appendChild(style);
        }

        // Start timer
        this.startTimer();
    },

    // ---- Hide Recording UI ----
    hideRecordingUI() {
        document.getElementById('voice-recording-ui')?.remove();
        clearInterval(this.timerInterval);
    },

    // ---- Start Timer ----
    startTimer() {
        this.timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
            const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
            const secs = String(elapsed % 60).padStart(2, '0');
            const timer = document.getElementById('recording-timer');
            if (timer) timer.textContent = `${mins}:${secs}`;
        }, 100);
    },

    // ---- Render Voice Note Player ----
    renderPlayer(audioSrc, duration) {
        return `
            <div class="voice-note-player">
                <button class="voice-play-btn" onclick="VoiceNote.togglePlay(this)">▶</button>
                <div class="voice-waveform-static">
                    ${[...Array(30)].map(() => `<span style="height: ${20 + Math.random() * 30}px"></span>`).join('')}
                </div>
                <span class="voice-duration">${this.formatDuration(duration)}</span>
                <audio class="voice-audio" src="${audioSrc}" preload="metadata"></audio>
            </div>
        `;
    },

    // ---- Toggle Play ----
    togglePlay(btn) {
        const player = btn.parentElement;
        const audio = player.querySelector('audio');

        if (audio.paused) {
            // Stop other audios
            document.querySelectorAll('audio').forEach(a => {
                if (a !== audio) {
                    a.pause();
                    a.currentTime = 0;
                }
            });
            audio.play();
            btn.textContent = '⏸';
        } else {
            audio.pause();
            btn.textContent = '▶';
        }

        audio.onended = () => {
            btn.textContent = '▶';
        };
    },

    // ---- Format Duration ----
    formatDuration(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${String(secs).padStart(2, '0')}`;
    }
};

window.VoiceNote = VoiceNote;