// ============================================
// auth.js - Authentication System
// ============================================

const Auth = {

    // ---- Session Settings ----
    sessionDuration: 7 * 24 * 60 * 60 * 1000, // 7 days

    // ---- Initialize ----
    init() {
        this.checkSession();
        this.setupLoginForm();
        this.setupRegisterForm();
        this.setupForgotPassword();
        this.setupSocialLogin();
        this.setupPasswordStrength();
        this.setupTogglePassword();
    },

    // ---- Check Session Validity ----
    checkSession() {
        const session = Utils.storage.get('vibe_session');
        if (!session) return false;

        const now = Date.now();
        if (now > session.expiresAt) {
            this.logout(false);
            return false;
        }

        // Refresh session
        const user = DataStore.getUserById(session.userId);
        if (user) {
            DataStore.currentUser = user;
            DataStore.save();
            return true;
        }
        return false;
    },

    // ---- Login ----
    login(email, password, rememberMe = false) {
        // Validation
        if (!email || !password) {
            Utils.showToast('Please fill in all fields', 'warning');
            return false;
        }

        if (!this.validateEmail(email)) {
            Utils.showToast('Invalid email format', 'error');
            return false;
        }

        // Find user
        const user = DataStore.getUserByEmail(email.toLowerCase().trim());

        if (!user) {
            Utils.showToast('Account not found', 'error');
            this.shakeForm('login-form');
            return false;
        }

        if (user.password !== password) {
            Utils.showToast('Incorrect password', 'error');
            this.shakeForm('login-form');
            this.recordFailedAttempt(email);
            return false;
        }

        // Success
        DataStore.currentUser = user;
        DataStore.save();

        // Create session
        const session = {
            userId: user.id,
            loginAt: Date.now(),
            expiresAt: Date.now() + (rememberMe ? this.sessionDuration : 24 * 60 * 60 * 1000)
        };
        Utils.storage.set('vibe_session', session);

        // Clear failed attempts
        Utils.storage.remove('vibe_failed_attempts');

        Utils.showToast(`Welcome back, ${user.name}! ✨`, 'success');
        this.showWelcomeAnimation();

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);

        return true;
    },

    // ---- Register ----
    register(formData) {
        const { name, username, email, password, confirmPassword } = formData;

        // Validation
        if (!name || !username || !email || !password) {
            Utils.showToast('Fill in all fields', 'warning');
            return false;
        }

        if (name.length < 2) {
            Utils.showToast('Name must be 2+ characters', 'error');
            return false;
        }

        if (!this.validateUsername(username)) {
            Utils.showToast('Username: 3-20 chars, letters/numbers/_ only', 'error');
            return false;
        }

        if (!this.validateEmail(email)) {
            Utils.showToast('Invalid email format', 'error');
            return false;
        }

        if (password.length < 6) {
            Utils.showToast('Password must be 6+ characters', 'error');
            return false;
        }

        if (confirmPassword !== undefined && password !== confirmPassword) {
            Utils.showToast('Passwords do not match', 'error');
            return false;
        }

        // Check duplicates
        if (DataStore.getUserByEmail(email.toLowerCase())) {
            Utils.showToast('Email already registered', 'error');
            return false;
        }

        if (DataStore.getUserByUsername(username.toLowerCase())) {
            Utils.showToast('Username already taken', 'error');
            return false;
        }

        // Create user
        const newUser = DataStore.addUser({
            name: name.trim(),
            username: username.toLowerCase().trim(),
            email: email.toLowerCase().trim(),
            password
        });

        DataStore.currentUser = newUser;
        DataStore.save();

        // Create session
        Utils.storage.set('vibe_session', {
            userId: newUser.id,
            loginAt: Date.now(),
            expiresAt: Date.now() + this.sessionDuration
        });

        Utils.showToast(`Welcome to Vibe, ${name}! 🎉`, 'success');
        this.showWelcomeAnimation();

        // Unlock first achievement
        setTimeout(() => {
            if (typeof Achievements !== 'undefined') {
                Achievements.unlock(newUser.id, 'first_post');
            }
        }, 2000);

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);

        return true;
    },

    // ---- Logout ----
    logout(showConfirm = true) {
        const doLogout = () => {
            DataStore.currentUser = null;
            Utils.storage.remove('vibe_session');
            Utils.storage.set('vibe_currentUser', null);
            Utils.showToast('Logged out successfully 👋', 'success');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1000);
        };

        if (showConfirm && typeof Modals !== 'undefined') {
            Modals.confirm('Are you sure you want to logout?', doLogout);
        } else {
            doLogout();
        }
    },

    // ---- Forgot Password ----
    forgotPassword(email) {
        if (!email || !this.validateEmail(email)) {
            Utils.showToast('Enter a valid email', 'warning');
            return false;
        }

        const user = DataStore.getUserByEmail(email.toLowerCase());
        if (!user) {
            Utils.showToast('No account with this email', 'error');
            return false;
        }

        // Generate reset token (mock)
        const resetToken = Utils.generateId();
        Utils.storage.set('vibe_reset_' + email, {
            token: resetToken,
            expiresAt: Date.now() + 60 * 60 * 1000 // 1 hour
        });

        Utils.showToast('Reset link sent! Check your email 📧', 'success');

        // Demo: Show password reset modal directly
        setTimeout(() => {
            this.showResetPasswordModal(email);
        }, 1500);

        return true;
    },

    // ---- Show Reset Password Modal ----
    showResetPasswordModal(email) {
        if (typeof Modals === 'undefined') return;

        Modals.prompt('Enter your new password (6+ chars):', '', (newPassword) => {
            if (!newPassword || newPassword.length < 6) {
                Utils.showToast('Password too short', 'error');
                return;
            }

            const user = DataStore.getUserByEmail(email);
            if (user) {
                DataStore.updateUser(user.id, { password: newPassword });
                Utils.showToast('Password reset successfully! 🔐', 'success');
                Utils.storage.remove('vibe_reset_' + email);
            }
        });
    },

    // ---- Setup Login Form ----
    setupLoginForm() {
        const form = document.querySelector('#login-form, .login-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const email = form.querySelector('[name="email"], [type="email"]')?.value;
            const password = form.querySelector('[name="password"], [type="password"]')?.value;
            const rememberMe = form.querySelector('[name="remember"]')?.checked || false;

            this.login(email, password, rememberMe);
        });

        // Demo login button
        const demoBtn = document.querySelector('.btn-demo-login, #demo-login');
        if (demoBtn) {
            demoBtn.addEventListener('click', () => {
                this.login('alexa@vibe.com', '123456', false);
            });
        }
    },

    // ---- Setup Register Form ----
    setupRegisterForm() {
        const form = document.querySelector('#register-form, .register-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const formData = {
                name: form.querySelector('[name="name"]')?.value,
                username: form.querySelector('[name="username"]')?.value,
                email: form.querySelector('[name="email"]')?.value,
                password: form.querySelector('[name="password"]')?.value,
                confirmPassword: form.querySelector('[name="confirmPassword"]')?.value
            };

            this.register(formData);
        });

        // Username availability check
        const usernameInput = form.querySelector('[name="username"]');
        if (usernameInput) {
            const debouncedCheck = Utils.debounce(() => {
                this.checkUsernameAvailability(usernameInput);
            }, 500);
            usernameInput.addEventListener('input', debouncedCheck);
        }
    },

    // ---- Setup Forgot Password ----
    setupForgotPassword() {
        const forgotLinks = document.querySelectorAll('.forgot-password, [data-action="forgot-password"]');
        forgotLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                if (typeof Modals !== 'undefined') {
                    Modals.prompt('Enter your email:', '', (email) => {
                        if (email) this.forgotPassword(email);
                    });
                } else {
                    const email = prompt('Enter your email:');
                    if (email) this.forgotPassword(email);
                }
            });
        });
    },

    // ---- Setup Social Login (Mock) ----
    setupSocialLogin() {
        const socialBtns = document.querySelectorAll('.btn-google, .btn-facebook, .btn-twitter, .btn-github');

        socialBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const provider = btn.className.replace('btn-', '');
                Utils.showToast(`${provider} login coming soon! 🚀`, 'info');
            });
        });
    },

    // ---- Setup Password Strength Indicator ----
    setupPasswordStrength() {
        const passwordInputs = document.querySelectorAll('.password-with-strength, #register-password');

        passwordInputs.forEach(input => {
            const indicator = document.createElement('div');
            indicator.className = 'password-strength-indicator';
            indicator.innerHTML = `
                <div class="strength-bar">
                    <div class="strength-fill"></div>
                </div>
                <span class="strength-label">Enter password</span>
            `;
            input.parentElement.appendChild(indicator);

            input.addEventListener('input', () => {
                const strength = this.calculatePasswordStrength(input.value);
                this.updateStrengthIndicator(indicator, strength);
            });
        });

        // Inject CSS
        if (!document.getElementById('password-strength-style')) {
            const style = document.createElement('style');
            style.id = 'password-strength-style';
            style.textContent = `
                .password-strength-indicator {
                    margin-top: 8px;
                }
                .strength-bar {
                    height: 4px;
                    background: #e0e0e0;
                    border-radius: 2px;
                    overflow: hidden;
                }
                .strength-fill {
                    height: 100%;
                    width: 0%;
                    transition: all 0.3s;
                    border-radius: 2px;
                }
                .strength-fill.weak { background: #e74c3c; width: 33%; }
                .strength-fill.medium { background: #f39c12; width: 66%; }
                .strength-fill.strong { background: #27ae60; width: 100%; }
                .strength-label {
                    font-size: 12px;
                    color: #666;
                    margin-top: 4px;
                    display: block;
                }
            `;
            document.head.appendChild(style);
        }
    },

    // ---- Calculate Password Strength ----
    calculatePasswordStrength(password) {
        let score = 0;

        if (password.length >= 6) score++;
        if (password.length >= 10) score++;
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
        if (/\d/.test(password)) score++;
        if (/[^a-zA-Z0-9]/.test(password)) score++;

        if (score <= 2) return { level: 'weak', label: 'Weak 😕' };
        if (score <= 4) return { level: 'medium', label: 'Medium 👍' };
        return { level: 'strong', label: 'Strong 💪' };
    },

    // ---- Update Strength Indicator ----
    updateStrengthIndicator(indicator, strength) {
        const fill = indicator.querySelector('.strength-fill');
        const label = indicator.querySelector('.strength-label');

        fill.className = 'strength-fill ' + strength.level;
        label.textContent = strength.label;
    },

    // ---- Setup Toggle Password Visibility ----
    setupTogglePassword() {
        const toggles = document.querySelectorAll('.toggle-password, .show-password');

        toggles.forEach(toggle => {
            toggle.addEventListener('click', () => {
                const input = toggle.previousElementSibling || 
                            toggle.parentElement.querySelector('input[type="password"], input[type="text"]');

                if (input) {
                    if (input.type === 'password') {
                        input.type = 'text';
                        toggle.textContent = '🙈';
                    } else {
                        input.type = 'password';
                        toggle.textContent = '👁️';
                    }
                }
            });
        });
    },

    // ---- Check Username Availability ----
    checkUsernameAvailability(input) {
        const username = input.value.toLowerCase().trim();
        if (username.length < 3) return;

        const existing = DataStore.getUserByUsername(username);

        let indicator = input.parentElement.querySelector('.username-status');
        if (!indicator) {
            indicator = document.createElement('span');
            indicator.className = 'username-status';
            indicator.style.cssText = 'font-size:12px; margin-top:4px; display:block;';
            input.parentElement.appendChild(indicator);
        }

        if (existing) {
            indicator.textContent = '❌ Username taken';
            indicator.style.color = '#e74c3c';
        } else if (this.validateUsername(username)) {
            indicator.textContent = '✅ Username available';
            indicator.style.color = '#27ae60';
        } else {
            indicator.textContent = '⚠️ Invalid format';
            indicator.style.color = '#f39c12';
        }
    },

    // ---- Validators ----
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    validateUsername(username) {
        const re = /^[a-zA-Z0-9_]{3,20}$/;
        return re.test(username);
    },

    // ---- Failed Attempts (Security) ----
    recordFailedAttempt(email) {
        const attempts = Utils.storage.get('vibe_failed_attempts', {});
        attempts[email] = (attempts[email] || 0) + 1;
        Utils.storage.set('vibe_failed_attempts', attempts);

        if (attempts[email] >= 5) {
            Utils.showToast('⚠️ Too many failed attempts. Try again later.', 'error', 5000);
        }
    },

    // ---- Shake Form Animation ----
    shakeForm(formId) {
        const form = document.getElementById(formId) || document.querySelector('.' + formId);
        if (!form) return;

        form.style.animation = 'shake 0.5s';
        setTimeout(() => (form.style.animation = ''), 500);

        if (!document.getElementById('shake-anim-style')) {
            const style = document.createElement('style');
            style.id = 'shake-anim-style';
            style.textContent = `
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    10%, 30%, 50%, 70%, 90% { transform: translateX(-10px); }
                    20%, 40%, 60%, 80% { transform: translateX(10px); }
                }
            `;
            document.head.appendChild(style);
        }
    },

    // ---- Welcome Animation ----
    showWelcomeAnimation() {
        const overlay = document.createElement('div');
        overlay.className = 'welcome-overlay';
        overlay.innerHTML = `
            <div class="welcome-content">
                <div class="welcome-icon">✨</div>
                <h2>Welcome to Vibe!</h2>
            </div>
        `;
        overlay.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: linear-gradient(135deg, #667eea, #764ba2);
            display: flex; align-items: center; justify-content: center;
            z-index: 10000; color: white;
            animation: fadeIn 0.5s; text-align: center;
        `;
        overlay.querySelector('.welcome-icon').style.cssText = `
            font-size: 80px; animation: bounce 1s infinite;
        `;
        document.body.appendChild(overlay);

        if (!document.getElementById('welcome-anim-style')) {
            const style = document.createElement('style');
            style.id = 'welcome-anim-style';
            style.textContent = `
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes bounce {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.2); }
                }
            `;
            document.head.appendChild(style);
        }

        setTimeout(() => overlay.remove(), 1500);
    },

    // ---- Is Logged In ----
    isLoggedIn() {
        return !!DataStore.currentUser;
    },

    // ---- Require Auth (Route Guard) ----
    requireAuth() {
        if (!this.isLoggedIn()) {
            Utils.showToast('Please login first', 'warning');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1000);
            return false;
        }
        return true;
    },

    // ---- Get Current User ----
    getCurrentUser() {
        return DataStore.currentUser;
    }
};

window.Auth = Auth;

document.addEventListener('DOMContentLoaded', () => Auth.init());