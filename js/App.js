/**
 * SafeFind - Consent-Based Phone Location Tracking
 * ================================================
 * This application provides ethical, consent-based location tracking
 * using the HTML5 Geolocation API and Leaflet maps.
 * 
 * Key Features:
 * - Explicit user consent required
 * - Real-time GPS tracking
 * - No permanent data storage
 * - User can stop sharing anytime
 * - Privacy-first design
 */

// ===================================
// Global State Management
// ===================================
const AppState = {
    isTracking: false,
    watchId: null,
    map: null,
    marker: null,
    accuracyCircle: null,
    currentPosition: null,
    trackingStartTime: null
};

// ===================================
// DOM Elements
// ===================================
const Elements = {
    // Pages
    landingPage: document.getElementById('landingPage'),
    trackingPage: document.getElementById('trackingPage'),
    
    // Landing page buttons
    startTrackingBtn: document.getElementById('startTrackingBtn'),
    learnMoreBtn: document.getElementById('learnMoreBtn'),
    
    // Modal elements
    consentModal: document.getElementById('consentModal'),
    consentCheck: document.getElementById('consentCheck'),
    acceptConsent: document.getElementById('acceptConsent'),
    cancelConsent: document.getElementById('cancelConsent'),
    
    // Tracking page elements
    statusBadge: document.getElementById('statusBadge'),
    map: document.getElementById('map'),
    recenterBtn: document.getElementById('recenterBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    stopTrackingBtn: document.getElementById('stopTrackingBtn'),
    
    // Info display
    latValue: document.getElementById('latValue'),
    lngValue: document.getElementById('lngValue'),
    accuracyValue: document.getElementById('accuracyValue'),
    timeValue: document.getElementById('timeValue'),
    
    // Share link
    shareLink: document.getElementById('shareLink'),
    copyLinkBtn: document.getElementById('copyLinkBtn'),
    
    // Theme toggle
    darkModeToggle: document.getElementById('darkModeToggle')
};

// ===================================
// Initialize Application
// ===================================
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    console.log('🚀 SafeFind initialized');
    
    // Check for Geolocation API support
    if (!navigator.geolocation) {
        showAlert('Geolocation is not supported by your browser', 'error');
        Elements.startTrackingBtn.disabled = true;
        return;
    }
    
    // Initialize event listeners
    initializeEventListeners();
    
    // Initialize dark mode
    initializeDarkMode();
    
    // Check if there's a shared location in URL
    checkForSharedLocation();
}

// ===================================
// Event Listeners
// ===================================
function initializeEventListeners() {
    // Landing page
    Elements.startTrackingBtn.addEventListener('click', showConsentModal);
    Elements.learnMoreBtn.addEventListener('click', scrollToPrivacySection);
    
    // Consent modal
    Elements.consentCheck.addEventListener('change', handleConsentCheckbox);
    Elements.acceptConsent.addEventListener('click', handleConsentAccept);
    Elements.cancelConsent.addEventListener('click', hideConsentModal);
    
    // Tracking page
    Elements.recenterBtn.addEventListener('click', recenterMap);
    Elements.refreshBtn.addEventListener('click', refreshLocation);
    Elements.stopTrackingBtn.addEventListener('click', stopTracking);
    Elements.copyLinkBtn.addEventListener('click', copyShareLink);
    
    // Dark mode
    Elements.darkModeToggle.addEventListener('click', toggleDarkMode);
    
    // Close modal on overlay click
    Elements.consentModal.addEventListener('click', (e) => {
        if (e.target === Elements.consentModal) {
            hideConsentModal();
        }
    });
}

// ===================================
// Consent Modal Functions
// ===================================
function showConsentModal() {
    Elements.consentModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function hideConsentModal() {
    Elements.consentModal.classList.remove('active');
    document.body.style.overflow = '';
    Elements.consentCheck.checked = false;
    Elements.acceptConsent.disabled = true;
}

function handleConsentCheckbox(e) {
    Elements.acceptConsent.disabled = !e.target.checked;
}

function handleConsentAccept() {
    hideConsentModal();
    startTracking();
}

// ===================================
// Navigation Functions
// ===================================
function showTrackingPage() {
    Elements.landingPage.classList.remove('active');
    Elements.trackingPage.classList.add('active');
    
    // Initialize map if not already initialized
    if (!AppState.map) {
        initializeMap();
    }
}

function showLandingPage() {
    Elements.trackingPage.classList.remove('active');
    Elements.landingPage.classList.add('active');
}

function scrollToPrivacySection() {
    const privacySection = document.querySelector('.privacy-section');
    privacySection.scrollIntoView({ behavior: 'smooth' });
}

// ===================================
// Location Tracking Functions
// ===================================
function startTracking() {
    console.log('📍 Starting location tracking...');
    
    // Update UI
    showTrackingPage();
    updateStatus('active', 'Tracking Active');
    AppState.trackingStartTime = new Date();
    
    // Request initial position
    navigator.geolocation.getCurrentPosition(
        handlePositionSuccess,
        handlePositionError,
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
    
    // Start watching position (updates every few seconds)
    AppState.watchId = navigator.geolocation.watchPosition(
        handlePositionSuccess,
        handlePositionError,
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
    
    AppState.isTracking = true;
    console.log('✅ Tracking started successfully');
}

function stopTracking() {
    console.log('⏹️ Stopping location tracking...');
    
    if (AppState.watchId) {
        navigator.geolocation.clearWatch(AppState.watchId);
        AppState.watchId = null;
    }
    
    AppState.isTracking = false;
    updateStatus('inactive', 'Inactive');
    
    showAlert('Location sharing stopped', 'success');
    
    // Return to landing page after a short delay
    setTimeout(() => {
        showLandingPage();
        resetTrackingUI();
    }, 1500);
}

function refreshLocation() {
    if (!AppState.isTracking) {
        startTracking();
        return;
    }
    
    console.log('🔄 Refreshing location...');
    
    // Add loading animation
    Elements.refreshBtn.classList.add('loading');
    
    navigator.geolocation.getCurrentPosition(
        (position) => {
            handlePositionSuccess(position);
            Elements.refreshBtn.classList.remove('loading');
            showAlert('Location updated', 'success');
        },
        (error) => {
            handlePositionError(error);
            Elements.refreshBtn.classList.remove('loading');
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

function handlePositionSuccess(position) {
    console.log('📍 Position received:', position.coords);
    
    const { latitude, longitude, accuracy } = position.coords;
    
    AppState.currentPosition = {
        lat: latitude,
        lng: longitude,
        accuracy: accuracy,
        timestamp: new Date()
    };
    
    // Update display
    updateLocationDisplay(latitude, longitude, accuracy);
    
    // Update map
    updateMap(latitude, longitude, accuracy);
    
    // Generate share link
    generateShareLink(latitude, longitude);
}

function handlePositionError(error) {
    console.error('❌ Geolocation error:', error);
    
    let errorMessage = 'Unable to retrieve your location';
    
    switch(error.code) {
        case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied. Please enable location access in your browser settings.';
            stopTracking();
            break;
        case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information is unavailable. Please check your GPS settings.';
            break;
        case error.TIMEOUT:
            errorMessage = 'Location request timed out. Please try again.';
            break;
    }
    
    showAlert(errorMessage, 'error');
}

// ===================================
// Map Functions
// ===================================
function initializeMap() {
    console.log('🗺️ Initializing map...');
    
    // Remove placeholder
    const placeholder = Elements.map.querySelector('.map-placeholder');
    if (placeholder) {
        placeholder.remove();
    }
    
    // Create Leaflet map
    AppState.map = L.map('map').setView([0, 0], 2);
    
    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(AppState.map);
    
    console.log('✅ Map initialized');
}

function updateMap(lat, lng, accuracy) {
    if (!AppState.map) {
        initializeMap();
    }
    
    // Remove existing marker and circle
    if (AppState.marker) {
        AppState.map.removeLayer(AppState.marker);
    }
    if (AppState.accuracyCircle) {
        AppState.map.removeLayer(AppState.accuracyCircle);
    }
    
    // Create custom icon
    const customIcon = L.divIcon({
        className: 'custom-marker',
        html: `
            <div style="
                width: 30px;
                height: 30px;
                background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
                border: 3px solid white;
                border-radius: 50%;
                box-shadow: 0 4px 12px rgba(6, 182, 212, 0.6);
                animation: pulse 2s ease-in-out infinite;
            "></div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
    });
    
    // Add new marker
    AppState.marker = L.marker([lat, lng], { icon: customIcon })
        .addTo(AppState.map)
        .bindPopup(`
            <div style="text-align: center; font-family: 'Outfit', sans-serif;">
                <strong style="color: #06b6d4;">Your Location</strong><br>
                <small>${lat.toFixed(6)}, ${lng.toFixed(6)}</small>
            </div>
        `)
        .openPopup();
    
    // Add accuracy circle
    AppState.accuracyCircle = L.circle([lat, lng], {
        radius: accuracy,
        color: '#06b6d4',
        fillColor: '#06b6d4',
        fillOpacity: 0.1,
        weight: 2
    }).addTo(AppState.map);
    
    // Center map on location
    AppState.map.setView([lat, lng], 15);
}

function recenterMap() {
    if (AppState.currentPosition && AppState.map) {
        AppState.map.setView(
            [AppState.currentPosition.lat, AppState.currentPosition.lng],
            15,
            { animate: true }
        );
    }
}

// ===================================
// Display Update Functions
// ===================================
function updateLocationDisplay(lat, lng, accuracy) {
    Elements.latValue.textContent = lat.toFixed(6);
    Elements.lngValue.textContent = lng.toFixed(6);
    Elements.accuracyValue.textContent = `±${Math.round(accuracy)}m`;
    Elements.timeValue.textContent = new Date().toLocaleTimeString();
}

function updateStatus(status, text) {
    Elements.statusBadge.className = `status-badge ${status}`;
    Elements.statusBadge.querySelector('.status-text').textContent = text;
}

function resetTrackingUI() {
    Elements.latValue.textContent = '--';
    Elements.lngValue.textContent = '--';
    Elements.accuracyValue.textContent = '--';
    Elements.timeValue.textContent = '--';
    Elements.shareLink.value = '';
    
    if (AppState.map) {
        AppState.map.setView([0, 0], 2);
        if (AppState.marker) {
            AppState.map.removeLayer(AppState.marker);
        }
        if (AppState.accuracyCircle) {
            AppState.map.removeLayer(AppState.accuracyCircle);
        }
    }
}

// ===================================
// Share Link Functions
// ===================================
function generateShareLink(lat, lng) {
    // Create a shareable link with coordinates
    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${baseUrl}?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}`;
    
    Elements.shareLink.value = shareUrl;
}

function copyShareLink() {
    if (!Elements.shareLink.value) {
        showAlert('No location to share yet', 'warning');
        return;
    }
    
    Elements.shareLink.select();
    document.execCommand('copy');
    
    // Update button temporarily
    const originalHTML = Elements.copyLinkBtn.innerHTML;
    Elements.copyLinkBtn.innerHTML = `
        <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"/>
        </svg>
    `;
    
    setTimeout(() => {
        Elements.copyLinkBtn.innerHTML = originalHTML;
    }, 2000);
    
    showAlert('Link copied to clipboard!', 'success');
}

function checkForSharedLocation() {
    // Check URL parameters for shared location
    const urlParams = new URLSearchParams(window.location.search);
    const lat = urlParams.get('lat');
    const lng = urlParams.get('lng');
    
    if (lat && lng) {
        console.log('📍 Shared location detected:', lat, lng);
        showSharedLocation(parseFloat(lat), parseFloat(lng));
    }
}

function showSharedLocation(lat, lng) {
    // Show tracking page with shared location
    showTrackingPage();
    updateStatus('active', 'Viewing Shared Location');
    
    // Update display
    Elements.latValue.textContent = lat.toFixed(6);
    Elements.lngValue.textContent = lng.toFixed(6);
    Elements.accuracyValue.textContent = 'N/A';
    Elements.timeValue.textContent = 'Shared location';
    
    // Show on map
    updateMap(lat, lng, 100);
    
    // Disable tracking controls
    Elements.refreshBtn.disabled = true;
    Elements.stopTrackingBtn.textContent = 'Close';
    Elements.stopTrackingBtn.onclick = () => {
        window.location.href = window.location.pathname;
    };
}

// ===================================
// Dark Mode Functions
// ===================================
function initializeDarkMode() {
    // Check for saved preference or system preference
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
        document.documentElement.setAttribute('data-theme', 'dark');
    }
}

function toggleDarkMode() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    console.log('🌓 Theme switched to:', newTheme);
}

// ===================================
// Alert/Notification Functions
// ===================================
function showAlert(message, type = 'info') {
    // Create alert element
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : type === 'warning' ? '#f59e0b' : '#06b6d4'};
        color: white;
        border-radius: 0.75rem;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-family: 'Outfit', sans-serif;
        font-weight: 600;
        max-width: 400px;
        animation: slideInRight 0.3s ease;
    `;
    alert.textContent = message;
    
    document.body.appendChild(alert);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        alert.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(alert);
        }, 300);
    }, 4000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// ===================================
// Utility Functions
// ===================================
function formatDistance(meters) {
    if (meters < 1000) {
        return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(2)}km`;
}

function formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
        return `${hours}h ${minutes % 60}m`;
    }
    if (minutes > 0) {
        return `${minutes}m ${seconds % 60}s`;
    }
    return `${seconds}s`;
}

// ===================================
// Error Handling
// ===================================
window.addEventListener('error', (event) => {
    console.error('💥 Application error:', event.error);
    showAlert('An unexpected error occurred. Please refresh the page.', 'error');
});

// Prevent the default geolocation error behavior
window.addEventListener('unhandledrejection', (event) => {
    console.error('💥 Unhandled promise rejection:', event.reason);
});

console.log('✅ SafeFind application loaded successfully');