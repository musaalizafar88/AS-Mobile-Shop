javascript
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, onValue, update, remove, push, set, get } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

const config = {
apiKey: "AIzaSyApUYL8rKixbu6LTCggVj13ckO4i-of4l4",
authDomain: "as-mobile-4ac05.firebaseapp.com",
databaseURL: "https://as-mobile-4ac05-default-rtdb.firebaseio.com",
projectId: "as-mobile-4ac05",
appId: "1:80252032390:web:13f348c33cf1292eb84807"
};

const app = initializeApp(config);
const db = getDatabase(app);
let billCart = [];
let allProducts = {};
let allSalesHistory = {};
let allUsers = {}; // Global user cache for real-time tracking
let allMessages = {}; // Global Message Cache
let categories = [];
let brands = [];
let customIcons = {};
let lastOrderCount = 0;
let lastMsgCount = 0; // Keeping structure but logic changed
let showPOSAdminInfo = false; // Toggle for POS Admin Info

// EDIT LOGIC VARIABLES
let currentEditId = null;
let pendingEdits = {}; // Stores changes for multiple items
let khataCurrentData = {}; // Stores current khata modal data
let iconDebounceTimer; // Timer for debounce

window.onload = async () => {
// Theme Init
const savedTheme = localStorage.getItem('as_admin_theme') || 'dark';
document.documentElement.setAttribute('data-theme', savedTheme);

const adminRef = ref(db, 'admin_settings');
const snap = await get(adminRef);
const val = snap.val();
if(!snap.exists() || !val.email || !val.pass || !val.username || !val.pin) {
await update(adminRef, { email: 'aass1122@gmail.com', pass: '11223344', username: 'Musa', pin: '1122' });
}
// Init basic structure
await update(ref(db, 'analytics'), { last_check: Date.now() });

loadSettingsData();

document.getElementById('main-view').innerHTML = `
<div class="splash-screen">
<div class="text-center">
<h1 class="splash-logo">AS MOBILE<br>SHOP</h1>
<p class="splash-sub">Admin Panel</p>
</div>
<div class="loader-track"><div class="loader-fill"></div></div>
</div>
`;
setTimeout(() => {
if(sessionStorage.getItem('as_admin_auth')) initDashboard(); else showLogin();
}, 2000); /* Speed up splash */
};

window.toggleTheme = () => {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    localStorage.setItem('as_admin_theme', next);
}

window.showError = (msg) => {
document.getElementById('error-text').innerText = msg;
document.getElementById('error-modal').style.display = 'flex';
document.body.style.overflow = 'hidden';
};

function loadSettingsData() {
onValue(ref(db, 'settings/categories'), s => { categories = s.val() ? Object.values(s.val()) : ['Mobile', 'Panel']; updateDropdowns(); });
onValue(ref(db, 'settings/brands'), s => { brands = s.val() ? Object.values(s.val()) : ['Vivo', 'Oppo']; updateDropdowns(); });
onValue(ref(db, 'settings/icons'), s => { customIcons = s.val() || {}; updateDropdowns(); updateSettingsUI(); });
}

window.showLogin = () => {
document.getElementById('main-view').innerHTML = `
<div class="desktop-center-form">
<div class="w-full max-w-md">
<div class="black-curve">
<h1 class="text-white text-5xl font-black tracking-tighter">Admin</h1>
<p class="text-indigo-200 mt-2 text-sm font-medium tracking-widest uppercase">Control Center</p>
</div>
<div class="form-area mx-auto">
<div class="mb-8"><h2 class="text-2xl font-bold">Sign In</h2><p class="text-slate-400 text-sm">Enter secure credentials</p></div>
<input id="ae" type="text" placeholder="Admin Email" class="input-box">
<input id="ap" type="password" placeholder="Password" class="input-box">
<input id="au" type="text" placeholder="Username" class="input-box">
<input id="apin" type="number" placeholder="Pin" class="input-box">
<button onclick="doLogin()" class="btn-main mt-6 shadow-xl hover:shadow-2xl hover:shadow-indigo-500/30">Access Panel</button>
</div>
</div>
</div>
`;
};

window.doLogin = async () => {
const e = document.getElementById('ae').value.trim();
const p = document.getElementById('ap').value.trim();
const u = document.getElementById('au').value.trim();
const pin = document.getElementById('apin').value.trim();

if(!e || !p || !u || !pin) return showError("Fill all fields");

const snap = await get(ref(db, 'admin_settings'));
const creds = snap.val();

if(creds && e === creds.email && p === creds.pass && u === creds.username && String(creds.pin) === pin) {
sessionStorage.setItem('as_admin_auth', 'true'); initDashboard();
} else { showError("Invalid Credentials"); }
};

function initDashboard() {
document.getElementById('main-view').innerHTML = `
<div class="min-h-screen bg-slate-900 pb-20 w-full relative">

<!-- MAIN HOME HEADER -->
<div class="sticky top-0 z-40 shadow-lg w-full">
<div style="background: var(--header-grad);" class="text-white p-6 flex flex-col justify-center items-center relative overflow-hidden h-48 rounded-b-3xl border-b border-slate-800 transition-colors">

<div class="absolute top-4 left-4 z-30 bg-black/30 backdrop-blur-md border border-white/20 text-white px-3 py-1.5 rounded-full text-xs font-bold tracking-wider shadow-sm">
ITEMS: <span id="live-item-count">0</span>
</div>

<div class="relative z-10 text-center">
<h1 class="text-5xl md:text-6xl font-black tracking-tighter font-['Oswald'] leading-none header-logo-text mb-2 text-white drop-shadow-md">AS MOBILE SHOP</h1>
<div class="flex flex-col gap-1 opacity-90 items-center mt-2">
<p class="text-sm md:text-base font-bold tracking-widest flex items-center gap-2 bg-white/10 px-4 py-1 rounded-full"><span class="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> 03481078057</p>
<p class="text-sm md:text-base font-bold tracking-widest flex items-center gap-2 bg-white/10 px-4 py-1 rounded-full"><span class="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> 03036684363</p>
</div>
</div>

<div class="absolute top-4 right-4 z-20 flex gap-3">
<button onclick="toggleTheme()" class="w-10 h-10 bg-indigo-500/20 rounded-full flex items-center justify-center hover:bg-indigo-500/30 transition backdrop-blur-sm border border-indigo-500/30">
<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
</button>

<button onclick="openSubPage('stats')" class="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center hover:bg-emerald-500/30 transition backdrop-blur-sm border border-emerald-500/30">
<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
</button>

<button onclick="openSubPage('main-settings')" class="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center hover:bg-white/20 transition backdrop-blur-sm border border-white/10 relative">
<div id="mn-req-badge" class="tab-badge" style="display:none; right: -2px; top: -2px; border-color:transparent;">!</div>
<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h7" /></svg>
</button>
<button onclick="sessionStorage.removeItem('as_admin_auth'); showLogin()" class="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center hover:bg-red-500/30 transition backdrop-blur-sm border border-red-500/30">
<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
</button>
</div>

<!-- Decorative bg circle -->
<div class="absolute -right-10 -top-10 w-60 h-60 bg-indigo-600/20 rounded-full blur-3xl"></div>
<div class="absolute -left-10 bottom-0 w-40 h-40 bg-purple-600/20 rounded-full blur-3xl"></div>
</div>
</div>

<div class="w-full">

<!-- PRODUCT VIEW (DEFAULT) -->
<div id="view-prod" class="p-4 md:p-6 block animation-fade view-section">
<input type="text" id="prod-search" onkeyup="searchItems()" placeholder="Search Products..." class="w-full p-4 rounded-xl outline-none text-sm mb-6 shadow-sm focus:shadow-md focus:border-indigo-500 transition inp">
<div id="pList" class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-6 pb-20"></div>
</div>

<!-- ORDERS VIEW (Hidden) -->
<div id="view-ord" class="view-section-full">
<div class="flex items-center gap-4 mb-6 border-b border-slate-700 pb-4 sticky top-0 bg-slate-900 z-10 pt-2" style="background:var(--bg);">
    <button onclick="switchTab('prod')" class="btn-close-styled">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        <span>Back to Home</span>
    </button>
    <h2 class="font-bold text-xl uppercase tracking-widest">Incoming Orders</h2>
</div>
<div id="oList" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>
</div>

<!-- POS / BILL VIEW (Hidden - Overlay Style) -->
<div id="view-pos" class="p-4 md:p-6 hidden animation-fade view-section min-h-screen fixed top-0 left-0 w-full z-[100] overflow-y-auto" style="background:var(--bg);">
<div class="flex items-center justify-between gap-4 mb-6 border-b border-slate-700 pb-4 sticky top-0 z-[110] pt-2" style="background:var(--bg);">
    <div class="flex gap-2 items-center">
    <button onclick="switchTab('prod')" class="btn-close-styled">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        <span>Back</span>
    </button>
    <button onclick="togglePOSAdminInfo()" id="btn-pos-toggle" class="btn-close-styled bg-slate-800 border-slate-600 text-[10px] uppercase">
        SHOW COST
    </button>
    </div>
    <h2 class="text-2xl font-black uppercase tracking-tighter">Billing Terminal</h2>
</div>

<div class="pos-wrapper md:flex md:gap-6">
<!-- LEFT PANE: SEARCH & GRID -->
<div class="pos-left-pane flex-1">
    <div class="bg-white/5 p-5 rounded-2xl mb-6 shadow-xl sticky top-0 z-10 border border-slate-700">
    <div class="flex justify-between items-center mb-3">
        <h2 class="font-bold text-xl">Create Bill</h2>
        <span class="text-xs bg-slate-700 px-2 py-1 rounded text-slate-300">New Window Mode</span>
    </div>
    <input type="text" id="pos-search" onkeyup="searchPOS()" placeholder="Search Item (Scan)..." class="w-full rounded-xl p-4 text-sm outline-none transition font-mono tracking-wide inp">
    </div>

    <h3 class="font-bold text-slate-500 text-xs uppercase tracking-widest mb-3 ml-1">Quick Select Items</h3>
    <div id="pos-grid" class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-6 pb-20"></div>
</div>

<!-- RIGHT PANE: BILL CART -->
<div class="pos-right-pane w-full shrink-0">
    <div class="bg-white/5 border border-slate-700 rounded-2xl p-5 shadow-lg flex flex-col h-[calc(100vh-140px)] sticky top-4 overflow-hidden">
    
    <!-- CUSTOMER SEARCH & KHATA INTEGRATION (RE-DESIGNED) -->
    <div class="mb-4 bg-white/5 p-4 rounded-2xl border-2 border-indigo-500/30 w-full shadow-inner shrink-0">
        <label class="text-xs font-black text-indigo-400 uppercase tracking-widest mb-2 block">Customer Info</label>
        <div class="grid grid-cols-1 gap-2">
            <div class="relative">
                <input type="text" id="pos-user-search" onkeyup="searchPOSUser()" placeholder="🔍 Search Registered Customer..." class="w-full rounded-xl p-3 text-xs outline-none focus:border-indigo-500 transition font-bold inp">
                <div id="pos-user-res" class="absolute top-full left-0 w-full bg-slate-800 shadow-2xl rounded-xl max-h-40 overflow-y-auto z-[200] hidden border border-slate-700 mt-1"></div>
            </div>
            <div class="flex flex-col md:flex-row gap-2">
                <input type="text" id="pos-cust-name" placeholder="Name" class="flex-1 rounded-xl p-3 text-xs outline-none focus:border-indigo-500 font-bold inp">
                <input type="text" id="pos-cust-phone" placeholder="Phone" class="flex-1 rounded-xl p-3 text-xs outline-none focus:border-indigo-500 font-bold font-mono inp">
            </div>
        </div>
    </div>

    <h3 class="font-bold text-xs mb-2 border-b border-slate-700 pb-2 flex justify-between items-center shrink-0">
        <span>Current Bill Items</span> 
        <button onclick="billCart=[]; renderCart();" class="text-[9px] text-red-400 font-bold bg-red-900/10 px-2 py-1 rounded hover:bg-red-900/30">CLEAR</button>
    </h3>
    
    <div class="bg-white/5 p-2 rounded-lg border border-slate-700 mb-2 grid grid-cols-4 gap-2 text-[9px] font-bold text-slate-400 uppercase text-center shrink-0">
        <span class="text-left pl-2 col-span-2">Item Name</span>
        <span>Qty</span>
        <span>Price</span>
    </div>

    <!-- Scrollable Cart Area -->
    <div id="pos-cart" class="flex-1 space-y-2 mb-4 overflow-y-auto pr-1">
    <p class="text-center text-slate-600 text-xs mt-10 font-medium flex flex-col items-center">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
        Cart is empty
    </p>
    </div>
    
    <!-- Footer Totals & Actions -->
    <div class="border-t-2 border-dashed border-slate-700 pt-4 bg-white/5 z-10 shrink-0">
    <div class="flex justify-between items-center mb-2">
    <span class="font-bold text-slate-400 text-xs uppercase">Subtotal</span>
    <span id="pos-subtotal" class="font-bold text-base text-slate-200">Rs. 0</span>
    </div>
    <div class="flex justify-between items-center mb-4 bg-indigo-900/20 p-3 rounded-xl border border-indigo-900/50">
    <span class="font-black text-indigo-300 text-base uppercase">Net Total</span>
    <span id="pos-total" class="font-black text-2xl text-indigo-400">Rs. 0</span>
    </div>
    
    <div class="grid grid-cols-2 gap-2">
        <button onclick="saveBillOnly()" class="bg-slate-700 text-white font-bold py-3 rounded-xl shadow-lg border border-slate-600 hover:bg-slate-600 transition transform active:scale-95 text-[10px] tracking-wide">
            SAVE BILL
        </button>
        <button onclick="printBill()" class="bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-xl hover:bg-indigo-700 transition transform active:scale-95 text-[10px] tracking-wide flex justify-center gap-2 items-center">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            PRINT BILL
        </button>
    </div>

    </div>
    </div>
</div>
</div>
</div>

<!-- CHAT VIEW (Hidden) -->
<div id="view-msg" class="view-section-full">
<div class="flex items-center gap-4 mb-6 border-b border-slate-700 pb-4 sticky top-0 z-10 pt-2" style="background:var(--bg);">
    <button onclick="switchTab('prod')" class="btn-close-styled">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        <span>Back to Home</span>
    </button>
    <h2 class="font-bold text-xl uppercase tracking-widest">Messages</h2>
</div>
<div id="mList" class="space-y-3 pb-20 max-w-2xl mx-auto overflow-y-auto"></div>
</div>

<!-- USERS VIEW (Hidden) -->
<div id="view-req" class="view-section-full">
<div class="flex items-center gap-4 mb-6 border-b border-slate-700 pb-4 sticky top-0 z-10 pt-2" style="background:var(--bg);">
    <button onclick="switchTab('prod')" class="btn-close-styled">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        <span>Back to Home</span>
    </button>
    <h2 class="font-bold text-xl uppercase tracking-widest">Customer Management</h2>
</div>
<div id="uList" class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-6"></div>
</div>

</div>

<!-- New Add Prod FAB -->
<div class="fab-add-prod" onclick="openSubPage('add-prod')">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M12 4v16m8-8H4" /></svg>
    ADD
</div>

<!-- Floating BILL Button -->
<div class="fab-bill" onclick="switchTab('pos')">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
    BILL
</div>

</div>
`;
loadOrders(); loadMessages(); loadUsers(); loadProducts(); loadSalesHistory();
loadStats(); // Load Live Stats
updateDropdowns();
updateSettingsUI();
switchTab('prod'); // FORCE HOME PAGE ON LOAD
}

// --- Live Analytics Logic (ULTRA FAST REAL TIME) ---
function loadStats() {
    // 1. Listen to DB changes and cache them
    onValue(ref(db, 'users'), (snap) => {
        allUsers = snap.val() || {};
        renderOnlineUsers(); // Trigger render on DB change
    });

    onValue(ref(db, 'analytics/visits'), (snap) => {
        const v = snap.val() || 0;
        const el = document.getElementById('stat-total-visits');
        if(el) el.innerText = v;
    });

    onValue(ref(db, 'analytics/logs'), (snap) => {
        const logs = snap.val() || {};
        renderLogs(logs);
    });

    // 2. Set interval to refresh "Online" status purely based on time
    // This ensures "Online" disappears even if DB doesn't fire an event
    setInterval(() => {
        renderOnlineUsers();
    }, 5000); // Check every 5 seconds
}

function renderOnlineUsers() {
    const listEl = document.getElementById('stat-online-list');
    if(!listEl) return;

    let totalUsers = 0;
    let onlineCount = 0;
    let onlineHtml = "";
    
    // Threshold: 2 minutes (120000ms)
    const now = Date.now();

    // Iterate ALL users in the database
    if(Object.keys(allUsers).length > 0) {
        Object.keys(allUsers).forEach(uid => {
            totalUsers++;
            const u = allUsers[uid];
            // Check time difference locally (2 mins)
            // If they have no timestamp, they are offline
            const lastActive = u.lastOnline || 0;
            const isOnline = (now - lastActive < 120000); // 2 minutes active window
            
            if(isOnline) {
                onlineCount++;
                onlineHtml += `
                    <div class="flex items-center justify-between p-2 bg-emerald-900/20 rounded-lg border border-emerald-900/50">
                        <div class="flex items-center gap-2">
                            <div class="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                            <span class="text-xs font-bold text-emerald-100">${u.username || 'User'}</span>
                        </div>
                        <span class="text-[9px] text-emerald-400 font-mono">Online</span>
                    </div>
                `;
            }
        });
    }

    listEl.innerHTML = onlineCount > 0 ? onlineHtml : '<p class="text-xs text-slate-500">No active users currently.</p>';
    document.getElementById('stat-total-users').innerText = totalUsers;
    document.getElementById('stat-online-users').innerText = onlineCount;
}

function renderLogs(logs) {
    const logsEl = document.getElementById('stat-logs');
    const opensEl = document.getElementById('stat-today-opens');
    if(!logsEl) return;
    
    let logHtml = "";
    let todayOpens = 0;
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const sortedLogs = Object.values(logs).sort((a,b) => b.ts - a.ts);

    sortedLogs.forEach(l => {
        if(l.ts > startOfDay && l.action === 'Opened App') todayOpens++;
        
        const time = new Date(l.ts).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        logHtml += `
            <div class="flex justify-between items-center text-xs p-2 border-b border-slate-700 last:border-0">
                <div>
                    <span class="font-bold text-slate-300">${l.user}</span>
                    <span class="text-slate-500 mx-1">•</span>
                    <span class="text-slate-400">${l.action}</span>
                </div>
                <span class="text-slate-600 font-mono text-[10px]">${time}</span>
            </div>
        `;
    });

    logsEl.innerHTML = logHtml || '<p class="text-xs text-slate-500">No activity logs.</p>';
    if(opensEl) opensEl.innerText = todayOpens;
}

window.openSubPage = (id) => {
const page = document.getElementById(`sub-${id}`);
page.style.display = 'block';
page.style.animation = 'none';
page.offsetHeight; /* trigger reflow */
page.style.animation = null;
if(id === 'report') loadRealTimeReport();
if(id === 'stock') calcStockReport();
if(id === 'saved-bills') loadSavedBills();
document.body.style.overflow = 'hidden'; // Lock body scroll
}

window.closeSubPage = () => {
document.querySelectorAll('.sub-page').forEach(el => el.style.display = 'none');
document.body.style.overflow = 'auto'; // Unlock body scroll
}

window.switchTab = (tab) => {
    // Hide all full-screen views
    ['ord','pos','msg','req'].forEach(t => {
        document.getElementById(`view-${t}`).style.display = 'none';
        document.getElementById(`view-${t}`).classList.remove('pos-active');
    });

    // Handle "prod" (Home) differently
    const home = document.getElementById('view-prod');
    
    if(tab === 'prod') {
        home.style.display = 'block';
        home.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        document.body.style.overflow = 'auto'; // Unlock scroll for home
        return;
    }

    // Hide Home if we are going to a sub-view
    home.style.display = 'none';
    const view = document.getElementById(`view-${tab}`);
    view.style.display = 'block';
    
    // Allow scroll for full pages
    if(tab === 'ord' || tab === 'req' || tab === 'msg') {
        document.body.style.overflow = 'hidden'; // Body fixed, internal div scrolls
    } else {
         document.body.style.overflow = 'hidden';
    }
    
    if(tab === 'pos') {
        view.classList.add('pos-active'); // Triggers full grid CSS
        renderPOSGrid(); // Refresh grid
    }

    // Clear Badges in Settings
    if(tab === 'req') document.getElementById('st-req-badge').style.display = 'none';
    if(tab === 'ord') {
        document.getElementById('st-ord-badge').style.display = 'none';
        lastOrderCount = parseInt(document.getElementById('st-ord-badge').innerText) || 0;
    }
    // Message badge clear handled in loadMessages via read logic
};


// --- Settings Logic (Cat/Brand/Icons) ---
window.updateDropdowns = () => {
const fill = (id, arr) => {
const el = document.getElementById(id);
if(!el) return;
el.innerHTML = `<option value="">Select</option>` + arr.map(i => `<option value="${i}">${i}</option>`).join('');
};
fill('pCat', categories); fill('pBrand', brands);
fill('edit-cat', categories); fill('edit-brand', brands);

// Fill Stock Filter
const sf = document.getElementById('stock-cat-filter');
if(sf) sf.innerHTML = `<option value="">All Categories</option>` + categories.map(i => `<option value="${i}">${i}</option>`).join('');

// Fill Icons - REMOVED DEFAULT ICONS, ONLY CUSTOM
const iconSelects = ['pIcon', 'edit-icon'];

iconSelects.forEach(sid => {
const el = document.getElementById(sid);
if(!el) return;
// Default options removed as requested
let html = `<option value="">Select Custom Icon</option>`;

// Add Custom Icons from DB
if(Object.keys(customIcons).length > 0) {
html += `<optgroup label="Custom Icons">`;
Object.keys(customIcons).forEach(k => {
html += `<option value="${k}">${customIcons[k].name}</option>`;
});
html += `</optgroup>`;
} else {
html += `<option disabled>No custom icons added</option>`;
}
el.innerHTML = html;
});
}

window.updateSettingsUI = () => {
const render = (id, arr, type) => {
const el = document.getElementById(id);
if(!el) return;
el.innerHTML = arr.map(i => `<span class="bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 border border-slate-600 shadow-sm">${i} <button onclick="removeSetting('${type}','${i}')" class="text-red-400 hover:bg-red-900/30 rounded-full w-5 h-5 flex items-center justify-center transition">&times;</button></span>`).join('');
};
render('set-cat-list', categories, 'categories');
render('set-brand-list', brands, 'brands');

// Render Icons List
const iList = document.getElementById('set-icon-list');
if(iList) {
let content = "";
Object.keys(customIcons).forEach(k => {
const ic = customIcons[k];
content += `
<div class="bg-white/5 p-3 rounded-xl border border-slate-700 flex flex-col items-center relative group hover:shadow-md transition">
<div class="w-8 h-8 mb-2 opacity-80 text-indigo-400">${ic.svg}</div>
<span class="text-[9px] font-bold truncate w-full text-center text-slate-400">${ic.name}</span>
<button onclick="removeIconSetting('${k}')" class="absolute top-1 right-1 bg-red-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition hover:bg-red-600">&times;</button>
</div>`;
});
iList.innerHTML = content;
}
}

window.addSetting = async (type, inputId) => {
const val = document.getElementById(inputId).value.trim();
if(!val) return;
await push(ref(db, `settings/${type}`), val);
document.getElementById(inputId).value = '';
loadSettingsData();
setTimeout(updateSettingsUI, 500);
}

window.addIconSetting = async () => {
const name = document.getElementById('new-icon-name').value.trim();
const svg = document.getElementById('new-icon-svg').value.trim();
if(!name || !svg) return showError("Name and SVG required");

await push(ref(db, `settings/icons`), { name, svg });
document.getElementById('new-icon-name').value = '';
document.getElementById('new-icon-svg').value = '';
loadSettingsData();
}

window.removeSetting = async (type, val) => {
if(!confirm('Remove '+val+'?')) return;
const snap = await get(ref(db, `settings/${type}`));
const data = snap.val();
if(data) {
const key = Object.keys(data).find(k => data[k] === val);
if(key) await remove(ref(db, `settings/${type}/${key}`));
}
loadSettingsData();
setTimeout(updateSettingsUI, 500);
}

window.removeIconSetting = async (key) => {
if(!confirm('Remove this icon?')) return;
await remove(ref(db, `settings/icons/${key}`));
loadSettingsData();
}

window.previewIcon = (selectId, previewId) => {
const val = document.getElementById(selectId).value;
const el = document.getElementById(previewId);
el.innerHTML = getIconSvg(val);
}

// --- Stock Report Logic (Fixed) ---
window.calcStockReport = () => {
const filter = document.getElementById('stock-cat-filter').value;
let totalItems = 0;
let totalQty = 0;
let totalValue = 0;
let totalProfit = 0;
const list = document.getElementById('stock-list');
let content = "";

Object.values(allProducts).forEach(p => {
if(filter && p.category !== filter) return; // Filter Logic

let q = parseInt(p.qty) || 0;
let b = parseFloat(p.buyPrice) || 0; 
let s = parseFloat(p.price) || 0; 

totalItems++;
totalQty += q;
totalValue += (b * q);
totalProfit += ((s - b) * q);

// List All Items in Stock Report
content += `
<div class="bg-white/5 p-4 rounded-xl border border-slate-700 flex justify-between items-center hover:bg-slate-700 hover:shadow-sm transition">
<div class="overflow-hidden mr-2">
<p class="text-xs font-bold truncate">${p.name}</p>
<p class="text-[10px] text-slate-400 mt-0.5">Qty: ${q} | Buy: ${b}</p>
</div>
<div class="text-right">
<p class="text-xs font-black">Rs. ${b*q}</p>
<p class="text-[10px] font-bold text-slate-400">Sell: ${s}</p>
</div>
</div>
`;
});
list.innerHTML = content;

document.getElementById('stk-items').innerText = totalItems;
document.getElementById('stk-qty-total').innerText = totalQty;
document.getElementById('stk-val').innerText = "Rs. " + totalValue;
document.getElementById('stk-prof').innerText = "Rs. " + totalProfit;
}

// --- POS / Billing Logic ---
window.togglePOSAdminInfo = () => {
    showPOSAdminInfo = !showPOSAdminInfo;
    const btn = document.getElementById('btn-pos-toggle');
    if(btn) btn.innerText = showPOSAdminInfo ? 'HIDE COST' : 'SHOW COST';
    renderPOSGrid(); // Re-render to show/hide
};

window.searchPOS = () => {
const q = document.getElementById('pos-search').value.toLowerCase();
renderPOSGrid(q);
};

window.renderPOSGrid = (filter = "") => {
const grid = document.getElementById('pos-grid');
if(!grid) return;
grid.scrollTop = 0;
let content = "";

Object.values(allProducts).forEach(item => {
if(item.name.toLowerCase().includes(filter)) {
const profit = (parseFloat(item.price) || 0) - (parseFloat(item.buyPrice) || 0);
const iconHtml = getIconSvg(item.iconType || 'mobile');
const profitColor = profit >= 0 ? 'text-emerald-400' : 'text-rose-400';
const currentQty = parseInt(item.qty) || 0;
const isSoldOut = currentQty <= 0 || item.status === 'sold_out';

// Button Logic
const btnState = isSoldOut ? 'disabled opacity-50 cursor-not-allowed bg-slate-700 border-slate-600' : 'bg-indigo-600 hover:bg-indigo-700 shadow-md hover:scale-[1.02] active:scale-95';
const btnText = isSoldOut ? 'SOLD OUT' : '<span>+</span> ADD TO BILL';
const btnAction = isSoldOut ? '' : `onclick="addToCart('${item.name}', ${item.price}, ${item.buyPrice || 0})"`;

// Admin Data Display Logic
const adminDisplay = showPOSAdminInfo ? 'flex' : 'none';

content += `
<div class="card-item group">
<div class="w-full flex flex-col items-center">
<div class="prod-icon transition group-hover:bg-indigo-600 group-hover:text-white">
<div class="w-full h-full flex items-center justify-center group-hover:text-white transition-colors [&>svg]:group-hover:text-white [&>div>svg]:group-hover:text-white">
${iconHtml}
</div>
</div>
<h4 class="font-black text-sm leading-tight mb-2 truncate w-full text-center">${item.name}</h4>
<div class="flex gap-1 mb-3 flex-wrap justify-center">
<span class="text-[9px] bg-slate-700 px-2 py-0.5 rounded text-slate-300 uppercase font-bold tracking-wide border border-slate-600">${item.category||'-'}</span>
<span class="text-[9px] bg-slate-700 px-2 py-0.5 rounded text-slate-300 uppercase font-bold tracking-wide border border-slate-600">Qty: ${currentQty}</span>
</div>
</div>

<div class="w-full bg-slate-900 p-2 rounded-lg mb-3 text-[10px] font-bold text-slate-400 flex justify-between items-center border border-slate-700 mt-auto" style="display:${adminDisplay}">
<div class="flex flex-col text-center w-1/3 border-r border-slate-700">
<span class="text-slate-500 text-[8px] uppercase">Buy</span>
<span>${item.buyPrice}</span>
</div>
<div class="flex flex-col text-center w-1/3 border-r border-slate-700">
<span class="text-slate-500 text-[8px] uppercase">Sell</span>
<span class="text-white text-xs">${item.price}</span>
</div>
<div class="flex flex-col text-center w-1/3">
<span class="text-slate-500 text-[8px] uppercase">Profit</span>
<span class="${profitColor}">${profit}</span>
</div>
</div>

<div class="w-full bg-slate-900 p-2 rounded-lg mb-3 text-[10px] font-bold text-slate-400 flex justify-center items-center border border-slate-700 mt-auto" style="display:${!showPOSAdminInfo ? 'flex' : 'none'}">
<div class="flex flex-col text-center">
<span class="text-slate-500 text-[8px] uppercase">Sell Price</span>
<span class="text-white text-xs">Rs. ${item.price}</span>
</div>
</div>

<div class="w-full mt-2">
<button ${btnAction} class="w-full py-3 rounded-lg text-[10px] font-bold transition flex items-center justify-center gap-1 text-white ${btnState}">
${btnText}
</button>
</div>
</div>
`;
}
});
grid.innerHTML = content;
}

window.addToCart = (name, price, buyPrice) => {
// Check if item exists in cart
const existingIdx = billCart.findIndex(i => i.name === name && i.price == price);
if(existingIdx > -1) {
billCart[existingIdx].qty++;
} else {
billCart.push({ name, price, buyPrice, qty: 1 });
}
renderCart();
};

window.updateCartItem = (index, field, val) => {
if(field === 'price') billCart[index].price = parseFloat(val) || 0;
if(field === 'name') billCart[index].name = val;
if(field === 'qty') billCart[index].qty = parseInt(val) || 1;
renderCart(false); // don't redraw everything, just recalc total usually, but here we redraw to show updates
}

function renderCart(redraw = true) {
const c = document.getElementById('pos-cart');
const t = document.getElementById('pos-total');
const st = document.getElementById('pos-subtotal');
let total = 0;

if(redraw) {
if(billCart.length === 0) {
c.innerHTML = '<p class="text-center text-slate-600 text-xs mt-10 font-medium flex flex-col items-center"><svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>Cart is empty</p>';
t.innerText = "Rs. 0";
st.innerText = "Rs. 0";
return;
}
let content = "";
billCart.forEach((item, index) => {
const lineTotal = (parseFloat(item.price) || 0) * (parseInt(item.qty) || 1);
total += lineTotal;
content += `
<div class="pos-item bg-slate-800 p-2 border border-slate-700 rounded-lg shadow-sm mb-2 hover:shadow-md transition">
<div class="pos-inp-row mb-1">
<input type="text" value="${item.name}" oninput="updateCartItem(${index}, 'name', this.value)" class="flex-1 bg-slate-900 border border-slate-600 rounded p-2 text-xs font-bold outline-none focus:bg-slate-950 focus:border-indigo-600 transition text-white">
<button onclick="removeFromCart(${index})" class="text-red-500 font-bold px-2 hover:bg-red-900/20 rounded transition">&times;</button>
</div>
<div class="grid grid-cols-4 gap-2 items-center text-center">
<div class="col-span-1">
<input type="number" value="${item.qty}" oninput="updateCartItem(${index}, 'qty', this.value)" class="w-full bg-slate-900 border border-slate-600 rounded p-1 text-xs font-mono outline-none font-bold text-center focus:border-indigo-500 text-white">
</div>
<div class="col-span-1">
<input type="number" value="${item.price}" oninput="updateCartItem(${index}, 'price', this.value)" class="w-full bg-slate-900 border border-slate-600 rounded p-1 text-xs font-mono outline-none font-bold text-center focus:border-indigo-500 text-white">
</div>
<div class="col-span-2 text-right">
<div class="text-xs font-black text-white">Rs. ${lineTotal}</div>
</div>
</div>
</div>
`;
});
c.innerHTML = content;
} else {
billCart.forEach(item => total += (parseFloat(item.price) || 0) * (parseInt(item.qty) || 1));
}
t.innerText = "Rs. " + total;
st.innerText = "Rs. " + total;
}

window.removeFromCart = (i) => {
billCart.splice(i, 1);
renderCart();
};

// --- NEW POS CUSTOMER SEARCH LOGIC ---
window.searchPOSUser = async () => {
    const q = document.getElementById('pos-user-search').value.toLowerCase();
    const res = document.getElementById('pos-user-res');
    if(!q) { res.style.display = 'none'; return; }
    
    // Use local cached users for ULTRA FAST search
    const users = allUsers; 
    let content = "";
    res.style.display = 'block';

    Object.keys(users).forEach(uid => {
        const u = users[uid];
        if(u.username.toLowerCase().includes(q) || u.number.toString().includes(q)) {
            content += `
            <div onclick="selectPOSUser('${u.username}', '${u.number}')" class="p-3 border-b border-slate-700 hover:bg-slate-700 cursor-pointer flex flex-col transition">
                <span class="text-xs font-bold text-white">${u.username}</span>
                <span class="text-[10px] text-slate-400 font-mono">${u.number}</span>
            </div>`;
        }
    });
    res.innerHTML = content;
};

window.selectPOSUser = (name, phone) => {
    document.getElementById('pos-cust-name').value = name;
    document.getElementById('pos-cust-phone').value = phone;
    document.getElementById('pos-user-search').value = '';
    document.getElementById('pos-user-res').style.display = 'none';
};

// --- MODIFIED BILL PROCESSING ---
window.saveBillOnly = async () => {
    await processPOSBill(false, true);
};

window.printBill = async () => {
    await processPOSBill(true, false);
};

async function processPOSBill(shouldPrint, saveToSetting = false) {
    if(billCart.length === 0) return showError("Cart is empty");
    
    const custName = document.getElementById('pos-cust-name').value.trim() || "Walk-in Customer";
    const custPhone = document.getElementById('pos-cust-phone').value.trim() || "N/A";
    
    let total = 0;
    let totalBuy = 0;
    let itemsHtml = "";

    billCart.forEach(i => {
        const qty = parseInt(i.qty) || 1;
        const price = parseFloat(i.price) || 0;
        const lineTotal = qty * price;
        total += lineTotal;
        totalBuy += (parseFloat(i.buyPrice) || 0) * qty; // Fixed: Use parseFloat

        itemsHtml += `
        <tr style="border-bottom: 2px solid #000;">
        <td style="text-align: left; padding: 2px 0; font-weight: 900;">${i.name}</td>
        <td style="text-align: center; padding: 2px 0; font-weight: 900;">${qty}</td>
        <td style="text-align: right; padding: 2px 0; font-weight: 900;">${price}</td>
        <td style="text-align: right; padding: 2px 0; font-weight: 900;">${lineTotal}</td>
        </tr>
        `;
    });

    const profit = total - totalBuy;
    const ts = Date.now();
    
    // Save to Sales History (Automatically linked to Khata via Name/Phone)
    // Ensures buyPrice and profit are saved for reporting
    await push(ref(db, 'sales'), {
        ts: ts,
        type: 'POS',
        total: total,
        profit: profit,
        items: billCart,
        customerName: custName,
        phone: custPhone
    });

    if(saveToSetting) {
        await push(ref(db, 'saved_bills'), {
            ts: ts,
            total: total,
            profit: profit,
            items: billCart,
            customerName: custName,
            phone: custPhone
        });
        showError("Bill Saved to Settings!");
    }

    // --- AUTO DEDUCT STOCK (REAL TIME) ---
    billCart.forEach(item => {
        const pKey = Object.keys(allProducts).find(k => allProducts[k].name === item.name);
        if(pKey) {
            const oldQty = parseInt(allProducts[pKey].qty) || 0;
            const soldQty = parseInt(item.qty) || 1;
            let newQty = oldQty - soldQty;
            if(newQty < 0) newQty = 0;
            
            let updates = { qty: newQty };
            if(newQty === 0) updates.status = 'sold_out';
            
            update(ref(db, `products/${pKey}`), updates);
        }
    });

    if(shouldPrint) {
        const billHtml = `
        <div style="width: 100%; max-width: 58mm; margin: 0 auto; background: #fff; color: #000; font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 900;">
        <center>
        <div style="border: 2px solid #000; width: 45px; height: 45px; display: flex; align-items: center; justify-content: center; border-radius: 6px; margin-bottom: 5px;">
        <h1 style="font-size: 26px; font-weight: 900; margin: 0; line-height: 1;">AS</h1>
        </div>
        <h2 style="font-size: 18px; font-weight: 900; margin: 2px 0; text-transform: uppercase;">AS MOBILE SHOP</h2>
        <p style="margin: 0; font-size: 10px; font-weight: 900;">Nahar Bazar Mobile Market, Samundri</p>
        <p style="margin: 2px 0; font-size: 11px; font-weight: 900;">03481078057, 03036684363</p>
        <p style="margin: 2px 0; font-size: 9px; font-weight: 900;">${new Date().toLocaleString()}</p>
        </center>

        <div style="margin-top: 10px; border-bottom: 2px solid #000; padding-bottom: 5px; font-size: 11px; font-weight: 900;">
        <p style="margin: 2px 0;">Customer Name: ${custName}</p>
        <p style="margin: 2px 0;">Customer Number: ${custPhone}</p>
        </div>

        <table style="width: 100%; font-size: 10px; border-collapse: collapse; margin-top: 5px;">
        <thead>
        <tr style="border-bottom: 2px solid #000;">
        <th style="text-align: left; padding: 2px 0; font-weight: 900;">Item Description</th>
        <th style="text-align: center; padding: 2px 0; width: 10%; font-weight: 900;">Qty</th>
        <th style="text-align: right; padding: 2px 0; width: 20%; font-weight: 900;">Price</th>
        <th style="text-align: right; padding: 2px 0; width: 25%; font-weight: 900;">Total</th>
        </tr>
        </thead>
        <tbody>
        ${itemsHtml}
        </tbody>
        </table>

        <div style="border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 5px 0; margin-top: 5px; margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 900;">
        <span>GRAND TOTAL:</span>
        <span>Rs. ${total}</span>
        </div>
        </div>

        <ul style="margin: 5px 0; padding-left: 15px; text-align: right; direction: rtl; font-size: 10px; font-weight: 900; font-family: 'Amiri', serif;">
            <li>پینل کی صرف چیک وارنٹی ہوگی</li>
            <li>گلاس چینج کرتے وقت ٹوٹ گیا تو شاپ والا ذمہ دار نہیں ہوگا</li>
            <li>سامان کی واپسی یا تبدیلی بل کے بغیر نہیں ہوگی</li>
            <li>سامان کی واپسی یا تبدیلی اسی تاریخ میں ہوگی، اگلے دن میں کوئی تبدیلی یا واپسی نہیں</li>
        </ul>

        <div style="text-align: center; margin-top: 10px; border-top: 1px dashed #000; padding-top: 5px;">
        <p style="margin: 2px 0; font-size: 11px; font-weight: 900;">Salesman: Arslan</p>
        <p style="margin-top: 5px; font-size: 9px; font-weight: 900;">Developed By Moosa: 03414545245</p>
        </div>
        </div>
        `;

        const prArea = document.getElementById('print-area');
        prArea.innerHTML = billHtml;
        prArea.classList.remove('hidden');
        setTimeout(() => {
            window.print();
            prArea.classList.add('hidden');
        }, 150);
    }

    // Reset Form
    billCart = [];
    renderCart();
    document.getElementById('pos-cust-name').value = "";
    document.getElementById('pos-cust-phone').value = "";
}

// --- Orders Logic ---
function loadOrders() {
onValue(ref(db, 'orders'), (snap) => {
const list = document.getElementById('oList'); if(!list) return;
const data = snap.val();
const badge = document.getElementById('st-ord-badge'); // New Settings Badge
let content = "";

if(!data) {
list.innerHTML = "<p class='text-slate-500 text-center text-sm col-span-full py-10'>No active orders.</p>";
badge.style.display = 'none';
lastOrderCount = 0;
return;
}

const currentCount = Object.keys(data).length;
// Show badge in Settings if not currently viewing orders
if(document.getElementById('view-ord').style.display === 'none') {
if(currentCount > lastOrderCount) {
badge.style.display = 'flex';
badge.innerText = "!";
}
}
lastOrderCount = currentCount;

Object.keys(data).reverse().forEach(key => {
const o = data[key];
content += `
<div class="bg-white/5 p-5 rounded-2xl shadow-sm border border-slate-700 transition hover:shadow-md">
<div class="flex justify-between items-center mb-3">
<span class="bg-indigo-600 text-white text-[10px] px-2 py-1 rounded font-bold tracking-wider">#${key.substr(-4).toUpperCase()}</span>
<span class="text-xs font-bold text-slate-400">${new Date(o.ts).toLocaleDateString()}</span>
</div>
<h3 class="font-bold text-lg leading-tight mb-1">${o.prodName}</h3>
<p class="text-sm text-slate-400 mb-3">Qty: <b>${o.qty}</b> • Price: <span class="font-mono font-bold">Rs. ${o.total}</span></p>

<!-- AUTOMATIC USER DETAILS (REGISTERED INFO) -->
<div class="bg-blue-900/20 p-3 rounded-xl text-xs space-y-1.5 text-blue-200 border border-blue-900/50 mb-2">
<p class="uppercase text-[10px] font-black text-blue-400 tracking-wider mb-1">Registered User Info</p>
<p><b class="text-blue-100">Name:</b> ${o.userName} <span class="text-blue-400">(${o.userPass})</span></p>
<p><b class="text-blue-100">Reg. Phone:</b> ${o.phone}</p>
</div>

<div class="bg-slate-900 p-3 rounded-xl text-xs space-y-1.5 text-slate-300 border border-slate-700">
<p><b class="text-white">Address:</b> ${o.address}</p>
<p><b class="text-white">Note:</b> ${o.instructions || 'None'}</p>
</div>
<div class="flex gap-2 mt-4">
<button onclick="markOrderDone('${key}')" class="flex-1 bg-green-600 text-white py-3 rounded-xl text-xs font-bold shadow-md hover:bg-green-700 transition">DONE</button>
<button onclick="sendToBill('${key}')" class="flex-[2] bg-indigo-600 text-white py-3 rounded-xl text-xs font-bold shadow-lg transition hover:bg-indigo-700 hover:scale-[1.01] active:scale-95">BILL</button>
</div>
</div>
`;
});
list.innerHTML = content;
});
}

window.sendToBill = async (key) => {
const snap = await get(ref(db, `orders/${key}`));
if(snap.exists()) {
const o = snap.val();
let buyPrice = 0;
const pMatch = Object.values(allProducts).find(p => p.name === o.prodName);
if(pMatch) buyPrice = (parseFloat(pMatch.buyPrice) || 0);

// Add to POS Cart
// If qty > 1, add with qty directly
billCart.push({
name: o.prodName,
price: (parseFloat(o.total)/parseInt(o.qty)).toFixed(0), // Unit price approx
buyPrice: buyPrice,
qty: parseInt(o.qty) || 1
});

// Auto-fill customer info in POS
document.getElementById('pos-cust-name').value = o.userName;
document.getElementById('pos-cust-phone').value = o.phone;

renderCart();
await remove(ref(db, `orders/${key}`));
switchTab('pos');
}
}

function loadSalesHistory() {
onValue(ref(db, 'sales'), snap => {
allSalesHistory = snap.val() || {};
// Update report if open
if(document.getElementById('sub-report').style.display === 'block') {
loadRealTimeReport();
}
});
}

// --- Real Time Report Logic (Day by Day) ---
window.loadRealTimeReport = () => {
const statsDiv = document.getElementById('report-stats');
const listDiv = document.getElementById('report-list');
const dateFilter = document.getElementById('report-date-filter').value;

let grandTotal = 0;
let grandProfit = 0;
let count = 0;

const sortedKeys = Object.keys(allSalesHistory).sort((a,b) => allSalesHistory[b].ts - allSalesHistory[a].ts);
let listHtml = "";
let lastDate = "";

sortedKeys.forEach(key => {
const o = allSalesHistory[key];

// FILTER LOGIC
const recordDate = new Date(o.ts).toISOString().split('T')[0]; // YYYY-MM-DD
if(dateFilter && recordDate !== dateFilter) return;

const sale = parseFloat(o.total) || 0;
const prof = parseFloat(o.profit) || 0;
const dateObj = new Date(o.ts);
const dateStr = dateObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

grandTotal += sale;
grandProfit += prof;
count++;

if(dateStr !== lastDate) {
listHtml += `<div class="bg-indigo-900/30 text-indigo-200 text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded mt-4 mb-2 text-center sticky top-0 z-10 border border-indigo-900/50 backdrop-blur-sm">${dateStr}</div>`;
lastDate = dateStr;
}

let itemStr = o.type === 'POS' ? o.items.map(i=>`${i.name} (x${i.qty||1})`).join(', ') : `${o.prodName || 'Item'} (x${o.qty || 1})`;

// ADDED CUSTOMER INFO TO REPORT CARD
listHtml += `
<div class="bg-white/5 p-4 rounded-xl border border-slate-700 flex justify-between items-center hover:bg-slate-700 hover:shadow-sm transition">
<div class="overflow-hidden mr-2 flex-1">
<p class="text-xs font-bold truncate">${itemStr}</p>
<p class="text-[10px] text-indigo-300 font-mono font-bold mt-0.5">${o.customerName || 'Customer'} | ${o.phone || 'No Phone'}</p>
<p class="text-[9px] text-slate-500 mt-0.5">${dateObj.toLocaleTimeString()}</p>
</div>
<div class="text-right flex items-center gap-3">
<div>
<p class="text-xs font-black">Rs. ${sale}</p>
<p class="text-[10px] font-bold ${prof>=0?'text-emerald-400':'text-rose-400'}">P: ${prof}</p>
</div>
<button onclick="deleteSale('${key}')" class="text-red-400 hover:text-red-200 hover:bg-red-900/30 w-6 h-6 rounded flex items-center justify-center transition">&times;</button>
</div>
</div>
`;
});

if(count === 0) listHtml = "<p class='text-center text-slate-500 text-xs py-10'>No sales data.</p>";

listDiv.innerHTML = listHtml;

statsDiv.innerHTML = `
<div class="bg-gradient-to-br from-indigo-700 to-indigo-900 text-white p-4 rounded-2xl flex flex-col justify-between h-24 shadow-lg border border-indigo-700">
<span class="text-[10px] font-bold uppercase opacity-60">Total Profit</span>
<span class="text-2xl font-black text-emerald-300">Rs. ${grandProfit}</span>
</div>
<div class="bg-slate-800 border border-slate-700 p-4 rounded-2xl flex flex-col justify-between h-24">
<span class="text-[10px] font-bold uppercase text-slate-400">Total Sale</span>
<span class="text-2xl font-black text-white">Rs. ${grandTotal}</span>
</div>
<div class="col-span-1 bg-slate-700 p-3 rounded-xl flex justify-between items-center border border-slate-600">
<span class="text-xs font-bold text-slate-400">Total Orders</span>
<span class="text-lg font-black text-white">${count}</span>
</div>
`;
};

window.deleteSale = async (key) => {
if(confirm('Permanently delete this record?')) {
await remove(ref(db, `sales/${key}`));
}
}

// --- Bill & Delivery Modal Logic ---
window.openBillModal = (id, prodName, price, custName, address, phone, qty) => {
document.getElementById('bill-order-id').value = id;
document.getElementById('bill-item-name').value = prodName;
document.getElementById('bill-qty').value = qty;
document.getElementById('bill-price').value = price;
document.getElementById('bill-delivery').value = 0;

document.getElementById('bill-cust-name-inp').value = custName;
document.getElementById('bill-cust-addr-inp').value = address;
document.getElementById('bill-cust-phone-inp').value = phone;

calcOrderTotal();
document.getElementById('bill-modal').style.display = 'flex';
document.body.style.overflow = 'hidden';
}

window.calcOrderTotal = () => {
const p = parseFloat(document.getElementById('bill-price').value) || 0;
const d = parseFloat(document.getElementById('bill-delivery').value) || 0;
document.getElementById('bill-final-total').innerText = "Rs. " + (p + d);
}

window.markOrderDoneFromModal = async () => {
// Process as done (no print, just save to history)
await processOrder(false);
closeModal('bill-modal');
}

window.printOrderReceipt = async () => {
// Process and print
await processOrder(true);
}

window.processOrder = async (shouldPrint) => {
const id = document.getElementById('bill-order-id').value;
const prod = document.getElementById('bill-item-name').value;
const qty = document.getElementById('bill-qty').value;
const price = parseFloat(document.getElementById('bill-price').value) || 0;
const del = parseFloat(document.getElementById('bill-delivery').value) || 0;
const total = price + del;
const name = document.getElementById('bill-cust-name-inp').value;
const addr = document.getElementById('bill-cust-addr-inp').value;
const phone = document.getElementById('bill-cust-phone-inp').value;

// Attempt to find original Buy Price for profit calc
let buyPrice = 0;
const pMatch = Object.values(allProducts).find(p => p.name === prod);
if(pMatch) buyPrice = (parseFloat(pMatch.buyPrice) || 0) * qty;
const profit = price - buyPrice;

// Save to Sales History WITH CUSTOMER INFO FOR KHATA
await push(ref(db, 'sales'), {
ts: Date.now(),
type: 'ORDER',
prodName: prod,
qty: qty,
total: total,
profit: profit,
customerName: name, // CRITICAL FOR KHATA
phone: phone // CRITICAL FOR KHATA
});

// --- AUTO DEDUCT STOCK (REAL TIME) ---
const pKey = Object.keys(allProducts).find(k => allProducts[k].name === prod);
if(pKey) {
    const oldQty = parseInt(allProducts[pKey].qty) || 0;
    const soldQty = parseInt(qty) || 1;
    let newQty = oldQty - soldQty;
    if(newQty < 0) newQty = 0;
    
    let updates = { qty: newQty };
    if(newQty === 0) updates.status = 'sold_out';
    
    update(ref(db, `products/${pKey}`), updates);
}

// Remove from active orders
await remove(ref(db, `orders/${id}`));

if(shouldPrint) {
const billHtml = `
<div style="width: 100%; max-width: 58mm; margin: 0 auto; background: #fff; color: #000; font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 900;">
<center>
<div style="border: 2px solid #000; width: 45px; height: 45px; display: flex; align-items: center; justify-content: center; border-radius: 6px; margin-bottom: 5px;">
<h1 style="font-size: 26px; font-weight: 900; margin: 0; line-height: 1;">AS</h1>
</div>
<h2 style="font-size: 18px; font-weight: 900; margin: 2px 0; text-transform: uppercase;">AS MOBILE SHOP</h2>
<p style="margin: 0; font-size: 10px; font-weight: 900;">Nahar Bazar Mobile Market, Samundri</p>
<p style="margin: 2px 0; font-size: 11px; font-weight: 900;">03481078057, 03036684363</p>
<p style="margin: 2px 0; font-size: 9px; font-weight: 900;">${new Date().toLocaleString()}</p>
</center>

<div style="margin-top: 10px; border-bottom: 2px solid #000; padding-bottom: 5px; font-size: 11px; font-weight: 900;">
<p style="margin: 2px 0;">Customer Name: ${name}</p>
<p style="margin: 2px 0;">Customer Number: ${phone}</p>
</div>

<table style="width: 100%; font-size: 10px; border-collapse: collapse; margin-top: 5px;">
<thead>
<tr style="border-bottom: 2px solid #000;">
<th style="text-align: left; padding: 2px 0; font-weight: 900;">Item Description</th>
<th style="text-align: center; padding: 2px 0; width: 10%; font-weight: 900;">Qty</th>
<th style="text-align: right; padding: 2px 0; width: 20%; font-weight: 900;">Price</th>
<th style="text-align: right; padding: 2px 0; width: 25%; font-weight: 900;">Total</th>
</tr>
</thead>
<tbody>
<tr style="border-bottom: 2px solid #000;">
<td style="text-align: left; padding: 2px 0; font-weight: 900;">${prod}</td>
<td style="text-align: center; padding: 2px 0; font-weight: 900;">${qty}</td>
<td style="text-align: right; padding: 2px 0; font-weight: 900;">${price}</td>
<td style="text-align: right; padding: 2px 0; font-weight: 900;">${price}</td>
</tr>
<tr style="border-bottom: 2px solid #000;">
<td style="text-align: left; padding: 2px 0; font-weight: 900;">Delivery</td>
<td style="text-align: center; padding: 2px 0; font-weight: 900;">-</td>
<td style="text-align: right; padding: 2px 0; font-weight: 900;">${del}</td>
<td style="text-align: right; padding: 2px 0; font-weight: 900;">${del}</td>
</tr>
</tbody>
</table>

<div style="border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 5px 0; margin-top: 5px; margin-bottom: 10px;">
<div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 900;">
<span>GRAND TOTAL:</span>
<span>Rs. ${total}</span>
</div>
</div>

<ul style="margin: 5px 0; padding-left: 15px; text-align: right; direction: rtl; font-size: 10px; font-weight: 900; font-family: 'Amiri', serif;">
    <li>پینل کی صرف چیک وارنٹی ہوگی</li>
    <li>گلاس چینج کرتے وقت ٹوٹ گیا تو شاپ والا ذمہ دار نہیں ہوگا</li>
    <li>سامان کی واپسی یا تبدیلی بل کے بغیر نہیں ہوگی</li>
    <li>سامان کی واپسی یا تبدیلی اسی تاریخ میں ہوگی، اگلے دن میں کوئی تبدیلی یا واپسی نہیں</li>
</ul>

<div style="text-align: center; margin-top: 10px; border-top: 1px dashed #000; padding-top: 5px;">
<p style="margin: 2px 0; font-size: 11px; font-weight: 900;">Salesman: Arslan</p>
<p style="margin-top: 5px; font-size: 9px; font-weight: 900;">Developed By Moosa: 03414545245</p>
</div>
</div>
`;

const prArea = document.getElementById('print-area');
prArea.innerHTML = billHtml;
prArea.classList.remove('hidden');
setTimeout(() => {
window.print();
prArea.classList.add('hidden');
closeModal('bill-modal');
}, 150);
}
}

window.markOrderDone = async (id) => {
const snap = await get(ref(db, `orders/${id}`));
if(!snap.exists()) return;
const o = snap.val();

let buyPrice = 0;
const pMatch = Object.values(allProducts).find(p => p.name === o.prodName);
if(pMatch) buyPrice = (parseFloat(pMatch.buyPrice) || 0) * o.qty;
const total = parseFloat(o.total) || 0;

await push(ref(db, 'sales'), {
ts: Date.now(),
type: 'ORDER',
prodName: o.prodName,
qty: o.qty,
total: total,
profit: total - buyPrice,
customerName: o.userName, // Save for Khata
phone: o.phone // Save for Khata
});

// --- AUTO DEDUCT STOCK (REAL TIME) ---
const pKey = Object.keys(allProducts).find(k => allProducts[k].name === o.prodName);
if(pKey) {
    const oldQty = parseInt(allProducts[pKey].qty) || 0;
    const soldQty = parseInt(o.qty) || 1;
    let newQty = oldQty - soldQty;
    if(newQty < 0) newQty = 0;
    
    let updates = { qty: newQty };
    if(newQty === 0) updates.status = 'sold_out';
    
    update(ref(db, `products/${pKey}`), updates);
}

await remove(ref(db, `orders/${id}`));
}

window.deleteOrderFromModal = () => {
const id = document.getElementById('bill-order-id').value;
if(confirm("Permanently delete this order?")) {
remove(ref(db, `orders/${id}`));
closeModal('bill-modal');
}
}

// --- Chat Logic REWRITTEN FOR NOTIFICATIONS ---
function loadMessages() {
    onValue(ref(db, 'messages'), async (snap) => {
        const list = document.getElementById('mList'); 
        if(!list) return;
        const data = snap.val();
        allMessages = data || {}; // Store globally
        const badge = document.getElementById('st-msg-badge'); 
        
        let content = `
        <div onclick="openAdminChat('broadcast', '📢 BROADCAST TO ALL')" class="bg-indigo-900/40 p-5 rounded-2xl border-2 border-indigo-500 flex justify-between items-center cursor-pointer active:bg-indigo-800 transition hover:shadow-lg mb-4">
            <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xl">📢</div>
                <div>
                    <h4 class="font-black text-lg text-white">Broadcast Message</h4>
                    <p class="text-xs text-indigo-300 font-bold uppercase tracking-wide">Send message to all users</p>
                </div>
            </div>
        </div>
        `;

        if(!data) {
            list.innerHTML = content;
            badge.style.display = "none";
            return;
        }

        let globalNewMsgCount = 0;

        // Iterate users to build list AND check read status
        const users = Object.keys(data);
        
        // We need user names, so get all users once if possible or individually
        const userSnap = await get(ref(db, 'users'));
        const allUserDetails = userSnap.val() || {};

        for(const uid of users) {
            const msgs = data[uid];
            const msgKeys = Object.keys(msgs);
            const msgCount = msgKeys.length;
            const uName = allUserDetails[uid] ? allUserDetails[uid].username : "Unknown User";
            
            // Check read status from LocalStorage
            const readCount = parseInt(localStorage.getItem('read_count_' + uid)) || 0;
            
            // Check Last Message Sender
            const lastMsgKey = msgKeys[msgKeys.length - 1];
            const lastMsg = msgs[lastMsgKey];
            const isFromUser = lastMsg.sender !== 'admin';
            
            // Only flag as new if count increased AND last msg is from user
            const hasNew = (msgCount > readCount) && isFromUser;
            
            if(hasNew) globalNewMsgCount++;

            content += `
            <div onclick="openAdminChat('${uid}', '${uName}')" class="bg-white/5 p-4 rounded-2xl border border-slate-700 flex justify-between items-center cursor-pointer active:bg-slate-700 transition hover:shadow-md hover:border-indigo-500 relative">
                <div id="msg-badge-${uid}" class="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full animate-pulse border-2 border-slate-800" style="display:${hasNew ? 'block' : 'none'}"></div>
                <div class="flex items-center gap-4">
                    <div class="w-12 h-12 bg-indigo-900/30 rounded-full flex items-center justify-center text-indigo-400 font-bold text-xl">${uName.charAt(0).toUpperCase()}</div>
                    <div>
                        <h4 class="font-bold text-base text-white">${uName}</h4>
                        <p class="text-xs ${hasNew ? 'text-white font-bold' : 'text-slate-500'} font-medium uppercase tracking-wide">
                            ${hasNew ? 'New Message' : 'Tap to chat'}
                        </p>
                    </div>
                </div>
            </div>
            `;
        }

        list.innerHTML = content;

        // Update Settings Badge (Only show if there are actual new unread messages)
        if(globalNewMsgCount > 0 && document.getElementById('view-msg').style.display === 'none') {
            badge.innerText = "!";
            badge.style.display = "flex";
        } else {
            badge.style.display = "none";
        }
    });
}

window.openAdminChat = async (uid, name) => {
    document.getElementById('chat-target-uid').value = uid;
    document.getElementById('chat-user-title').innerText = name;
    document.getElementById('chat-modal').style.display = 'flex';
    document.body.style.overflow = 'hidden';

    const area = document.getElementById('chat-area');

    if(uid === 'broadcast') {
        area.innerHTML = "<div class='text-center text-slate-500 text-xs p-10 font-bold uppercase tracking-widest'>Broadcast Mode: Your message will be sent to every registered user's chat. History is not visible here.</div>";
        return;
    }

    // UPDATE NOTIFICATION STATUS IMMEDIATELY
    if(allMessages[uid]) {
        const count = Object.keys(allMessages[uid]).length;
        localStorage.setItem('read_count_' + uid, count);
        
        // Hide badge for this specific user manually in DOM
        const badge = document.getElementById(`msg-badge-${uid}`);
        if(badge) badge.style.display = 'none';
        
        // Re-check global badge manually (simple check)
        const allBadges = document.querySelectorAll('[id^="msg-badge-"]');
        let anyVisible = false;
        allBadges.forEach(b => {
             if(b.style.display !== 'none' && b.id !== `msg-badge-${uid}`) anyVisible = true;
        });
        const globalBadge = document.getElementById('st-msg-badge');
        if(!anyVisible) globalBadge.style.display = 'none';
    }

    onValue(ref(db, `messages/${uid}`), (snap) => {
        area.innerHTML = "";
        const msgs = snap.val();
        if(msgs) {
            let content = "";
            let count = 0;
            Object.values(msgs).forEach(m => {
                count++;
                content += `<div class="${m.sender === 'admin' ? 'chat-bubble-admin' : 'chat-bubble-user'}">${m.text}</div>`;
            });
            area.innerHTML = content;
            area.scrollTop = area.scrollHeight;
        }
    });
};

window.sendAdminMsg = async () => {
const uid = document.getElementById('chat-target-uid').value;
const txt = document.getElementById('chat-input').value;
if(!txt) return;

if(uid === 'broadcast') {
    const userSnap = await get(ref(db, 'users'));
    const users = userSnap.val() || {};
    const promises = Object.keys(users).map(userId => {
        return push(ref(db, `messages/${userId}`), { text: txt, sender: 'admin', ts: Date.now(), isBroadcast: true });
    });
    await Promise.all(promises);
    showError("Broadcast Sent Successfully!");
} else {
    await push(ref(db, `messages/${uid}`), { text: txt, sender: 'admin', ts: Date.now() });
}
document.getElementById('chat-input').value = "";
};

// --- Users / KHATA Logic ---
function loadUsers() {
onValue(ref(db, 'users'), (snap) => {
const list = document.getElementById('uList'); if(!list) return;
const data = snap.val(); 
const badge = document.getElementById('st-req-badge'); // New Settings Badge
const mainBadge = document.getElementById('mn-req-badge'); // Main Header Badge
let pendingCount = 0;
let content = "";

if(!data) { list.innerHTML = "<p class='col-span-full text-center text-slate-500 py-10'>No registered users.</p>"; badge.style.display="none"; mainBadge.style.display="none"; return; }

Object.keys(data).forEach(id => {
const u = data[id];
if(u.status === 'pending') pendingCount++;

// Last active display logic
const lastActive = u.lastOnline ? new Date(u.lastOnline).toLocaleDateString() : 'N/A';
const showPrice = u.showPrices !== false; 

content += `
<div class="card-item group">
<div class="w-full flex flex-col items-center">
<div class="prod-icon transition group-hover:bg-indigo-600 group-hover:text-white">
<div class="w-12 h-12 bg-indigo-900/30 rounded-full flex items-center justify-center font-bold text-white text-xl uppercase transition group-hover:bg-white/20">
${u.username.charAt(0)}
</div>
</div>
<h4 class="font-black text-sm leading-tight mb-2 truncate w-full text-center">${u.username}</h4>
<div class="flex gap-1 mb-3 flex-wrap justify-center">
<span class="text-[9px] bg-slate-700 px-2 py-0.5 rounded text-slate-300 uppercase font-bold tracking-wide border border-slate-600">${u.number}</span>
<span class="text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider border ${u.status==='pending'?'bg-amber-900/40 text-amber-500 border-amber-900':'bg-emerald-900/40 text-emerald-500 border-emerald-900'}">${u.status}</span>
</div>
</div>

<div class="w-full bg-slate-900 p-2 rounded-lg mb-3 text-[10px] font-bold text-slate-400 flex justify-between items-center border border-slate-700 mt-auto">
<div class="flex flex-col text-center w-1/2 border-r border-slate-700">
<span class="text-slate-500 text-[8px] uppercase">Pass</span>
<span class="text-white">${u.password}</span>
</div>
<div class="flex flex-col text-center w-1/2">
<span class="text-slate-500 text-[8px] uppercase">Active</span>
<span class="text-white">${lastActive}</span>
</div>
</div>

<div class="w-full grid grid-cols-2 gap-2 mt-2">
<button onclick="openKhata('${id}', '${u.number}', '${u.username}')" class="col-span-2 bg-indigo-600 text-white py-2 rounded-lg text-[10px] font-bold shadow-md hover:bg-indigo-700 transition">KHATA / LEDGER</button>
<button onclick="togglePriceVis('${id}')" class="bg-slate-700 border border-slate-600 hover:bg-slate-600 text-white py-2 rounded-lg text-[10px] font-bold transition">${showPrice ? 'HIDE PRICE' : 'SHOW PRICE'}</button>
<button onclick="updateStat('${id}','${u.status==='pending'?'approved':'pending'}')" class="bg-slate-700 border border-slate-600 hover:bg-slate-600 text-white py-2 rounded-lg text-[10px] font-bold transition">${u.status==='pending'?'APPROVE':'STOP'}</button>
<button onclick="openUserEdit('${id}','${u.username}','${u.number}','${u.password}')" class="bg-slate-700 border border-slate-600 hover:bg-slate-600 text-white py-2 rounded-lg text-[10px] font-bold transition">EDIT</button>
<button onclick="delUser('${id}')" class="bg-red-900/20 border border-red-900/40 hover:bg-red-900/40 text-red-400 py-2 rounded-lg text-[10px] font-bold transition">DEL</button>
</div>
</div>
`;
});

list.innerHTML = content;

if(pendingCount > 0) {
badge.innerText = pendingCount;
badge.style.display = "flex";
mainBadge.innerText = "!";
mainBadge.style.display = "flex";
} else {
badge.style.display = "none";
mainBadge.style.display = "none";
}
});
}

// --- Saved Bills Logic ---
function loadSavedBills() {
    onValue(ref(db, 'saved_bills'), (snap) => {
        const list = document.getElementById('saved-bills-list');
        const data = snap.val() || {};
        let content = "";
        
        Object.keys(data).reverse().forEach(key => {
            const b = data[key];
            const date = new Date(b.ts).toLocaleString();
            let itemsText = b.items.map(i => `${i.name} (x${i.qty})`).join(', ');
            
            content += `
            <div class="card-item group">
                <div class="w-full">
                    <div class="flex justify-between items-start mb-2">
                        <span class="text-[10px] font-bold text-slate-500 uppercase">${date}</span>
                        <button onclick="removeSavedBill('${key}')" class="text-red-400 hover:text-red-600 font-black">&times;</button>
                    </div>
                    <h4 class="font-black text-sm mb-1 truncate">${b.customerName}</h4>
                    <p class="text-[10px] text-slate-400 font-mono mb-3">${b.phone}</p>
                    <div class="bg-slate-900 p-2 rounded-lg mb-3 border border-slate-700">
                        <p class="text-[10px] text-slate-300 line-clamp-2">${itemsText}</p>
                    </div>
                </div>
                <div class="w-full bg-slate-900 p-2 rounded-lg mb-3 text-[10px] font-bold text-slate-400 flex justify-between items-center border border-slate-700 mt-auto">
                    <div class="flex flex-col text-center w-1/2 border-r border-slate-700">
                        <span class="text-slate-500 text-[8px] uppercase">Profit</span>
                        <span class="text-emerald-400">Rs. ${b.profit}</span>
                    </div>
                    <div class="flex flex-col text-center w-1/2">
                        <span class="text-slate-500 text-[8px] uppercase">Total</span>
                        <span class="text-white text-xs">Rs. ${b.total}</span>
                    </div>
                </div>
                <button onclick="printSavedBill('${key}')" class="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-[10px] font-bold shadow-md hover:bg-indigo-700 transition">PRINT AGAIN</button>
            </div>`;
        });
        list.innerHTML = content;
    });
}

window.removeSavedBill = (key) => confirm("Delete saved bill?") && remove(ref(db, `saved_bills/${key}`));

window.printSavedBill = async (key) => {
    const snap = await get(ref(db, `saved_bills/${key}`));
    const b = snap.val();
    
    let itemsHtml = b.items.map(i => `
        <tr style="border-bottom: 2px solid #000;">
        <td style="text-align: left; padding: 2px 0; font-weight: 900;">${i.name}</td>
        <td style="text-align: center; padding: 2px 0; font-weight: 900;">${i.qty}</td>
        <td style="text-align: right; padding: 2px 0; font-weight: 900;">${i.price}</td>
        <td style="text-align: right; padding: 2px 0; font-weight: 900;">${i.qty * i.price}</td>
        </tr>`).join('');

    const billHtml = `
    <div style="width: 100%; max-width: 58mm; margin: 0 auto; background: #fff; color: #000; font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 900;">
    <center>
    <div style="border: 2px solid #000; width: 45px; height: 45px; display: flex; align-items: center; justify-content: center; border-radius: 6px; margin-bottom: 5px;">
    <h1 style="font-size: 26px; font-weight: 900; margin: 0; line-height: 1;">AS</h1>
    </div>
    <h2 style="font-size: 18px; font-weight: 900; margin: 2px 0; text-transform: uppercase;">AS MOBILE SHOP</h2>
    <p style="margin: 0; font-size: 10px; font-weight: 900;">Nahar Bazar Mobile Market, Samundri</p>
    <p style="margin: 2px 0; font-size: 11px; font-weight: 900;">03481078057, 03036684363</p>
    <p style="margin: 2px 0; font-size: 9px; font-weight: 900;">${new Date(b.ts).toLocaleString()}</p>
    </center>
    <div style="margin-top: 10px; border-bottom: 2px solid #000; padding-bottom: 5px; font-size: 11px; font-weight: 900;">
    <p style="margin: 2px 0;">Customer Name: ${b.customerName}</p>
    <p style="margin: 2px 0;">Customer Number: ${b.phone}</p>
    </div>
    <table style="width: 100%; border-collapse:collapse; margin-bottom:10px;">
    <thead><tr style="border-bottom: 2px solid #000;"><th style="text-align: left; font-weight: 900;">Item</th><th style="font-weight: 900;">Qty</th><th style="font-weight: 900;">Price</th><th style="text-align: right; font-weight: 900;">Total</th></tr></thead>
    <tbody>${itemsHtml}</tbody>
    </table>
    <div style="border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 5px 0; margin: 5px 0;">
    <div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 900;"><span>GRAND TOTAL:</span><span>Rs. ${b.total}</span></div>
    </div>
    
    <ul style="margin: 5px 0; padding-left: 15px; text-align: right; direction: rtl; font-size: 10px; font-weight: 900; font-family: 'Amiri', serif;">
        <li>پینل کی صرف چیک وارنٹی ہوگی</li>
        <li>گلاس چینج کرتے وقت ٹوٹ گیا تو شاپ والا ذمہ دار نہیں ہوگا</li>
        <li>سامان کی واپسی یا تبدیلی بل کے بغیر نہیں ہوگی</li>
        <li>سامان کی واپسی یا تبدیلی اسی تاریخ میں ہوگی، اگلے دن میں کوئی تبدیلی یا واپسی نہیں</li>
    </ul>

    <div style="text-align: center; margin-top: 10px; font-size: 9px; font-weight: 900; line-height: 1.2;">
    <p>Salesman: Arslan | Developed By Moosa</p>
    </div>
    </div>`;

    const prArea = document.getElementById('print-area');
    prArea.innerHTML = billHtml;
    prArea.classList.remove('hidden');
    setTimeout(() => { window.print(); prArea.classList.add('hidden'); }, 150);
}

// --- KHATA FUNCTIONS ---

window.openKhata = (uid, phone, name) => {
document.getElementById('khata-name').innerText = name;
document.getElementById('khata-phone').innerText = phone;
const list = document.getElementById('khata-list');
list.innerHTML = '<div class="text-center py-10"><div class="loader-track"><div class="loader-fill"></div></div></div>';

let totalSpent = 0;
let totalProfit = 0;
let orderCount = 0;
let transactions = [];

// Filter all sales for this customer
// We match either by phone number OR name to be safe
// Reverse to show latest first
const salesArr = Object.values(allSalesHistory).reverse();

salesArr.forEach(s => {
if(s.phone == phone || s.customerName == name) {
orderCount++;
const t = parseFloat(s.total) || 0;
const p = parseFloat(s.profit) || 0;
totalSpent += t;
totalProfit += p;

const date = new Date(s.ts).toLocaleString();
const desc = s.type === 'POS' ? 'Store Purchase' : (s.prodName || 'Order');
const items = s.type === 'POS' ? s.items.map(i=>`${i.name} (x${i.qty})`).join(', ') : `${s.prodName} (x${s.qty})`;

transactions.push({
date: date,
items: items,
amount: t
});
}
});

// Update UI Summary
document.getElementById('khata-total').innerText = "Rs. " + totalSpent;
document.getElementById('khata-profit').innerText = "Rs. " + totalProfit;
document.getElementById('khata-count').innerText = orderCount;

// Store data for printing
khataCurrentData = {
name: name,
phone: phone,
total: totalSpent,
txs: transactions
};

// Render List
if(transactions.length === 0) {
list.innerHTML = `<div class="flex flex-col items-center justify-center h-48 text-slate-600">
<svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
<p class="text-xs font-bold uppercase tracking-widest">No Records Found</p>
</div>`;
} else {
let content = "";
transactions.forEach(t => {
content += `
<div class="flex justify-between items-center p-3 border-b border-slate-700 last:border-0 hover:bg-slate-700 transition rounded-lg">
<div class="overflow-hidden pr-3">
<p class="text-xs font-bold truncate">${t.items}</p>
<p class="text-[10px] text-slate-400 font-medium">${t.date}</p>
</div>
<div class="text-right">
<span class="block text-sm font-black text-slate-200">Rs. ${t.amount}</span>
</div>
</div>
`;
});
list.innerHTML = content;
}

document.getElementById('khata-modal').style.display = 'flex';
document.body.style.overflow = 'hidden';
}

window.printCustomerLedger = () => {
if(!khataCurrentData.name) return;
const d = khataCurrentData;

let rows = "";
d.txs.forEach(t => {
rows += `
<tr style="border-bottom: 2px solid #000;">
<td style="padding:4px; font-size:9px; text-align:left; font-weight: 900;">${t.date.split(',')[0]}</td>
<td style="padding:4px; font-size:9px; text-align:left; font-weight: 900;">${t.items}</td>
<td style="padding:4px; font-size:9px; text-align:right; font-weight: 900;">${t.amount}</td>
</tr>
`;
});

const html = `
<div style="width: 100%; max-width: 58mm; margin: 0 auto; background: #fff; color: #000; font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 900;">
<center>
<div style="border: 2px solid #000; width: 45px; height: 45px; display: flex; align-items: center; justify-content: center; border-radius: 6px; margin-bottom: 5px;">
<h1 style="font-size: 26px; font-weight: 900; margin: 0; line-height: 1;">AS</h1>
</div>
<h2 style="font-size: 18px; font-weight: 900; margin: 2px 0; text-transform: uppercase;">AS MOBILE SHOP</h2>
<p style="margin: 0; font-size: 10px; font-weight: 900;">Nahar Bazar Mobile Market, Samundri</p>
<p style="margin: 2px 0; font-size: 11px; font-weight: 900;">03481078057, 03036684363</p>
<p style="margin: 2px 0; font-size: 9px; font-weight: 900;">${new Date().toLocaleString()}</p>
</center>

<div style="margin-top: 10px; border-bottom: 2px solid #000; padding-bottom: 5px; font-size: 11px; font-weight: 900;">
<p style="margin: 2px 0;">Customer Name: ${d.name}</p>
<p style="margin: 2px 0;">Customer Number: ${d.phone}</p>
</div>

<p style="text-align:center; font-size:12px; font-weight:900; margin:10px 0; text-decoration:underline;">CUSTOMER LEDGER (KHATA)</p>

<table style="width:100%; border-collapse:collapse; margin-bottom:10px;">
<thead>
<tr style="border-bottom: 2px solid #000;">
<th style="font-size:9px; text-align:left; font-weight: 900;">Date</th>
<th style="font-size:9px; text-align:left; font-weight: 900;">Item</th>
<th style="font-size:9px; text-align:right; font-weight: 900;">Amt</th>
</tr>
</thead>
<tbody>
${rows}
</tbody>
</table>

<div style="border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 5px 0; margin-top: 5px; margin-bottom: 10px;">
<div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 900;">
<span>GRAND TOTAL:</span>
<span>Rs. ${d.total}</span>
</div>
</div>

<div style="text-align: center; margin-top: 10px; border-top: 1px dashed #000; padding-top: 5px;">
<p style="margin: 2px 0; font-size: 11px; font-weight: 900;">Salesman: Arslan</p>
<p style="margin-top: 5px; font-size: 9px; font-weight: 900;">Developed By Moosa: 03414545245</p>
</div>
</div>
`;

const prArea = document.getElementById('print-area');
prArea.innerHTML = html;
prArea.classList.remove('hidden');
setTimeout(() => {
window.print();
prArea.classList.add('hidden');
}, 150);
}

// FIX: Ensure boolean is treated correctly
window.togglePriceVis = async (uid) => {
    const userRef = ref(db, `users/${uid}`);
    const snap = await get(userRef);
    if (snap.exists()) {
        const val = snap.val();
        // Default to true if undefined, so if true we make false
        const currentStatus = val.showPrices !== false; 
        await update(userRef, { showPrices: !currentStatus });
    }
}

// --- Products Logic ---
function loadProducts() {
onValue(ref(db, 'products'), (snap) => {
const list = document.getElementById('pList'); if(!list) return;
const data = snap.val();
allProducts = data || {};
renderAdminProducts(allProducts);
renderPOSGrid();
});
}

window.getIconSvg = (type) => {
const c = "w-full h-full object-contain";
// ONLY Custom Icons Logic now, standard fallback text only if custom not found
if(customIcons[type]) {
return `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center;">${customIcons[type].svg}</div>`;
}
// Fallback if icon was removed or old data exists
return `<span class="text-xl font-black text-slate-600">AS</span>`;
}
window.renderAdminProducts = (data) => {
const list = document.getElementById('pList');

// REAL TIME ITEM COUNT UPDATE
const count = data ? Object.keys(data).length : 0;
const countEl = document.getElementById('live-item-count');
if(countEl) countEl.innerText = count;

if(!data) { list.innerHTML = "<p class='text-center text-sm text-slate-500 col-span-full py-10'>No items found.</p>"; return; }

let content = "";
Object.keys(data).forEach(key => {
const item = data[key];
const profit = (parseInt(item.price) || 0) - (parseInt(item.buyPrice) || 0);
const iconHtml = getIconSvg(item.iconType || 'mobile');
const profitColor = profit >= 0 ? 'text-emerald-400' : 'text-rose-400';
const qty = item.qty || 0;
const qtyColor = qty > 0 ? 'bg-indigo-900/40 text-indigo-400 border-indigo-900' : 'bg-red-900/40 text-red-400 border-red-900';
content += `
<div class="card-item group">
<div class="w-full flex flex-col items-center">
<div class="prod-icon transition group-hover:bg-indigo-600 group-hover:text-white">
<div class="w-full h-full flex items-center justify-center group-hover:text-white transition-colors [&>svg]:group-hover:text-white [&>div>svg]:group-hover:text-white">
${iconHtml}
</div>
</div>
<h4 class="font-black text-sm leading-tight mb-2 truncate w-full text-center">${item.name}</h4>
<div class="flex gap-1 mb-3 flex-wrap justify-center">
<span class="text-[9px] bg-slate-700 px-2 py-0.5 rounded text-slate-300 uppercase font-bold tracking-wide border border-slate-600">${item.category||'-'}</span>
<span class="text-[9px] bg-slate-700 px-2 py-0.5 rounded text-slate-300 uppercase font-bold tracking-wide border border-slate-600">${item.brand||'-'}</span>
<span class="text-[9px] ${qtyColor} px-2 py-0.5 rounded uppercase font-bold tracking-wide border">Qty: ${qty}</span>
</div>
</div>
<div class="w-full bg-slate-900 p-2 rounded-lg mb-3 text-[10px] font-bold text-slate-400 flex justify-between items-center border border-slate-700 mt-auto">
<div class="flex flex-col text-center w-1/3 border-r border-slate-700">
<span class="text-slate-500 text-[8px] uppercase">Buy</span>
<span>${item.buyPrice}</span>
</div>
<div class="flex flex-col text-center w-1/3 border-r border-slate-700">
<span class="text-slate-500 text-[8px] uppercase">Sell</span>
<span class="text-white text-xs">${item.price}</span>
</div>
<div class="flex flex-col text-center w-1/3">
<span class="text-slate-500 text-[8px] uppercase">Profit</span>
<span class="${profitColor}">${profit}</span>
</div>
</div>
<div class="w-full grid grid-cols-2 gap-2 mt-2">
<button onclick="openEdit('${key}','${item.name}','${item.desc}','${item.price}','${item.qty}','${item.status}','${item.category}','${item.brand}','${item.buyPrice}','${item.iconType}')" class="bg-slate-700 border border-slate-600 hover:bg-slate-600 text-white py-2 rounded-lg text-[10px] font-bold transition">EDIT</button>
<button onclick="delProd('${key}')" class="bg-red-900/20 border border-red-900/40 hover:bg-red-900/40 text-red-400 py-2 rounded-lg text-[10px] font-bold transition">DEL</button>
</div>
</div>
`;
});
list.innerHTML = content;
}
window.searchItems = () => {
let q = document.getElementById('prod-search').value.toLowerCase();
const filtered = {};
Object.keys(allProducts).forEach(key => {
const item = allProducts[key];
if(item.name.toLowerCase().includes(q) || (item.category||"").toLowerCase().includes(q) || (item.brand||"").toLowerCase().includes(q)) {
filtered[key] = item;
}
});
renderAdminProducts(filtered);
}

// NEW SEARCH EDIT LOGIC WITH MULTI-SAVE
window.searchEditItems = () => {
const q = document.getElementById('edit-search-bar').value.toLowerCase();
const res = document.getElementById('edit-search-res');
if(!q) { res.style.display = 'none'; return; }
res.style.display = 'block';

let content = "";
Object.keys(allProducts).forEach(key => {
const p = allProducts[key];
if(p.name.toLowerCase().includes(q)) {
content += `
<div onclick="switchEdit('${key}')" class="p-3 border-b border-slate-700 hover:bg-slate-700 cursor-pointer flex justify-between items-center transition">
<span class="text-xs font-bold text-white">${p.name}</span>
<span class="text-[10px] text-slate-400 font-mono">${p.price}</span>
</div>`;
}
});
res.innerHTML = content;
if(res.innerHTML === '') res.innerHTML = `<div class="p-3 text-xs text-slate-500 text-center">No matches</div>`;
}

window.captureCurrentEdit = () => {
// Save the currently visible form data to the queue
if(!currentEditId) return;
pendingEdits[currentEditId] = {
name: document.getElementById('edit-name').value,
desc: document.getElementById('edit-desc').value,
price: document.getElementById('edit-price').value,
qty: document.getElementById('edit-qty').value,
status: document.getElementById('edit-status').value,
category: document.getElementById('edit-cat').value,
brand: document.getElementById('edit-brand').value,
buyPrice: document.getElementById('edit-buy').value,
iconType: document.getElementById('edit-icon').value
};
}

// New Navigation Logic for Edit Modal
window.navEdit = (dir) => {
    if(!currentEditId) return;
    const keys = Object.keys(allProducts);
    const currIdx = keys.indexOf(currentEditId);
    if(currIdx === -1) return;
    
    let nextIdx = currIdx + dir;
    // Loop Logic
    if(nextIdx < 0) nextIdx = keys.length - 1;
    if(nextIdx >= keys.length) nextIdx = 0;
    
    switchEdit(keys[nextIdx]);
};

window.switchEdit = (key) => {
// 1. Capture changes of current item
captureCurrentEdit();

// 2. Load new item
const item = allProducts[key];
// Check if we have pending edits for this item, load those instead of original
const data = pendingEdits[key] || item;

currentEditId = key;
document.getElementById('edit-id').value=key;
document.getElementById('edit-name').value=data.name;
document.getElementById('edit-desc').value=data.desc;
document.getElementById('edit-price').value=data.price;
document.getElementById('edit-qty').value=data.qty||0;
document.getElementById('edit-status').value=data.status||'available';
document.getElementById('edit-cat').value=data.category||'';
document.getElementById('edit-brand').value=data.brand||'';
document.getElementById('edit-buy').value=data.buyPrice||0;
document.getElementById('edit-icon').value=data.iconType||'';
previewIcon('edit-icon', 'edit-icon-preview');
calcEditProfit();

// Reset Search
document.getElementById('edit-search-bar').value = '';
document.getElementById('edit-search-res').style.display = 'none';
}

window.calcAddProfit = () => {
const b = document.getElementById('pBuy').value || 0;
const s = document.getElementById('pPrice').value || 0;
const prof = s - b;
const el = document.getElementById('pProfitVal');
el.innerText = "Rs. " + prof;
el.className = "text-sm font-black " + (prof >= 0 ? "text-emerald-400" : "text-rose-400");
}
window.calcEditProfit = () => {
const b = document.getElementById('edit-buy').value || 0;
const s = document.getElementById('edit-price').value || 0;
const prof = s - b;
const el = document.getElementById('edit-profit');
el.innerText = prof;
el.parentElement.className = "text-xs font-bold text-right mb-4 " + (prof >= 0 ? "text-emerald-400" : "text-rose-400");
}
window.addProduct = async () => {
const n=document.getElementById('pName').value.trim();
const isDuplicate = Object.values(allProducts).some(item => item.name.toLowerCase() === n.toLowerCase());
if(isDuplicate) {
    showError("This is already in stock!");
    return;
}
const d=document.getElementById('pDesc').value,
p=document.getElementById('pPrice').value, q=document.getElementById('pQty').value,
s=document.getElementById('pStat').value, cat=document.getElementById('pCat').value,
brand=document.getElementById('pBrand').value, buy=document.getElementById('pBuy').value,
icon=document.getElementById('pIcon').value;
if(!n||!p||!cat||!brand) return showError("Missing info");
await push(ref(db, 'products'), { name:n, desc:d||'', price:p, qty:q||0, status:s, category:cat, brand:brand, buyPrice:buy||0, iconType: icon });
document.getElementById('pName').value=''; document.getElementById('pPrice').value=''; document.getElementById('pQty').value=''; document.getElementById('pBuy').value='';
};
window.openEdit = (id,n,d,p,q,s,cat,br,buy,icon) => {
// Reset Pending Edits when opening modal afresh
pendingEdits = {};
currentEditId = id;

document.getElementById('edit-id').value=id;
document.getElementById('edit-name').value=n;
document.getElementById('edit-desc').value=d;
document.getElementById('edit-price').value=p;
document.getElementById('edit-qty').value=q||0;
document.getElementById('edit-status').value=s||'available';
document.getElementById('edit-cat').value=cat||'';
document.getElementById('edit-brand').value=br||'';
document.getElementById('edit-buy').value=buy||0;
document.getElementById('edit-icon').value=icon||'';
previewIcon('edit-icon', 'edit-icon-preview');
calcEditProfit();
// Clear Search Bar
document.getElementById('edit-search-bar').value = '';
document.getElementById('edit-search-res').style.display = 'none';
document.getElementById('edit-modal').style.display='flex';
document.body.style.overflow = 'hidden';
};
window.saveEdit = async () => {
// Capture last open item
captureCurrentEdit();

// Save all items in pendingEdits
const updates = Object.keys(pendingEdits).map(key => {
return update(ref(db, `products/${key}`), pendingEdits[key]);
});

await Promise.all(updates);
closeModal('edit-modal');
pendingEdits = {}; // clear queue
};
window.openUserEdit = (id,n,nm,pw) => {
document.getElementById('user-id').value=id; document.getElementById('user-name').value=n; document.getElementById('user-num').value=nm; document.getElementById('user-pass').value=pw;
document.getElementById('user-modal').style.display='flex';
document.body.style.overflow = 'hidden';
};
window.saveUserEdit = async () => {
const id=document.getElementById('user-id').value;
await update(ref(db,`users/${id}`), { username:document.getElementById('user-name').value, number:document.getElementById('user-num').value, password:document.getElementById('user-pass').value });
closeModal('user-modal');
};
window.changeCreds = async () => {
const oe=document.getElementById('old-e').value, op=document.getElementById('old-p').value, ou=document.getElementById('old-u').value, opin=document.getElementById('old-pin').value;
const ne=document.getElementById('new-e').value, np=document.getElementById('new-p').value, nu=document.getElementById('new-u').value, npin=document.getElementById('new-pin').value;
const snap = await get(ref(db, 'admin_settings')); const creds = snap.val();
if(creds.email===oe && creds.pass===op && creds.username===ou && String(creds.pin)===opin) {
await set(ref(db, 'admin_settings'), { email:ne, pass:np, username:nu, pin:npin });
sessionStorage.removeItem('as_admin_auth'); showLogin();
} else { showError("Wrong Old Credentials"); }
};
window.closeModal = (id) => {
    document.getElementById(id).style.display='none';
    document.body.style.overflow = 'auto'; // Unlock scroll
};
window.delProd = (id) => confirm("Delete?") && remove(ref(db, `products/${id}`));
window.updateStat = (id,s) => update(ref(db, `users/${id}`), {status:s});
window.delUser = (id) => confirm("Delete User?") && remove(ref(db, `users/${id}`));

// --- NEW ICON GEN FUNCTIONS (FIXED) ---

// 1. Debounce function to prevent rapid API calls
window.debounceIconSearch = () => {
    clearTimeout(iconDebounceTimer);
    iconDebounceTimer = setTimeout(() => {
        getPremiumIcon();
    }, 500); // 500ms debounce
}

window.getPremiumIcon = async () => {
    const input = document.getElementById('genIconName').value.trim().toLowerCase();
    const preview = document.getElementById('genIconPreview');
    const codeOutput = document.getElementById('genSvgCode');
    const btn = document.querySelectorAll('.gen-btn-add')[0]; // First button

    if(!input) return;

    // Loading State
    const originalText = btn.innerText;
    btn.innerHTML = `<span style="display:inline-block; animation: spin 1s linear infinite;">⟳</span> Searching...`;
    
    // Scoped Variables
    const collections = ['lucide', 'solar', 'majesticons', 'heroicons', 'tabler'];
    let found = false;

    // Try Specific Collections
    for (let set of collections) {
        try {
            const response = await fetch(`https://api.iconify.design/${set}:${input}.svg`);
            if (response.ok) {
                const svg = await response.text();
                if(svg.includes('<svg')) {
                    preview.innerHTML = svg;
                    codeOutput.value = svg;
                    found = true;
                    break;
                }
            }
        } catch (e) { console.log("Next set..."); }
    }

    // Fallback Search
    if (!found) {
        try {
            const search = await fetch(`https://api.iconify.design/search?query=${input}&limit=1`);
            const data = await search.json();
            if (data.icons && data.icons.length > 0) {
                const svgRes = await fetch(`https://api.iconify.design/${data.icons[0]}.svg`);
                const svg = await svgRes.text();
                preview.innerHTML = svg;
                codeOutput.value = svg;
                found = true;
            }
        } catch(e) { console.log("Search failed"); }
    }

    // Feedback
    if (!found) {
        preview.innerHTML = "❌";
        codeOutput.value = "No premium icon found for this name.";
        btn.innerText = "Try Another Name";
    } else {
        btn.innerText = originalText;
    }
}

// 2. Fixed copyToMain Logic
window.copyToMain = () => {
    const name = document.getElementById('genIconName').value;
    const svg = document.getElementById('genSvgCode').value;
    const btn = document.querySelectorAll('.gen-btn-add')[1]; // Green button

    if(!name || !svg || svg.includes('No premium')) return alert("Generate a valid icon first!");

    document.getElementById('new-icon-name').value = name;
    document.getElementById('new-icon-svg').value = svg;

    // Feedback
    const oldText = btn.innerText;
    btn.innerText = "COPIED TO FORM!";
    setTimeout(() => btn.innerText = oldText, 2000);

    // Scroll to Top of sub-page
    document.getElementById('sub-icons').scrollTop = 0;
}

</div>
</div>

<!-- CUSTOMER KHATA (LEDGER) PAGE -->
<div id="khata-modal" class="modal-overlay">
<div class="modal-box flex flex-col p-0">
    <div class="bg-gradient-to-r from-indigo-700 to-indigo-900 p-6 z-10 relative overflow-hidden shrink-0">
        <div class="relative z-10 flex items-center gap-4">
            <button onclick="closeModal('khata-modal')" class="p-2 bg-white/10 rounded-xl hover:bg-white/20 text-white transition backdrop-blur-md">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </button>
            <div class="ml-2 border-l border-indigo-500 pl-4">
                <h2 id="khata-name" class="text-2xl font-black text-white tracking-tight leading-none mb-1">Customer Name</h2>
                <p id="khata-phone" class="text-indigo-200 text-sm font-mono font-bold tracking-wider">0300-0000000</p>
            </div>
        </div>
        <!-- Decorative Circle -->
        <div class="absolute -right-5 -bottom-10 w-32 h-32 bg-indigo-500/30 rounded-full blur-2xl"></div>
    </div>

    <div class="p-6 bg-slate-900 flex gap-6 border-b border-slate-700 shrink-0">
        <div class="flex-1 bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-sm text-center">
            <p class="text-[10px] text-slate-400 font-bold uppercase">Total Spent</p>
            <h3 id="khata-total" class="text-2xl font-black text-white">0</h3>
        </div>
        <div class="flex-1 bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-sm text-center">
            <p class="text-[10px] text-slate-400 font-bold uppercase">Profit Earned</p>
            <h3 id="khata-profit" class="text-2xl font-black text-emerald-400">0</h3>
        </div>
         <div class="flex-1 bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-sm text-center">
            <p class="text-[10px] text-slate-400 font-bold uppercase">Orders</p>
            <h3 id="khata-count" class="text-2xl font-black text-indigo-400">0</h3>
        </div>
    </div>

    <div id="khata-list" class="flex-1 p-6 overflow-y-auto space-y-2 bg-slate-800">
        <!-- Transactions go here -->
    </div>

    <div class="p-6 bg-slate-800 border-t border-slate-700 shrink-0">
        <button onclick="printCustomerLedger()" class="w-full bg-slate-900 border border-slate-700 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-black transition transform active:scale-95 flex items-center justify-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            PRINT FULL LEDGER BILL
        </button>
    </div>
</div>
</div>

<!-- Order Bill & Delivery Page -->
<div id="bill-modal" class="modal-overlay">
<div class="modal-box">
<div class="flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
    <button onclick="closeModal('bill-modal')" class="btn-close-styled">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
        <span>Close</span>
    </button>
    <h2 class="text-2xl font-black tracking-tight">Order Action</h2>
</div>
<p class="text-xs text-slate-500 mb-6 font-medium uppercase tracking-wide">Process Customer Order</p>

<input type="hidden" id="bill-order-id">
<div class="max-w-3xl mx-auto">
<div class="bg-white/5 p-6 rounded-xl mb-5 border border-slate-700">
<div class="flex justify-between gap-4 mb-4">
<input type="text" id="bill-cust-name-inp" class="text-lg font-bold text-white bg-transparent outline-none border-b border-dashed border-slate-600 w-[60%] placeholder-slate-500" placeholder="Name">
<input type="text" id="bill-cust-phone-inp" class="text-lg text-slate-400 bg-transparent outline-none border-b border-dashed border-slate-600 w-35%] text-right font-mono placeholder-slate-500" placeholder="Phone">
</div>
<input type="text" id="bill-cust-addr-inp" class="text-sm text-slate-400 mt-2 bg-transparent outline-none border-b border-dashed border-slate-600 w-full placeholder-slate-500" placeholder="Address">
</div>

<label class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Product</label>
<input id="bill-item-name" type="text" class="inp bg-slate-900 text-white">

<div class="flex gap-6">
<div class="flex-1">
<label class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Qty</label>
<input id="bill-qty" type="number" class="inp bg-slate-900" oninput="calcOrderTotal()">
</div>
<div class="flex-1">
<label class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Price (Edit)</label>
<input id="bill-price" type="number" class="inp border-slate-600 focus:border-indigo-600 font-bold" oninput="calcOrderTotal()">
</div>
</div>

<label class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Delivery Charges</label>
<input id="bill-delivery" type="number" value="0" class="inp border-slate-600 focus:border-indigo-600 font-bold" oninput="calcOrderTotal()">

<div class="flex justify-between items-center border-t border-dashed border-slate-600 pt-6 mt-6">
<span class="font-bold text-lg text-slate-400 uppercase">Total Payable</span>
<span id="bill-final-total" class="font-black text-4xl tracking-tight text-white">0</span>
</div>

<div class="flex gap-4 mt-8">
<button onclick="deleteOrderFromModal()" class="w-20 bg-red-900/20 border border-red-900/50 text-red-500 rounded-xl flex items-center justify-center hover:bg-red-900/40 transition">
<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
</button>
<button onclick="markOrderDoneFromModal()" class="flex-1 bg-green-600 text-white py-4 rounded-xl text-sm font-bold shadow-lg hover:shadow-green-500/30 transition transform active:scale-95">MARK DONE</button>
<button onclick="printOrderReceipt()" class="flex-1 bg-slate-700 border border-slate-600 text-white py-4 rounded-xl text-sm font-bold shadow-lg hover:bg-slate-600 transition transform active:scale-95">BILL & DELIVER</button>
</div>
</div>
</div>
</div>

<!-- Chat Page -->
<div id="chat-modal" class="modal-overlay">
<div class="modal-box flex flex-col p-0 overflow-hidden">
<div class="bg-gradient-to-r from-indigo-600 to-indigo-800 p-5 text-white flex justify-between items-center shadow-md z-10 shrink-0">
<div class="flex items-center gap-4">
    <button onclick="closeModal('chat-modal')" class="p-2 bg-white/20 rounded-xl hover:bg-white/30 text-white transition backdrop-blur-md">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
    </button>
    <div>
    <h3 id="chat-user-title" class="font-bold text-lg leading-none">Chat</h3>
    <p class="text-[10px] text-indigo-200 mt-1 font-medium uppercase tracking-wide">Live Conversation</p>
    </div>
</div>
</div>
<div id="chat-area" class="flex-1 bg-slate-900 p-6 overflow-y-auto flex flex-col gap-2 scroll-smooth"></div>
<div class="p-6 bg-slate-800 border-t border-slate-700 flex gap-4 items-center shrink-0">
<input id="chat-input" type="text" placeholder="Type a message..." class="flex-1 bg-slate-900 p-4 rounded-2xl text-sm outline-none border border-slate-700 focus:bg-slate-900 focus:border-indigo-500 transition text-white">
<input type="hidden" id="chat-target-uid">
<button onclick="sendAdminMsg()" class="bg-indigo-600 text-white p-4 rounded-2xl hover:bg-indigo-700 transition transform active:scale-95 shadow-lg">
<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
</button>
</div>
</div>
</div>

<!-- Sub Pages -->
<div id="sub-stats" class="sub-page">
    <div class="sub-header flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
    <button onclick="closeSubPage()" class="btn-close-styled">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        <span>Back</span>
    </button>
    <h2 class="text-2xl font-black tracking-tight">Live Analytics</h2>
    </div>
    <div class="bg-white/5 p-6 rounded-3xl shadow-sm border border-slate-700">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
            <div class="bg-slate-900 p-6 rounded-2xl border border-slate-700">
                <p class="text-[10px] font-bold text-slate-400 uppercase">Total Users</p>
                <h3 id="stat-total-users" class="text-3xl font-black text-white">0</h3>
            </div>
             <div class="bg-emerald-900/20 p-6 rounded-2xl border border-emerald-900/50">
                <p class="text-[10px] font-bold text-emerald-400 uppercase">Online Now</p>
                <h3 id="stat-online-users" class="text-3xl font-black text-emerald-400">0</h3>
            </div>
            <div class="bg-indigo-900/20 p-6 rounded-2xl border border-indigo-900/50">
                <p class="text-[10px] font-bold text-indigo-400 uppercase">Total Visits</p>
                <h3 id="stat-total-visits" class="text-3xl font-black text-indigo-400">0</h3>
            </div>
            <div class="bg-orange-900/20 p-6 rounded-2xl border border-orange-900/50">
                <p class="text-[10px] font-bold text-orange-400 uppercase">Today's Opens</p>
                <h3 id="stat-today-opens" class="text-3xl font-black text-orange-400">0</h3>
            </div>
        </div>

        <h3 class="font-bold text-white mb-3 border-b border-slate-700 pb-2">Active Users</h3>
        <div id="stat-online-list" class="space-y-2 mb-6 max-h-40 overflow-y-auto">
            <p class="text-xs text-slate-500">No active users currently.</p>
        </div>

        <h3 class="font-bold text-white mb-3 border-b border-slate-700 pb-2">Activity Log</h3>
        <div id="stat-logs" class="space-y-2 max-h-60 overflow-y-auto">
            <!-- Logs injected here -->
        </div>
    </div>
</div>

<div id="sub-add-prod" class="sub-page">
<div class="sub-header flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
<button onclick="closeSubPage()" class="btn-close-styled">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
    <span>Back</span>
</button>
<h2 class="text-2xl font-black tracking-tight">Add Product</h2>
</div>
<div class="bg-white/5 p-6 rounded-3xl shadow-sm border border-slate-700 max-w-4xl mx-auto">
<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
    <div>
        <input id="pName" type="text" placeholder="Product Name" class="inp font-semibold">
        <!-- Moved Buy/Sell Here -->
        <div class="flex gap-3">
            <input id="pBuy" type="number" placeholder="Buy Price" class="inp" oninput="calcAddProfit()">
            <input id="pPrice" type="number" placeholder="Sell Price" class="inp" oninput="calcAddProfit()">
        </div>
        <!-- Moved Quantity Here -->
        <input id="pQty" type="number" placeholder="Qty" class="inp">
    </div>
    <div>
        <input id="pDesc" type="text" placeholder="Description" class="inp">
        <!-- Moved Category/Brand Here -->
        <div class="flex gap-3">
            <select id="pCat" class="inp flex-1 cursor-pointer"><option>Category</option></select>
            <select id="pBrand" class="inp flex-1 cursor-pointer"><option>Brand</option></select>
        </div>
        
        <div class="flex justify-between items-center mb-4 px-1">
        <span class="text-xs text-slate-500 font-bold uppercase">Profit Calc</span>
        <span id="pProfitVal" class="text-sm font-black text-gray-300">Rs. 0</span>
        </div>
        
        <!-- Moved Icon Select Here -->
        <div class="flex gap-3">
             <select id="pIcon" class="inp cursor-pointer flex-[2]" onchange="previewIcon('pIcon', 'add-icon-preview')"></select>
             <select id="pStat" class="inp cursor-pointer flex-1"><option value="available">Available</option><option value="sold_out">Sold Out</option></select>
        </div>
        <div id="add-icon-preview" class="w-full h-16 flex items-center justify-center bg-white/5 mb-4 rounded-xl border border-dashed border-slate-700 transition-all">
        <span class="text-xs text-slate-500 font-medium">Preview</span>
        </div>
    </div>
</div>
<button onclick="addProduct()" class="w-full bg-gradient-to-r from-slate-700 to-slate-900 border border-slate-600 text-white font-bold py-4 rounded-xl mt-4 text-sm shadow-xl hover:shadow-2xl transition transform active:scale-95 tracking-wide">ADD PRODUCT</button>
</div>
</div>

<div id="sub-report" class="sub-page">
<div class="sub-header flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
<button onclick="closeSubPage()" class="btn-close-styled">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
    <span>Back</span>
</button>
<h2 class="text-2xl font-black tracking-tight">Order Report</h2>
</div>
<div class="bg-white/5 p-6 rounded-3xl shadow-sm border border-slate-700 max-w-5xl mx-auto">
<!-- Real Time Stats -->
<div id="report-stats" class="grid grid-cols-3 gap-6 mb-8">
<!-- Injected by JS -->
</div>

<div class="flex justify-between items-center mb-4 mt-6">
<h3 class="font-bold text-lg">Sales History</h3>
<div class="flex gap-2 items-center">
<span class="text-[10px] uppercase font-bold text-slate-500">Filter By Date:</span>
<input type="date" id="report-date-filter" onchange="loadRealTimeReport()" class="bg-slate-800 text-white border border-slate-600 rounded-lg p-2 text-xs outline-none focus:border-indigo-500">
</div>
</div>

<div id="report-list" class="space-y-3">
<!-- Injected by JS -->
</div>
</div>
</div>

<!-- Saved Bills Page -->
<div id="sub-saved-bills" class="sub-page">
<div class="sub-header flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
<button onclick="closeSubPage()" class="btn-close-styled">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
    <span>Back</span>
</button>
<h2 class="text-2xl font-black tracking-tight">Saved Bills</h2>
</div>
<div class="bg-white/5 p-6 rounded-3xl shadow-sm border border-slate-700 max-w-6xl mx-auto">
<div id="saved-bills-list" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-20">
<!-- Injected by JS -->
</div>
</div>
</div>

<!-- Stock Report Page -->
<div id="sub-stock" class="sub-page">
<div class="sub-header flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
<button onclick="closeSubPage()" class="btn-close-styled">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
    <span>Back</span>
</button>
<h2 class="text-2xl font-black tracking-tight">Stock Analysis</h2>
</div>
<div class="bg-white/5 p-6 rounded-3xl shadow-sm border border-slate-700 max-w-5xl mx-auto">
    
<div class="flex justify-between items-center mb-6">
<p class="text-xs text-slate-500 font-bold uppercase tracking-wider">Inventory Overview</p>
<select id="stock-cat-filter" onchange="calcStockReport()" class="bg-slate-800 text-white p-2 rounded-lg border border-slate-600 text-xs font-bold outline-none">
    <option value="">All Categories</option>
</select>
</div>

<div class="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
<div class="bg-gradient-to-br from-violet-600 to-indigo-600 text-white p-6 rounded-2xl shadow-xl">
<p class="text-[10px] font-bold uppercase opacity-70 mb-1">Total Stock Value</p>
<h2 id="stk-val" class="text-2xl font-black tracking-tight">Rs. 0</h2>
</div>

<div class="bg-emerald-600 text-white p-6 rounded-2xl shadow-lg">
<p class="text-[10px] font-bold uppercase opacity-80 mb-1">Potential Profit</p>
<h3 id="stk-prof" class="text-2xl font-black">Rs. 0</h3>
</div>

<div class="bg-slate-700 border border-slate-600 p-6 rounded-2xl">
<p class="text-[10px] font-bold text-slate-400 uppercase mb-1">Unique Items</p>
<h3 id="stk-items" class="text-2xl font-black text-white">0</h3>
</div>

<div class="bg-orange-600/90 text-white p-6 rounded-2xl border border-orange-500">
<p class="text-[10px] font-bold uppercase opacity-80 mb-1">Total Quantity</p>
<h3 id="stk-qty-total" class="text-2xl font-black">0</h3>
</div>
</div>

<h3 class="font-bold mb-3 mt-8">All Items</h3>
<div id="stock-list" class="space-y-3">
<!-- List of all items in stock with values -->
</div>
</div>
</div>

<div id="sub-cats" class="sub-page">
<div class="sub-header flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
<button onclick="closeSubPage()" class="btn-close-styled">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
    <span>Back</span>
</button>
<h2 class="text-2xl font-black tracking-tight">Categories</h2>
</div>
<div class="bg-white/5 p-6 rounded-3xl shadow-sm border border-slate-700 max-w-3xl mx-auto">
<div id="set-cat-list" class="flex flex-wrap gap-2 mb-6"></div>
<div class="flex gap-2">
<input id="new-cat" type="text" placeholder="New Category" class="inp mb-0">
<button onclick="addSetting('categories', 'new-cat')" class="bg-indigo-600 text-white rounded-xl px-6 font-bold hover:bg-indigo-700 transition shadow-lg">+</button>
</div>
</div>
</div>

<div id="sub-brands" class="sub-page">
<div class="sub-header flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
<button onclick="closeSubPage()" class="btn-close-styled">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
    <span>Back</span>
</button>
<h2 class="text-2xl font-black tracking-tight">Brands</h2>
</div>
<div class="bg-white/5 p-6 rounded-3xl shadow-sm border border-slate-700 max-w-3xl mx-auto">
<div id="set-brand-list" class="flex flex-wrap gap-2 mb-6"></div>
<div class="flex gap-2">
<input id="new-brand" type="text" placeholder="New Brand" class="inp mb-0">
<button onclick="addSetting('brands', 'new-brand')" class="bg-indigo-600 text-white rounded-xl px-6 font-bold hover:bg-indigo-700 transition shadow-lg">+</button>
</div>
</div>
</div>

<div id="sub-icons" class="sub-page">
<div class="sub-header flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
<button onclick="closeSubPage()" class="btn-close-styled">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
    <span>Back</span>
</button>
<h2 class="text-2xl font-black tracking-tight">Manage Icons</h2>
</div>
<div class="bg-white/5 p-6 rounded-3xl shadow-sm border border-slate-700 max-w-4xl mx-auto">
<p class="text-xs text-slate-500 mb-4 font-medium uppercase tracking-wide">Current Icons</p>
<div id="set-icon-list" class="grid grid-cols-6 gap-4 mb-6"></div>

<div class="bg-white/5 p-6 rounded-2xl border border-slate-700">
<input id="new-icon-name" type="text" placeholder="Icon Name (e.g., Laptop)" class="inp">
<textarea id="new-icon-svg" rows="3" placeholder="Paste <svg> code here..." class="inp h-auto font-mono text-xs"></textarea>
<button onclick="addIconSetting()" class="w-full bg-slate-700 border border-slate-600 text-white rounded-xl py-4 font-bold mt-2 text-sm shadow-lg hover:shadow-xl transition transform active:scale-95">ADD ICON</button>
</div>

<!-- ICON PRO GENERATOR INSERTED HERE -->

<div class="gen-card">
<div class="gen-header-text">Generate Icon (Auto)</div>
<!-- Added onkeyup for debounce -->
<input type="text" id="genIconName" class="gen-input-box" placeholder="Icon Name (e.g. Camera, Home)" onkeyup="debounceIconSearch()">
<p class="gen-hint">Try: <b>"camera"</b>, <b>"user"</b>, <b>"settings"</b></p>
<div id="genIconPreview">
    <span style="color: #64748b; font-size: 12px;">PREVIEW</span>
</div>
<textarea id="genSvgCode" class="gen-code-area" readonly placeholder="SVG code will auto-generate..."></textarea>
<button class="gen-btn-add" onclick="getPremiumIcon()">Generate SVG</button>
<button class="gen-btn-add" style="margin-top:10px; background:#10b981; color:#fff;" onclick="copyToMain()">Copy to Add Form</button>
</div>
</div>
</div>

<div id="sub-security" class="sub-page">
<div class="sub-header flex items-center gap-4 mb-6 border-b border-slate-700 pb-4">
<button onclick="closeSubPage()" class="btn-close-styled">
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
    <span>Back</span>
</button>
<h2 class="text-2xl font-black tracking-tight">Security</h2>
</div>
<div class="bg-white/5 p-6 rounded-3xl shadow-sm border border-slate-700 max-w-3xl mx-auto">
<div class="mb-4">
<label class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">Current Credentials</label>
<div class="grid grid-cols-2 gap-3 mb-3">
<input id="old-e" type="text" placeholder="Old Email" class="inp">
<input id="old-p" type="password" placeholder="Old Password" class="inp">
<input id="old-u" type="text" placeholder="Old Username" class="inp">
<input id="old-pin" type="number" placeholder="Old Pin" class="inp">
</div>
</div>
<hr class="my-6 border-slate-700">
<div class="mb-4">
<label class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">New Credentials</label>
<div class="grid grid-cols-2 gap-3 mb-3">
<input id="new-e" type="text" placeholder="New Email" class="inp">
<input id="new-p" type="text" placeholder="New Password" class="inp">
<input id="new-u" type="text" placeholder="New Username" class="inp">
<input id="new-pin" type="number" placeholder="New Pin" class="inp">
</div>
</div>
<button onclick="changeCreds()" class="w-full bg-slate-700 border border-slate-600 text-white font-bold py-4 rounded-xl mt-2 text-sm shadow-xl hover:shadow-2xl transition transform active:scale-95">UPDATE ALL CREDENTIALS</button>
</div>
</div>

<script type="module" src="script.js"></script>

</body>
</html>