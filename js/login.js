// Supabase configuration
const SUPABASE_URL = 'https://pqpqedwtmpguulxumupu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxcHFlZHd0bXBndXVseHVtdXB1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2NDU3MjYsImV4cCI6MjA4NzIyMTcyNn0.d3crb1s7tPwew4TWxZlBjXUSaidtO4fIdLfHsF8r3Qo';

// Initialize Supabase client
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// DOM Elements
const loginForm = document.getElementById('loginForm');
const loginBtn = document.getElementById('loginBtn');
const alertContainer = document.getElementById('alertContainer');

// Check if user is already logged in
checkAuthStatus();

// Login form submission
if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe')?.checked || false;
    
    // Validate inputs
    if (!email || !password) {
        showAlert('Please enter both email and password', 'error');
        return;
    }
    
    // Show loading state
    setLoadingState(true);
    
    try {
        // For demo purposes - check against hardcoded credentials
        // In production, you should use Supabase Auth
        /*
		if (email === 'admin@jbkcinnamon.com' && password === 'admin123') {
            // Create session
            const session = {
                user: {
                    email: email,
                    role: 'admin',
                    loggedInAt: new Date().toISOString()
                },
                expiresAt: rememberMe ? 
                    Date.now() + (30 * 24 * 60 * 60 * 1000) : // 30 days
                    Date.now() + (24 * 60 * 60 * 1000) // 1 day
            };
            
            // Store in localStorage
            localStorage.setItem('adminSession', JSON.stringify(session));
            
            // Show success message
            showAlert('Login successful! Redirecting...', 'success');
            
            // Redirect to admin panel
            setTimeout(() => {
                window.location.href = '/admin.html';
            }, 1500);
        } else {
            showAlert('Invalid email or password', 'error');
            setLoadingState(false);
        }
        */
		
        // UNCOMMENT THIS FOR PRODUCTION WITH SUPABASE AUTH
        
        // Sign in with Supabase
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });
        
        if (error) throw error;
        
        if (data.user) {
            // Check if user has admin role (you need to set this up in Supabase)
			/*
            const { data: profile, error: profileError } = await supabaseClient
                .from('profiles')
                .select('role')
                .eq('id', data.user.id)
                .single();
            
            if (profileError) throw profileError;
            
            if (profile.role !== 'admin') {
                await supabaseClient.auth.signOut();
                throw new Error('Unauthorized access. Admin privileges required.');
            }
            
            // Set session duration based on remember me
            if (rememberMe) {
                // Session will last longer (handled by Supabase)
            }
            */
            showAlert('Login successful! Redirecting...', 'success');
            
            setTimeout(() => {
                window.location.href = '/admin.html';
            }, 1500);
        }
        
        
    } catch (error) {
        console.error('Login error:', error);
        showAlert(error.message || 'Login failed. Please try again.', 'error');
        setLoadingState(false);
    }
}

// Check if user is authenticated
async function checkAuthStatus() {
    // Skip check on login page
    if (window.location.pathname.includes('login.html')) {
        // If already logged in, redirect to admin
        const session = localStorage.getItem('adminSession');
        if (session) {
            const sessionData = JSON.parse(session);
            if (sessionData.expiresAt > Date.now()) {
                window.location.href = '/admin.html';
            } else {
                localStorage.removeItem('adminSession');
            }
        }
        return;
    }
    
    // Check authentication for admin pages
    const session = localStorage.getItem('adminSession');
    
    if (!session) {
        // No session, redirect to login
        window.location.href = '/login.html';
        return;
    }
    
    try {
        const sessionData = JSON.parse(session);
        
        // Check if session is expired
        if (sessionData.expiresAt < Date.now()) {
            localStorage.removeItem('adminSession');
            window.location.href = '/login.html?expired=true';
            return;
        }
        
        // Valid session, continue
        
        // UNCOMMENT FOR PRODUCTION WITH SUPABASE
        
        const { data: { user }, error } = await supabaseClient.auth.getUser();
        
        if (error || !user) {
            localStorage.removeItem('adminSession');
            window.location.href = '/login.html';
            return;
        }
        
        // Verify admin role
        const { data: profile, error: profileError } = await supabaseClient
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();
        
        if (profileError || profile.role !== 'admin') {
            await supabaseClient.auth.signOut();
            localStorage.removeItem('adminSession');
            window.location.href = '/login.html?unauthorized=true';
            return;
        }
       
        
    } catch (error) {
        console.error('Auth check error:', error);
        localStorage.removeItem('adminSession');
        window.location.href = '/login.html';
    }
}

// Logout function
async function logout() {
    try {
        // Clear local session
        localStorage.removeItem('adminSession');
        
        // UNCOMMENT FOR PRODUCTION WITH SUPABASE
        await supabaseClient.auth.signOut();
        
        window.location.href = '/login.html';
    } catch (error) {
        console.error('Logout error:', error);
    }
}

// Show alert message
function showAlert(message, type = 'info') {
    if (!alertContainer) return;
    
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.innerHTML = message;
    
    alertContainer.innerHTML = '';
    alertContainer.appendChild(alert);
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        if (alertContainer.contains(alert)) {
            alert.remove();
        }
    }, 5000);
}

// Set loading state
function setLoadingState(isLoading) {
    if (!loginBtn) return;
    
    if (isLoading) {
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';
    } else {
        loginBtn.disabled = false;
        loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
    }
}

// Toggle password visibility
function togglePassword() {
    const passwordInput = document.getElementById('password');
    const toggleIcon = document.querySelector('.toggle-password');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleIcon.classList.remove('fa-eye');
        toggleIcon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        toggleIcon.classList.remove('fa-eye-slash');
        toggleIcon.classList.add('fa-eye');
    }
}

// Show forgot password modal
function showForgotPassword() {
    document.getElementById('forgotModal').style.display = 'block';
}

// Close forgot password modal
function closeForgotModal() {
    document.getElementById('forgotModal').style.display = 'none';
    document.getElementById('resetEmail').value = '';
}

// Send reset link (demo version)
function sendResetLink() {
    const email = document.getElementById('resetEmail').value;
    
    if (!email) {
        alert('Please enter your email address');
        return;
    }
    
    alert(`Password reset link would be sent to ${email} (Demo mode)`);
    closeForgotModal();
    
    // UNCOMMENT FOR PRODUCTION WITH SUPABASE
    /*
    try {
        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: 'https://yourdomain.com/admin/reset-password',
        });
        
        if (error) throw error;
        
        alert('Password reset link sent! Check your email.');
        closeForgotModal();
    } catch (error) {
        alert(error.message);
    }
    */
}

// Check for URL parameters on login page
if (window.location.pathname.includes('login.html')) {
    const urlParams = new URLSearchParams(window.location.search);
    
    if (urlParams.get('expired')) {
        showAlert('Your session has expired. Please login again.', 'error');
    }
    
    if (urlParams.get('unauthorized')) {
        showAlert('Unauthorized access. Admin privileges required.', 'error');
    }
}

// Add logout button handler to admin pages
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }
});