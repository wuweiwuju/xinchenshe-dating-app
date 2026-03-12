// API基础URL配置
// 使用ngrok公网地址，全球可访问
const SERVER_URL = 'https://infertilely-uncrystallized-langston.ngrok-free.dev';
const API_URL = SERVER_URL + '/api';

// WebSocket连接
let socket = null;

// 未读消息红点管理（本地状态）
let hasUnreadMessages = false;

// ==================== Toast通知系统 ====================

const Toast = {
    container: null,
    
    init() {
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.className = 'toast-container';
            document.body.appendChild(this.container);
        }
    },
    
    show(message, type = 'info', duration = 3000) {
        this.init();
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };
        
        toast.innerHTML = `
            <div class="toast-icon">${icons[type] || icons.info}</div>
            <div class="toast-content">
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close">×</button>
        `;
        
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.onclick = () => this.hide(toast);
        
        this.container.appendChild(toast);
        
        if (duration > 0) {
            setTimeout(() => this.hide(toast), duration);
        }
        
        return toast;
    },
    
    hide(toast) {
        toast.classList.add('hiding');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    },
    
    success(message, duration) {
        return this.show(message, 'success', duration);
    },
    
    error(message, duration) {
        return this.show(message, 'error', duration);
    },
    
    warning(message, duration) {
        return this.show(message, 'warning', duration);
    },
    
    info(message, duration) {
        return this.show(message, 'info', duration);
    }
};

// ==================== 成功动效 ====================

function showSuccessAnimation() {
    const checkmark = document.createElement('div');
    checkmark.className = 'success-checkmark';
    document.body.appendChild(checkmark);
    
    setTimeout(() => {
        checkmark.remove();
    }, 800);
}

// ==================== 表情选择器功能 ====================

// 96个常用表情
const emojis = [
    '😊', '😂', '🤣', '😍', '🥰', '😘', '😜', '😎',
    '😭', '😢', '😤', '😡', '🤔', '😴', '🥱', '😱',
    '🤗', '🤭', '🤫', '🤥', '😇', '🥳', '🤩', '😏',
    '👍', '👎', '👏', '🙏', '💪', '👊', '✌️', '🤞',
    '❤️', '💕', '💖', '💗', '💓', '💝', '💘', '💋',
    '🌹', '🎁', '🎂', '🎉', '🎊', '🎈', '✨', '🌟',
    '⭐', '💫', '🌙', '☀️', '🌈', '☁️', '⛈️', '❄️',
    '🔥', '💧', '🌊', '🍀', '🌸', '🌺', '🌻', '🌷',
    '🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍑',
    '🍕', '🍔', '🍟', '🌭', '🍿', '🧁', '🍰', '🎂',
    '☕', '🍵', '🥤', '🍷', '🍺', '🥂', '🍻', '🥃',
    '⚽', '🏀', '🎾', '🏐', '🎱', '🎮', '🎯', '🎲'
];

// 创建表情选择器HTML
function createEmojiPickerHTML() {
    return `
        <div class="emoji-picker-header">
            <span>选择表情</span>
            <button class="emoji-picker-close" onclick="toggleEmojiPicker()">×</button>
        </div>
        <div class="emoji-picker-body">
            ${emojis.map(emoji => `<span class="emoji-item" onclick="insertEmoji('${emoji}')">${emoji}</span>`).join('')}
        </div>
    `;
}

// 切换表情选择器显示/隐藏
function toggleEmojiPicker() {
    const picker = document.getElementById('emoji-picker');
    if (!picker) return;
    
    if (picker.style.display === 'none' || !picker.style.display) {
        picker.style.display = 'block';
        picker.style.animation = 'slideUp 0.3s ease';
    } else {
        picker.style.animation = 'slideDown 0.3s ease';
        setTimeout(() => {
            picker.style.display = 'none';
        }, 300);
    }
}

// 插入表情到输入框
function insertEmoji(emoji) {
    const input = document.getElementById('chat-input');
    if (!input) return;
    
    // 在光标位置插入表情
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const text = input.value;
    
    input.value = text.substring(0, start) + emoji + text.substring(end);
    
    // 将光标移动到表情后面
    const newPos = start + emoji.length;
    input.setSelectionRange(newPos, newPos);
    input.focus();
    
    // 关闭表情选择器
    toggleEmojiPicker();
}

// 全局函数供HTML调用
window.toggleEmojiPicker = toggleEmojiPicker;
window.insertEmoji = insertEmoji;
window.createEmojiPickerHTML = createEmojiPickerHTML;

// ==================== 全局错误处理系统 ====================

// 全局错误处理器
window.addEventListener('error', (event) => {
    console.error('全局错误:', event.error);
    Toast.error('应用出现错误，请刷新页面重试');
});

// 未捕获的Promise错误
window.addEventListener('unhandledrejection', (event) => {
    console.error('未处理的Promise错误:', event.reason);
    Toast.error('操作失败，请稍后重试');
    event.preventDefault();
});

// 错误边界 - 包装异步函数
function withErrorBoundary(fn, errorMessage = '操作失败') {
    return async function(...args) {
        try {
            return await fn.apply(this, args);
        } catch (error) {
            console.error(`错误边界捕获:`, error);
            Toast.error(errorMessage);
            return null;
        }
    };
}

// ==================== 性能优化工具函数 ====================

// 防抖函数 - 延迟执行，多次触发只执行最后一次
function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 节流函数 - 固定时间内只执行一次
function throttle(func, limit = 300) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// DOM查询缓存
const DOMCache = {
    cache: new Map(),
    
    get(selector) {
        if (!this.cache.has(selector)) {
            const element = document.querySelector(selector);
            if (element) {
                this.cache.set(selector, element);
            }
        }
        return this.cache.get(selector);
    },
    
    getAll(selector) {
        const cacheKey = `all:${selector}`;
        if (!this.cache.has(cacheKey)) {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
                this.cache.set(cacheKey, elements);
            }
        }
        return this.cache.get(cacheKey);
    },
    
    clear(selector) {
        if (selector) {
            this.cache.delete(selector);
            this.cache.delete(`all:${selector}`);
        } else {
            this.cache.clear();
        }
    },
    
    refresh() {
        this.cache.clear();
    }
};

// 图片懒加载
class LazyImageLoader {
    constructor() {
        this.observer = null;
        this.init();
    }
    
    init() {
        if ('IntersectionObserver' in window) {
            this.observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        this.loadImage(entry.target);
                        this.observer.unobserve(entry.target);
                    }
                });
            }, {
                rootMargin: '50px' // 提前50px开始加载
            });
        }
    }
    
    loadImage(img) {
        const src = img.dataset.src;
        if (src) {
            img.src = src;
            img.removeAttribute('data-src');
            img.classList.add('loaded');
        }
    }
    
    observe(img) {
        if (this.observer && img.dataset.src) {
            this.observer.observe(img);
        } else if (img.dataset.src) {
            // 不支持IntersectionObserver时直接加载
            this.loadImage(img);
        }
    }
    
    observeAll(selector = 'img[data-src]') {
        const images = document.querySelectorAll(selector);
        images.forEach(img => this.observe(img));
    }
}

// 创建全局懒加载实例
const lazyLoader = new LazyImageLoader();

// 获取token
function getToken() {
    return localStorage.getItem('token');
}

// 获取当前用户
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

// API请求封装
async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                // 未授权，跳转到登录页
                Toast.error('登录已过期，请重新登录');
                setTimeout(() => logout(), 1500);
                return null;
            }
            throw new Error(data.error || '请求失败');
        }
        
        return data;
    } catch (error) {
        console.error('API请求错误:', error);
        Toast.error(error.message || '操作失败，请稍后重试');
        return null;
    }
}

// 退出登录
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

// 模拟用户数据（仅用于未登录时的展示）
const users = [
    {
        id: 1,
        name: "小雨",
        age: 25,
        gender: "女",
        location: "上海",
        bio: "喜欢旅行和美食，热爱生活，希望找到志同道合的你。",
        photo: "https://i.pravatar.cc/500?img=1",
        tags: ["旅行", "美食", "摄影", "音乐"]
    },
    {
        id: 2,
        name: "阿明",
        age: 28,
        gender: "男",
        location: "北京",
        bio: "程序员一枚，喜欢运动和电影，寻找有趣的灵魂。",
        photo: "https://i.pravatar.cc/500?img=12",
        tags: ["运动", "电影", "科技", "阅读"]
    }
];

// 应用状态
let currentUserIndex = 0;
let discoverUsers = [];
let matches = [];
let conversations = [];
let currentChatUserId = null;
let currentUser = getCurrentUser();

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    // 检查登录状态
    if (!getToken()) {
        window.location.href = 'login.html';
        return;
    }
    
    // 验证token有效性
    validateTokenAndInit();
});

// 验证token并初始化
async function validateTokenAndInit() {
    const profile = await apiRequest('/profile');
    if (!profile) {
        // token无效，清除并跳转登录
        logout();
        return;
    }
    
    // 检查localStorage中的用户ID是否与token对应的用户ID一致
    const storedUser = getCurrentUser();
    if (storedUser && storedUser.id !== profile.id) {
        // 用户ID不匹配，说明切换了账号，需要清理旧数据
        console.log('检测到账号切换，清理旧数据并重新加载...');
        clearAllData();
        localStorage.setItem('user', JSON.stringify(profile));
    }
    
    initializeApp();
}

// 清理所有数据和定时器（用于账号切换）
function clearAllData() {
    // 清除所有定时器
    if (messageRefreshTimer) {
        clearInterval(messageRefreshTimer);
        messageRefreshTimer = null;
    }
    if (discoverRefreshTimer) {
        clearInterval(discoverRefreshTimer);
        discoverRefreshTimer = null;
    }
    if (unreadCountTimer) {
        clearInterval(unreadCountTimer);
        unreadCountTimer = null;
    }
    if (conversationsRefreshTimer) {
        clearInterval(conversationsRefreshTimer);
        conversationsRefreshTimer = null;
    }
    if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
    }
    
    // 断开WebSocket连接
    if (socket) {
        socket.disconnect();
        socket = null;
    }
    
    // 重置状态变量
    currentUserIndex = 0;
    discoverUsers = [];
    matches = [];
    conversations = [];
    currentChatUserId = null;
    
    // 清空消息界面DOM
    const chatArea = document.getElementById('chat-area');
    if (chatArea) {
        chatArea.innerHTML = '<div class="chat-placeholder">选择一个对话开始聊天</div>';
    }
    
    // 清空对话列表
    const convList = document.getElementById('conversations-list');
    if (convList) {
        convList.innerHTML = '<h2 class="page-title">消息</h2>';
    }
    
    // 清空匹配列表
    const matchesGrid = document.getElementById('matches-grid');
    if (matchesGrid) {
        matchesGrid.innerHTML = '';
    }
    
    // 清空未读消息徽章
    const badge = document.querySelector('.unread-badge');
    if (badge) {
        badge.remove();
    }
    
    console.log('已清理所有旧账号数据');
}

async function initializeApp() {
    // 初始化导航
    setupNavigation();
    
    // 加载用户资料
    await loadUserProfile();
    
    // 初始化WebSocket连接
    initializeWebSocket();
    
    // 加载发现用户列表
    await loadDiscoverUsers();
    
    // 设置按钮事件
    setupCardActions();
    
    // 设置戳一戳按钮
    setupPokeButton();
    
    // 设置资料表单
    setupProfileForm();
    
    // 检查初始未读消息
    await checkInitialUnreadMessages();
    
    // 初始化图片懒加载
    lazyLoader.observeAll();
    
    // 优化滚动性能
    setupScrollOptimization();
}

// 设置滚动优化
function setupScrollOptimization() {
    // 对聊天消息列表使用节流
    const chatMessages = DOMCache.get('#chat-messages-container');
    if (chatMessages) {
        const throttledScroll = throttle(() => {
            // 检查是否需要加载更多消息
            if (chatMessages.scrollTop === 0) {
                // 可以在这里实现加载历史消息
                console.log('到达顶部，可加载历史消息');
            }
        }, 500);
        
        chatMessages.addEventListener('scroll', throttledScroll);
    }
}

// 初始化WebSocket连接
function initializeWebSocket() {
    if (!currentUser) return;
    
    // 连接到Socket.IO服务器
    socket = io(SERVER_URL);
    
    socket.on('connect', () => {
        console.log('✅ WebSocket已连接');
        // 注册用户ID和会话令牌（用于单点登录验证）
        const sessionToken = localStorage.getItem('sessionToken');
        socket.emit('register', {
            userId: currentUser.id,
            sessionToken: sessionToken
        });
        
        // 启动心跳机制（每30秒发送一次）
        startHeartbeat();
    });
    
    socket.on('disconnect', () => {
        console.log('❌ WebSocket断开连接');
        stopHeartbeat();
    });
    
    // 监听强制下线事件（单点登录：其他设备登录）
    socket.on('force_logout', (data) => {
        console.log('🚫 收到强制下线通知:', data.reason);
        
        // 显示提示
        Toast.warning(data.reason || '您的账号在其他设备登录', 5000);
        
        // 断开WebSocket
        if (socket) {
            socket.disconnect();
            socket = null;
        }
        
        // 清除本地数据
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('sessionToken');
        
        // 2秒后跳转到登录页
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
    });
    
    // 监听新消息事件 - 实时更新（毫秒级）
    socket.on('new_message', (data) => {
        console.log('🔔 收到新消息通知（实时）:', data);
        
        // 如果是自己发送的消息，不需要处理（已通过乐观更新显示）
        if (data.senderId === currentUser.id) {
            console.log('⏭️ 跳过自己发送的消息通知');
            return;
        }
        
        const messagesPage = document.getElementById('messages-page');
        const isInMessagesPage = messagesPage && messagesPage.classList.contains('active');
        const isChattingWithSender = currentChatUserId === data.senderId;
        
        // 只有满足以下条件时才不显示红点：
        // 1. 当前在消息页面
        // 2. 正在和发送者聊天
        if (!(isInMessagesPage && isChattingWithSender)) {
            showUnreadBadge();
        }
        
        // 如果正在查看消息列表，刷新对话列表
        if (isInMessagesPage) {
            loadConversations();
            
            // 如果正在和发送者聊天，立即刷新消息
            if (isChattingWithSender) {
                refreshMessages(data.senderId);
            }
        }
        
        // 显示桌面通知（如果用户授权）
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('新消息', {
                body: data.message.substring(0, 50),
                icon: '/uploads/notification-icon.png'
            });
        }
    });
    
    // 监听消息已读事件 - 发送者实时知道对方已读
    socket.on('messages_read', (data) => {
        console.log('📖 对方已读你的消息:', data);
        // 可以在这里更新UI显示"已读"状态
    });
    
    socket.on('connect_error', (error) => {
        console.error('❌ WebSocket连接错误:', error);
    });
    
    // 请求桌面通知权限
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    
    // 监听消息撤回事件
    socket.on('message_recalled', (data) => {
        console.log('↩️ 对方撤回了消息:', data);
        // 刷新当前聊天的消息列表
        if (currentChatUserId === data.senderId) {
            refreshMessages(currentChatUserId);
        }
    });
    }
}

// 心跳定时器
let heartbeatTimer = null;

// 启动心跳
function startHeartbeat() {
    if (heartbeatTimer) return;
    
    heartbeatTimer = setInterval(() => {
        if (socket && socket.connected && currentUser) {
            socket.emit('heartbeat', currentUser.id);
        }
    }, 30000); // 每30秒发送一次心跳
}

// 停止心跳
function stopHeartbeat() {
    if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
    }
}

// 加载用户资料
async function loadUserProfile() {
    const profile = await apiRequest('/profile');
    if (profile) {
        currentUser = profile;
        localStorage.setItem('user', JSON.stringify(profile));
        loadMyProfile();
    }
}

// 加载发现用户列表
async function loadDiscoverUsers() {
    // 显示骨架屏
    showDiscoverSkeleton();
    
    const data = await apiRequest('/discover');
    if (data) {
        discoverUsers = data.users;
        currentUserIndex = data.currentIndex || 0;
        loadCurrentUser();
    }
    
    // 启动自动刷新发现列表（每60秒检查一次新用户）
    startDiscoverAutoRefresh();
}

// 显示发现页面骨架屏
function showDiscoverSkeleton() {
    const card = document.getElementById('current-card');
    if (!card) return;
    
    card.innerHTML = `
        <div class="card-image skeleton"></div>
        <div class="card-info">
            <div class="skeleton skeleton-text" style="width: 40%; height: 28px; margin-bottom: 0.8rem;"></div>
            <div class="skeleton skeleton-text short" style="height: 18px; margin-bottom: 0.5rem;"></div>
            <div class="skeleton skeleton-text short" style="height: 18px; margin-bottom: 1rem;"></div>
            <div class="skeleton skeleton-text long" style="height: 16px; margin-bottom: 0.5rem;"></div>
            <div class="skeleton skeleton-text long" style="height: 16px; margin-bottom: 1rem;"></div>
            <div class="card-tags">
                <span class="skeleton" style="width: 60px; height: 32px; border-radius: 20px; display: inline-block; margin-right: 0.5rem;"></span>
                <span class="skeleton" style="width: 70px; height: 32px; border-radius: 20px; display: inline-block; margin-right: 0.5rem;"></span>
                <span class="skeleton" style="width: 65px; height: 32px; border-radius: 20px; display: inline-block;"></span>
            </div>
        </div>
    `;
}

// 发现列表自动刷新定时器
let discoverRefreshTimer = null;

// 启动发现列表自动刷新
function startDiscoverAutoRefresh() {
    // 清除之前的定时器
    if (discoverRefreshTimer) {
        clearInterval(discoverRefreshTimer);
    }
    
    // 每60秒刷新一次发现列表（检查新用户）
    discoverRefreshTimer = setInterval(async () => {
        // 只在发现页面时刷新
        const discoverPage = document.getElementById('discover-page');
        if (discoverPage && discoverPage.classList.contains('active')) {
            await refreshDiscoverList();
        }
    }, 60000); // 60秒
}

// 刷新发现列表（静默更新，不影响当前浏览）
async function refreshDiscoverList() {
    const data = await apiRequest('/discover');
    if (data) {
        const oldLength = discoverUsers.length;
        discoverUsers = data.users;
        const newLength = discoverUsers.length;
        
        // 如果有新用户，显示提示
        if (newLength > oldLength) {
            const newCount = newLength - oldLength;
            showNewUsersNotification(newCount);
        }
        
        // 如果已经浏览完所有用户，自动显示新用户
        if (currentUserIndex >= oldLength && newLength > oldLength) {
            loadCurrentUser();
        }
    }
}

// 显示新用户通知
function showNewUsersNotification(count) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease;
        cursor: pointer;
    `;
    notification.innerHTML = `🌟 发现 ${count} 位新星辰！`;
    document.body.appendChild(notification);
    
    // 点击通知时，如果已浏览完，跳到新用户
    notification.addEventListener('click', () => {
        if (currentUserIndex >= discoverUsers.length - count) {
            currentUserIndex = discoverUsers.length - count;
            loadCurrentUser();
        }
        notification.remove();
    
    // 监听戳一戳事件
    socket.on('new_poke', (data) => {
        console.log('💫 收到戳一戳:', data);
        showPokeNotification(data);
    });
    });
    
    // 5秒后自动消失
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

// 设置导航
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.dataset.page;
            switchPage(page);
            
            // 更新导航状态
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

// 切换页面（优化：立即切换，后台加载数据）
async function switchPage(page) {
    // 立即切换页面显示
    const pages = document.querySelectorAll('.page');
    pages.forEach(p => p.classList.remove('active'));
    document.getElementById(page + '-page').classList.add('active');
    
    // 如果有缓存数据，先显示缓存
    if (page === 'matches' && matches.length > 0) {
        displayMatches();
    } else if (page === 'messages' && conversations.length > 0) {
        displayConversations();
    }
    
    // 如果不是切换到消息页面，清理消息相关的定时器和状态
    if (page !== 'messages') {
        currentChatUserId = null;
        
        if (conversationsRefreshTimer) {
            clearInterval(conversationsRefreshTimer);
            conversationsRefreshTimer = null;
        }
        if (messageRefreshTimer) {
            clearInterval(messageRefreshTimer);
            messageRefreshTimer = null;
        }
    }
    
    // 在后台异步加载最新数据（不阻塞UI）
    if (page === 'matches') {
        loadMatches(); // 不等待，后台加载
        loadFavorites(); // 同时加载收藏数量
        loadLikedBy(); // 同时加载喜欢我的用户
        // 默认显示互相喜欢标签
        switchMatchesTab('matches');
    } else if (page === 'messages') {
        loadConversations(); // 不等待，后台加载
        startConversationsAutoRefresh(); // 启动对话列表自动刷新
    } else if (page === 'profile') {
        // 切换到个人资料页面时，自动加载访客列表
        loadVisitors();
    }
}

// 显示未读消息红点
function showUnreadBadge() {
    hasUnreadMessages = true;
    const messagesLink = document.querySelector('[data-page="messages"]');
    if (!messagesLink) return;
    
    let badge = messagesLink.querySelector('.unread-badge');
    if (!badge) {
        badge = document.createElement('span');
        badge.className = 'unread-badge';
        badge.textContent = '•';  // 使用圆点，简洁醒目
        messagesLink.appendChild(badge);
    }
    console.log('✅ 显示未读红点');
}

// 隐藏未读消息红点
function hideUnreadBadge() {
    hasUnreadMessages = false;
    const messagesLink = document.querySelector('[data-page="messages"]');
    if (!messagesLink) return;
    
    const badge = messagesLink.querySelector('.unread-badge');
    if (badge) {
        badge.remove();
        console.log('✅ 隐藏未读红点');
    }
}

// 初始化时检查是否有未读消息
async function checkInitialUnreadMessages() {
    try {
        const data = await apiRequest('/unread-count');
        if (data && data.count > 0) {
            showUnreadBadge();
        }
    } catch (error) {
        console.error('检查未读消息错误:', error);
    }
}

// 计算配对度
function calculateMatchScore(user1, user2) {
    let score = 50; // 基础分50分
    
    // 1. 年龄匹配（最多+20分）
    if (user1.age && user2.age) {
        const ageDiff = Math.abs(user1.age - user2.age);
        if (ageDiff <= 2) score += 20;
        else if (ageDiff <= 5) score += 15;
        else if (ageDiff <= 10) score += 10;
        else if (ageDiff <= 15) score += 5;
    }
    
    // 2. 地理位置匹配（最多+15分）
    if (user1.location && user2.location) {
        if (user1.location === user2.location) {
            score += 15; // 同城
        } else if (user1.hometown && user2.hometown && user1.hometown === user2.hometown) {
            score += 10; // 同乡
        }
    }
    
    // 3. 兴趣标签匹配（最多+20分）
    if (user1.tags && user1.tags.length > 0 && user2.tags && user2.tags.length > 0) {
        const commonTags = user1.tags.filter(tag => user2.tags.includes(tag));
        const tagScore = Math.min(commonTags.length * 5, 20);
        score += tagScore;
    }
    
    // 4. 学历匹配（最多+10分）
    if (user1.education && user2.education) {
        const educationLevels = ['高中', '大专', '本科', '硕士', '博士'];
        const level1 = educationLevels.indexOf(user1.education);
        const level2 = educationLevels.indexOf(user2.education);
        if (level1 >= 0 && level2 >= 0) {
            const diff = Math.abs(level1 - level2);
            if (diff === 0) score += 10;
            else if (diff === 1) score += 7;
            else if (diff === 2) score += 4;
        }
    }
    
    // 5. 生活习惯匹配（最多+10分）
    let habitScore = 0;
    if (user1.drinking && user2.drinking && user1.drinking === user2.drinking) habitScore += 3;
    if (user1.smoking && user2.smoking && user1.smoking === user2.smoking) habitScore += 3;
    if (user1.personality && user2.personality && user1.personality === user2.personality) habitScore += 4;
    score += habitScore;
    
    // 6. 在线活跃度加成（最多+5分）
    if (user2.isOnline) {
        score += 5;
    }
    
    // 确保分数在0-100之间
    return Math.min(Math.max(Math.round(score), 0), 100);
}

// 获取配对度等级和颜色
function getMatchLevel(score) {
    if (score >= 90) return { level: '完美匹配', color: '#FF1493', emoji: '💖' };
    if (score >= 80) return { level: '超高匹配', color: '#FF6B6B', emoji: '💕' };
    if (score >= 70) return { level: '高度匹配', color: '#4CAF50', emoji: '💚' };
    if (score >= 60) return { level: '较好匹配', color: '#2196F3', emoji: '💙' };
    if (score >= 50) return { level: '中等匹配', color: '#FF9800', emoji: '🧡' };
    return { level: '一般匹配', color: '#9E9E9E', emoji: '💛' };
}

// 生成匹配原因说明
function generateMatchReasons(user1, user2, score) {
    const reasons = [];
    
    // 年龄匹配
    if (user1.age && user2.age) {
        const ageDiff = Math.abs(user1.age - user2.age);
        if (ageDiff <= 2) reasons.push('年龄非常相近');
        else if (ageDiff <= 5) reasons.push('年龄相仿');
    }
    
    // 地理位置
    if (user1.location && user2.location && user1.location === user2.location) {
        reasons.push('同城好友');
    } else if (user1.hometown && user2.hometown && user1.hometown === user2.hometown) {
        reasons.push('老乡');
    }
    
    // 兴趣标签
    if (user1.tags && user2.tags && user1.tags.length > 0 && user2.tags.length > 0) {
        const commonTags = user1.tags.filter(tag => user2.tags.includes(tag));
        if (commonTags.length >= 3) {
            reasons.push(`${commonTags.length}个共同兴趣`);
        } else if (commonTags.length > 0) {
            reasons.push(`共同喜欢${commonTags[0]}`);
        }
    }
    
    // 学历匹配
    if (user1.education && user2.education && user1.education === user2.education) {
        reasons.push('学历相当');
    }
    
    // 生活习惯
    if (user1.drinking && user2.drinking && user1.drinking === user2.drinking) {
        reasons.push('生活习惯相似');
    }
    
    // 在线状态
    if (user2.isOnline) {
        reasons.push('正在线上');
    }
    
    return reasons.slice(0, 3); // 最多显示3个原因
}

// 更新配对度显示（带动画+等级标签）
function updateMatchScoreDisplay(score) {
    const badge = document.getElementById('match-score-badge');
    if (!badge) {
        console.warn('配对度徽章元素不存在');
        return;
    }
    
    const numberEl = badge.querySelector('.match-score-number');
    const progressRing = badge.querySelector('.match-score-ring-progress');
    
    if (!numberEl || !progressRing) {
        console.warn('配对度子元素不存在');
        return;
    }
    
    // 获取等级信息
    const levelInfo = getMatchLevel(score);
    
    // 设置颜色
    progressRing.style.stroke = levelInfo.color;
    
    // 计算圆环进度
    const circumference = 220; // 2 * π * 35
    const offset = circumference - (score / 100) * circumference;
    
    // 动画更新进度环
    progressRing.style.strokeDashoffset = offset;
    
    // 动画更新数字
    let currentScore = 0;
    const duration = 1000; // 1秒
    const steps = 50;
    const increment = score / steps;
    const stepDuration = duration / steps;
    
    const timer = setInterval(() => {
        currentScore += increment;
        if (currentScore >= score) {
            currentScore = score;
            clearInterval(timer);
        }
        numberEl.textContent = Math.round(currentScore);
    }, stepDuration);
    
    // 更新标签文字，添加等级和emoji
    const labelEl = badge.querySelector('.match-score-label');
    if (labelEl) {
        labelEl.innerHTML = `${levelInfo.emoji} ${levelInfo.level}`;
        labelEl.style.color = 'white';
    }
}

// 加载当前卡片用户
function loadCurrentUser() {
    if (currentUserIndex >= discoverUsers.length) {
        showNoMoreUsers();
        return;
    }
    
    const user = discoverUsers[currentUserIndex];
    const card = document.getElementById('current-card');
    if (!card) return;
    
    // 计算配对度
    const matchScore = calculateMatchScore(currentUser, user);
    
    // 生成并显示匹配原因
    const matchReasons = generateMatchReasons(currentUser, user, matchScore);
    const reasonsHtml = matchReasons.length > 0
        ? `<div class="match-reasons">${matchReasons.map(reason => `<span class="match-reason">✨ ${reason}</span>`).join('')}</div>`
        : '';
    
    // 生成标签HTML
    const tagsHtml = (user.tags && user.tags.length > 0)
        ? user.tags.map(tag => `<span class="tag">${tag}</span>`).join('')
        : '';
    
    // 重新构建完整的卡片HTML
    card.innerHTML = `
        <div class="card-image">
            <img src="${user.photo}" alt="${user.name}" id="card-photo">
            ${user.isOnline ? '<span class="online-indicator"></span>' : ''}
            <div class="match-score-badge" id="match-score-badge">
                <div class="match-score-circle">
                    <svg class="match-score-ring" width="90" height="90" viewBox="0 0 90 90">
                        <circle class="match-score-ring-bg" cx="45" cy="45" r="40" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="6"/>
                        <circle class="match-score-ring-progress" cx="45" cy="45" r="40" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="251" stroke-dashoffset="251"/>
                    </svg>
                    <div class="match-score-text">
                        <span class="match-score-number">0</span>%
                    </div>
                </div>
                <div class="match-score-label">匹配度</div>
            </div>
        </div>
        <div class="card-info">
            <h2 class="card-name">${user.name}</h2>
            <p class="card-age">${user.age}岁 · ${user.gender}</p>
            <p class="card-location">📍 ${user.location}</p>
            <p class="card-bio">${user.bio || ''}</p>
            ${reasonsHtml}
            <div class="card-tags">${tagsHtml}</div>
        </div>
    `;
    
    // 动画更新配对度
    setTimeout(() => updateMatchScoreDisplay(matchScore), 100);
    
}

// 显示没有更多用户
function showNoMoreUsers() {
    const card = document.getElementById('current-card');
    if (!card) return;
    
    // 完全重建卡片为空状态
    card.innerHTML = `
        <div class="card-image" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
            <div style="display:flex;align-items:center;justify-content:center;height:100%;color:white;font-size:1.5rem;text-align:center;padding:2rem;">
                🎉<br>已浏览所有用户
            </div>
        </div>
        <div class="card-info">
            <h2 class="card-name">暂无更多</h2>
            <p class="card-bio">稍后再来看看吧！</p>
        </div>
    `;
}

// 设置卡片操作按钮
function setupCardActions() {
    document.getElementById('dislike-btn').addEventListener('click', function() {
        handleDislike();
    });
    
    document.getElementById('like-btn').addEventListener('click', function() {
        handleLike();
    });
    
    document.getElementById('superlike-btn').addEventListener('click', function() {
        handleSuperlike();
    });
}

// 处理不喜欢
async function handleDislike() {
    if (currentUserIndex >= discoverUsers.length) return;
    
    const user = discoverUsers[currentUserIndex];
    
    // 立即执行动画
    animateCard('left');
    
    // 立即移到下一个索引
    currentUserIndex++;
    
    // 立即显示下一个用户（无延迟）
    setTimeout(() => {
        loadCurrentUser();
    }, 300);
    
    // 在后台发送API请求（不阻塞UI）
    (async () => {
        await apiRequest('/match', {
            method: 'POST',
            body: JSON.stringify({
                matchedUserId: user.id,
                action: 'pass'
            })
        });
        
        await apiRequest('/progress', {
            method: 'POST',
            body: JSON.stringify({ index: currentUserIndex })
        });
        
        // 后台静默刷新用户列表
        refreshDiscoverList();
    })();
}

// 处理喜欢
async function handleLike() {
    if (currentUserIndex >= discoverUsers.length) return;
    
    const user = discoverUsers[currentUserIndex];
    
    // 立即执行动画
    animateCard('right');
    
    // 立即移到下一个索引
    currentUserIndex++;
    
    // 在后台发送API请求（不阻塞UI）
    (async () => {
        const result = await apiRequest('/match', {
            method: 'POST',
            body: JSON.stringify({
                matchedUserId: user.id,
                action: 'like'
            })
        });
        
        await apiRequest('/progress', {
            method: 'POST',
            body: JSON.stringify({ index: currentUserIndex })
        });
        
        // 如果匹配成功，显示弹窗
        if (result && result.matched) {
            showMatchModal(result.user);
        }
        
        // 后台静默刷新用户列表
        refreshDiscoverList();
    })();
    
    // 立即显示下一个用户（无延迟）
    setTimeout(() => {
        loadCurrentUser();
    }, 300);
}

// 防止重复点击的标志
let isSuperliking = false;

// 处理超级喜欢/收藏（Super Like模式 - 毫秒级响应 + 防重复）
async function handleSuperlike() {
    // 防止重复点击
    if (isSuperliking) {
        console.log('⚠️ 正在处理中，请勿重复点击');
        return;
    }
    
    if (currentUserIndex >= discoverUsers.length) return;
    
    const user = discoverUsers[currentUserIndex];
    
    // 设置处理中标志
    isSuperliking = true;
    
    // 立即禁用按钮（防止视觉上的重复点击）
    const superlikeBtn = document.getElementById('superlike-btn');
    const likeBtn = document.getElementById('like-btn');
    const dislikeBtn = document.getElementById('dislike-btn');
    const pokeBtn = document.getElementById('poke-btn');
    
    if (superlikeBtn) superlikeBtn.disabled = true;
    if (likeBtn) likeBtn.disabled = true;
    if (dislikeBtn) dislikeBtn.disabled = true;
    if (pokeBtn) pokeBtn.disabled = true;
    
    // 立即执行动画
    animateCard('up');
    
    // 立即移到下一个索引
    currentUserIndex++;
    
    // 立即更新收藏数量徽章（乐观更新）
    const favoritesCount = document.getElementById('favorites-count');
    if (favoritesCount) {
        const currentCount = parseInt(favoritesCount.textContent) || 0;
        favoritesCount.textContent = currentCount + 1;
    }
    
    // 立即显示下一个用户（减少延迟到100ms）
    setTimeout(() => {
        loadCurrentUser();
        // 重新启用按钮
        if (superlikeBtn) superlikeBtn.disabled = false;
        if (likeBtn) likeBtn.disabled = false;
        if (dislikeBtn) dislikeBtn.disabled = false;
        if (pokeBtn) pokeBtn.disabled = false;
    }, 100);
    
    // 在后台发送API请求（不阻塞UI）
    (async () => {
        try {
            const result = await apiRequest('/favorites', {
                method: 'POST',
                body: JSON.stringify({
                    favoriteUserId: user.id
                })
            });
            
            if (result) {
                // 检查是否匹配成功
                if (result.matched) {
                    Toast.success('💖 Super Like匹配成功！');
                    showSuccessAnimation();
                    
                    // 显示匹配成功弹窗
                    showMatchModal(result.user);
                } else {
                    Toast.success('⭐ Super Like已发送！');
                    showSuccessAnimation();
                }
                
                // 更新进度
                await apiRequest('/progress', {
                    method: 'POST',
                    body: JSON.stringify({ index: currentUserIndex })
                });
                
                // 后台静默刷新用户列表
                refreshDiscoverList();
            } else {
                // 如果失败，回退徽章数量
                if (favoritesCount) {
                    const currentCount = parseInt(favoritesCount.textContent) || 0;
                    favoritesCount.textContent = Math.max(0, currentCount - 1);
                }
            }
        } finally {
            // 重置标志（延迟600ms防止过快点击）
            setTimeout(() => {
                isSuperliking = false;
            }, 600);
        }
    })();
}

// 卡片动画
function animateCard(direction) {
    const card = document.getElementById('current-card');
    let transform = '';
    
    switch(direction) {
        case 'left':
            transform = 'translateX(-150%) rotate(-30deg)';
            break;
        case 'right':
            transform = 'translateX(150%) rotate(30deg)';
            break;
        case 'up':
            transform = 'translateY(-150%)';
            break;
    }
    
    card.style.transition = 'transform 0.3s ease';
    card.style.transform = transform;
    
    setTimeout(() => {
        card.style.transition = 'none';
        card.style.transform = 'translateX(0) translateY(0) rotate(0)';
    }, 300);
}

// 显示匹配成功弹窗
function showMatchModal(user) {
    const modal = document.getElementById('match-modal');
    document.getElementById('match-you').src = currentUser.photo;
    document.getElementById('match-them').src = user.photo;
    modal.classList.add('show');
}

// 关闭匹配弹窗
function closeMatchModal() {
    document.getElementById('match-modal').classList.remove('show');
}

// 打开聊天
function openChat() {
    closeMatchModal();
    switchPage('messages');
    document.querySelector('[data-page="messages"]').click();
}

// 加载匹配列表（异步，不阻塞UI）
async function loadMatches() {
    const matchesList = await apiRequest('/matches');
    if (matchesList) {
        matches = matchesList;
        
        // 更新数量徽章
        const matchesCount = document.getElementById('matches-count');
        if (matchesCount) {
            matchesCount.textContent = matches.length;
        }
        
        // 如果当前在匹配页面，立即更新显示
        const matchesPage = document.getElementById('matches-page');
        if (matchesPage && matchesPage.classList.contains('active')) {
            displayMatches();
        }
    }
}

// 显示匹配列表
function displayMatches() {
    const grid = document.getElementById('matches-grid');
    grid.innerHTML = '';
    
    if (matches.length === 0) {
        grid.innerHTML = `
            <div class="matches-empty" style="grid-column: 1/-1;">
                <div class="matches-empty-icon">💕</div>
                <div class="matches-empty-title">还没有互相喜欢的人</div>
                <div class="matches-empty-message">
                    去发现页面寻找志同道合的TA吧！<br>
                    当你们互相喜欢时，就会出现在这里
                </div>
                <button class="empty-action-btn" onclick="switchPage('discover'); document.querySelector('[data-page=discover]').click();">
                    🔍 去发现
                </button>
            </div>
        `;
        return;
    }
    
    matches.forEach(user => {
        const card = document.createElement('div');
        card.className = 'match-card';
        card.innerHTML = `
            <div class="match-card-image">
                <img src="${user.photo}" alt="${user.name}">
                ${user.isOnline ? '<span class="online-indicator"></span>' : ''}
            </div>
            <div class="match-card-info">
                <div class="match-card-name">${user.name}${user.isOnline ? ' <span class="online-dot"></span>' : ''}</div>
                <div class="match-card-age">${user.age}岁</div>
            </div>
        `;
        // 点击卡片主体打开聊天
        card.addEventListener('click', (e) => {
            // 如果点击的是头像，显示资料；否则打开聊天
            if (e.target.closest('.match-card-image')) {
                viewVisitorProfile(user.id);
            } else {
                openChatWith(user.id);
            }
        });
        
        // 头像单独添加点击事件
        const avatar = card.querySelector('.match-card-image');
        if (avatar) {
            avatar.style.cursor = 'pointer';
            avatar.addEventListener('click', (e) => {
                e.stopPropagation();
                viewVisitorProfile(user.id);
            });
        }
        grid.appendChild(card);
    });
}

// 打开与某人的聊天
async function openChatWith(userId) {
    currentChatUserId = userId;
    switchPage('messages');
    document.querySelector('[data-page="messages"]').click();
    await loadConversations();
    await loadChat(userId);
}

// 加载对话列表（异步，不阻塞UI）
async function loadConversations() {
    // 显示骨架屏
    const messagesPage = document.getElementById('messages-page');
    if (messagesPage && messagesPage.classList.contains('active')) {
        showConversationsSkeleton();
    }
    
    const convList = await apiRequest('/conversations');
    if (convList) {
        conversations = convList;
        // 如果当前在消息页面，立即更新显示
        if (messagesPage && messagesPage.classList.contains('active')) {
            displayConversations();
        }
    }
}

// 显示对话列表骨架屏
function showConversationsSkeleton() {
    const list = document.getElementById('conversations-list');
    if (!list) return;
    
    const existingTitle = list.querySelector('.page-title');
    list.innerHTML = '';
    
    if (existingTitle) {
        list.appendChild(existingTitle);
    } else {
        const title = document.createElement('h2');
        title.className = 'page-title';
        title.textContent = '消息';
        list.appendChild(title);
    }
    
    // 创建5个骨架屏对话项
    for (let i = 0; i < 5; i++) {
        const skeletonItem = document.createElement('div');
        skeletonItem.className = 'conversation-item';
        skeletonItem.innerHTML = `
            <div class="conversation-avatar skeleton" style="width: 50px; height: 50px; border-radius: 50%;"></div>
            <div class="conversation-info" style="flex: 1;">
                <div class="skeleton skeleton-text" style="width: 60%; height: 18px; margin-bottom: 0.5rem;"></div>
                <div class="skeleton skeleton-text short" style="width: 80%; height: 14px;"></div>
            </div>
        `;
        list.appendChild(skeletonItem);
    }
}

// 显示对话列表
function displayConversations() {
    const list = document.getElementById('conversations-list');
    const existingTitle = list.querySelector('.page-title');
    list.innerHTML = '';
    if (existingTitle) {
        list.appendChild(existingTitle);
    } else {
        const title = document.createElement('h2');
        title.className = 'page-title';
        title.textContent = '消息';
        list.appendChild(title);
    }
    
    if (conversations.length === 0) {
        const empty = document.createElement('p');
        empty.style.color = '#999';
        empty.style.textAlign = 'center';
        empty.style.padding = '2rem 0';
        empty.textContent = '暂无对话';
        list.appendChild(empty);
        return;
    }
    
    conversations.forEach(conv => {
        const item = document.createElement('div');
        item.className = 'conversation-item';
        if (currentChatUserId === conv.other_user_id) {
            item.classList.add('active');
        }
        
        // 添加未读消息视觉增强
        if (conv.unread_count > 0) {
            item.classList.add('has-unread');
        }
        
        const unreadBadge = conv.unread_count > 0
            ? `<span class="conversation-unread">${conv.unread_count > 99 ? '99+' : conv.unread_count}</span>`
            : '';
        
        item.innerHTML = `
            <div class="conversation-avatar" onclick="event.stopPropagation(); viewVisitorProfile(${conv.other_user_id});" style="cursor: pointer;">
                <img src="${conv.photo}" alt="${conv.name}">
                ${conv.isOnline ? '<span class="online-indicator-small"></span>' : ''}
            </div>
            <div class="conversation-info">
                <div class="conversation-name">${conv.name}${conv.isOnline ? ' <span class="online-dot"></span>' : ''}</div>
                <div class="conversation-preview">${conv.last_message || '开始聊天'}</div>
            </div>
            ${unreadBadge}
        `;
        item.addEventListener('click', () => {
            loadChat(conv.other_user_id);
        });
        list.appendChild(item);
    });
}

// 显示聊天骨架屏
function showChatSkeleton(userId) {
    const chatArea = document.getElementById('chat-area');
    if (!chatArea) return;
    
    const isMobile = window.innerWidth <= 768;
    
    chatArea.innerHTML = `
        <div class="chat-header">
            ${isMobile ? '<button class="chat-back-btn">←</button>' : ''}
            <div class="chat-header-avatar skeleton" style="width: 40px; height: 40px; border-radius: 50%;"></div>
            <div class="skeleton skeleton-text" style="width: 100px; height: 20px; margin-left: 0.5rem;"></div>
        </div>
        
        <div class="chat-messages" id="chat-messages-container">
            <div class="message received">
                <div class="message-bubble skeleton" style="width: 200px; height: 60px;"></div>
            </div>
            <div class="message sent">
                <div class="message-bubble skeleton" style="width: 180px; height: 60px;"></div>
            </div>
            <div class="message received">
                <div class="message-bubble skeleton" style="width: 220px; height: 60px;"></div>
            </div>
            <div class="message sent">
                <div class="message-bubble skeleton" style="width: 160px; height: 60px;"></div>
            </div>
        </div>
        
        <div class="chat-input-area">
            <input type="text" class="chat-input skeleton" disabled>
            <button class="send-btn skeleton" disabled></button>
        </div>
    `;
    
    if (isMobile) {
        chatArea.classList.add('mobile-active');
    }
}

// 加载聊天（优化版）
async function loadChat(userId) {
    currentChatUserId = userId;
    lastMessageCount = 0; // 重置消息计数
    
    // 显示骨架屏
    showChatSkeleton(userId);
    
    const messages = await apiRequest(`/messages/${userId}`);
    if (!messages) return;
    
    const conversation = conversations.find(c => c.other_user_id === userId);
    if (!conversation) return;
    
    // 打开聊天窗口后，检查是否还有其他未读消息
    // 如果没有了，才隐藏红点
    setTimeout(async () => {
        const unreadData = await apiRequest('/unread-count');
        if (unreadData && unreadData.count === 0) {
            hideUnreadBadge();
        }
        loadConversations();
    }, 500);
    
    const chatArea = document.getElementById('chat-area');
    if (!chatArea) {
        console.error('找不到聊天区域元素');
        return;
    }
    
    // 清空聊天区域
    chatArea.innerHTML = '';
    
    // 手机端：添加返回按钮并全屏显示
    const isMobile = window.innerWidth <= 768;
    
    // 创建聊天头部
    const chatHeader = document.createElement('div');
    chatHeader.className = 'chat-header';
    
    if (isMobile) {
        const backBtn = document.createElement('button');
        backBtn.className = 'chat-back-btn';
        backBtn.textContent = '←';
        backBtn.onclick = closeMobileChat;
        chatHeader.appendChild(backBtn);
    }
    
    const headerAvatar = document.createElement('div');
    headerAvatar.className = 'chat-header-avatar';
    headerAvatar.style.cursor = 'pointer';
    headerAvatar.onclick = () => viewVisitorProfile(userId);
    headerAvatar.innerHTML = `
        <img src="${conversation.photo}" alt="${conversation.name}">
        ${conversation.isOnline ? '<span class="online-indicator-small"></span>' : ''}
    `;
    chatHeader.appendChild(headerAvatar);
    
    const headerName = document.createElement('div');
    headerName.className = 'chat-header-name';
    headerName.style.cursor = 'pointer';
    headerName.onclick = () => viewVisitorProfile(userId);
    headerName.innerHTML = `${conversation.name}${conversation.isOnline ? ' <span class="online-dot"></span>' : ''}`;
    chatHeader.appendChild(headerName);
    
    // 创建消息容器
    const messagesContainer = document.createElement('div');
    messagesContainer.className = 'chat-messages';
    messagesContainer.id = 'chat-messages-container';
    
    messages.forEach(msg => {
        const isSent = msg.sender_id === currentUser.id;
        // 移除已读检查，只要是2分钟内且未撤回就可以撤回
        const canRecall = isSent && !msg.is_recalled &&
            (new Date() - new Date(msg.created_at)) / 60000 <= 2;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isSent ? 'sent' : 'received'}`;
        messageDiv.id = `msg-${msg.id}`;
        
        const bubble = document.createElement('div');
        bubble.className = 'message-bubble';
        if (msg.is_recalled) {
            bubble.style.background = '#f0f0f0';
        }
        
        const messageText = document.createElement('span');
        if (msg.is_recalled) {
            messageText.style.color = '#999';
            messageText.style.fontStyle = 'italic';
            messageText.textContent = `${isSent ? '你' : '对方'}撤回了一条消息`;
        } else {
            messageText.textContent = msg.message;
        }
        bubble.appendChild(messageText);
        
        const timeDiv = document.createElement('div');
        timeDiv.className = 'message-time';
        timeDiv.textContent = new Date(msg.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        bubble.appendChild(timeDiv);
        
        messageDiv.appendChild(bubble);
        
        // 添加撤回按钮（默认隐藏）
        if (canRecall) {
            const recallBtn = document.createElement('button');
            recallBtn.className = 'recall-btn';
            recallBtn.style.display = 'none'; // 默认隐藏
            recallBtn.textContent = '撤回';
            recallBtn.onclick = (e) => {
                e.stopPropagation();
                recallMessage(msg.id, messageDiv);
            };
            messageDiv.appendChild(recallBtn);
            
            // 点击消息气泡显示/隐藏撤回按钮
            bubble.onclick = (e) => {
                e.stopPropagation();
                // 先隐藏所有撤回按钮
                document.querySelectorAll('.recall-btn').forEach(btn => btn.style.display = 'none');
                // 显示当前消息的撤回按钮
                recallBtn.style.display = 'block';
            };
        }
        
        messagesContainer.appendChild(messageDiv);
    });
    
    // 点击聊天区域其他地方隐藏撤回按钮
    messagesContainer.onclick = (e) => {
        if (!e.target.closest('.message-bubble') && !e.target.closest('.recall-btn')) {
            document.querySelectorAll('.recall-btn').forEach(btn => btn.style.display = 'none');
        }
    };
    
    // 创建输入区域
    const inputArea = document.createElement('div');
    inputArea.className = 'chat-input-area';
    
    // 表情按钮
    const emojiBtn = document.createElement('button');
    emojiBtn.className = 'emoji-btn';
    emojiBtn.id = 'emoji-btn';
    emojiBtn.innerHTML = '😊';
    emojiBtn.type = 'button';
    emojiBtn.onclick = toggleEmojiPicker;
    inputArea.appendChild(emojiBtn);
    
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'chat-input';
    input.id = 'chat-input';
    input.placeholder = '输入消息...';
    inputArea.appendChild(input);
    
    const sendBtn = document.createElement('button');
    sendBtn.className = 'send-btn';
    sendBtn.id = 'send-message-btn';
    sendBtn.textContent = '发送';
    inputArea.appendChild(sendBtn);
    
    // 表情选择器
    const emojiPicker = document.createElement('div');
    emojiPicker.className = 'emoji-picker';
    emojiPicker.id = 'emoji-picker';
    emojiPicker.style.display = 'none';
    emojiPicker.innerHTML = createEmojiPickerHTML();
    inputArea.appendChild(emojiPicker);
    
    // 组装所有元素
    chatArea.appendChild(chatHeader);
    chatArea.appendChild(messagesContainer);
    chatArea.appendChild(inputArea);
    
    lastMessageCount = messages.length; // 记录当前消息数
    
    // 手机端：显示聊天区域（全屏）
    if (isMobile) {
        chatArea.classList.add('mobile-active');
    }
    
    // 设置发送消息事件
    document.getElementById('send-message-btn').addEventListener('click', sendMessage);
    document.getElementById('chat-input').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // 滚动到底部
    scrollToBottom();
    
    // 更新对话列表样式
    displayConversations();
    
    // 启动消息自动刷新（每3秒检查一次新消息）
    startMessageAutoRefresh(userId);
}

// 关闭手机端聊天（返回对话列表）
function closeMobileChat() {
    const chatArea = document.getElementById('chat-area');
    chatArea.classList.remove('mobile-active');
    currentChatUserId = null;
    
    // 停止消息刷新
    if (messageRefreshTimer) {
        clearInterval(messageRefreshTimer);
        messageRefreshTimer = null;
    }
    
    // 刷新对话列表
    loadConversations();
}

// 消息自动刷新定时器
let messageRefreshTimer = null;
let conversationsRefreshTimer = null;
let lastMessageCount = 0;

// 启动消息自动刷新（优化版 - 使用WebSocket优先，轮询作为后备）
function startMessageAutoRefresh(userId) {
    // 清除之前的定时器
    if (messageRefreshTimer) {
        clearInterval(messageRefreshTimer);
    }
    
    // WebSocket优先：实时接收消息，不需要频繁轮询
    // 只在WebSocket断开时启动轮询（每5秒而不是3秒，减少服务器压力）
    if (!socket || !socket.connected) {
        messageRefreshTimer = setInterval(async () => {
            if (currentChatUserId === userId) {
                await refreshMessages(userId);
            } else {
                clearInterval(messageRefreshTimer);
                messageRefreshTimer = null;
            }
        }, 5000); // 5秒轮询，WebSocket会实时更新
    }
}

// 启动对话列表自动刷新（用于更新在线状态）
function startConversationsAutoRefresh() {
    // 清除之前的定时器
    if (conversationsRefreshTimer) {
        clearInterval(conversationsRefreshTimer);
    }
    
    // 每60秒刷新一次（从30秒改为60秒，减少不必要的更新）
    conversationsRefreshTimer = setInterval(async () => {
        const messagesPage = document.getElementById('messages-page');
        if (messagesPage && messagesPage.classList.contains('active')) {
            await loadConversations();
        }
    }, 60000); // 60秒
}

// 刷新消息（优化版 - 只更新新消息，不重建整个DOM，支持撤回按钮）
async function refreshMessages(userId) {
    const messages = await apiRequest(`/messages/${userId}`);
    if (!messages) return;
    
    const container = document.getElementById('chat-messages-container');
    if (!container) return;
    
    // 如果消息数量没有变化，不更新DOM（避免不必要的重绘）
    if (messages.length === lastMessageCount) {
        return;
    }
    
    // 保存当前滚动位置
    const wasAtBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 100;
    
    // 使用DocumentFragment优化DOM操作
    if (messages.length > lastMessageCount) {
        // 只添加新消息，不重建整个列表
        const newMessages = messages.slice(lastMessageCount);
        const fragment = document.createDocumentFragment();
        
        newMessages.forEach(msg => {
            // 检查消息是否已存在（避免重复）
            if (document.getElementById(`msg-${msg.id}`)) {
                return; // 跳过已存在的消息
            }
            
            const isSent = msg.sender_id === currentUser.id;
            // 移除已读检查，只要是2分钟内且未撤回就可以撤回
            const canRecall = isSent && !msg.is_recalled &&
                (new Date() - new Date(msg.created_at)) / 60000 <= 2;
            
            const messageDiv = document.createElement('div');
            messageDiv.className = `message ${isSent ? 'sent' : 'received'}`;
            messageDiv.id = `msg-${msg.id}`;
            
            const bubble = document.createElement('div');
            bubble.className = 'message-bubble';
            if (msg.is_recalled) {
                bubble.style.background = '#f0f0f0';
            }
            
            const messageText = document.createElement('span');
            if (msg.is_recalled) {
                messageText.style.color = '#999';
                messageText.style.fontStyle = 'italic';
                messageText.textContent = `${isSent ? '你' : '对方'}撤回了一条消息`;
            } else {
                messageText.textContent = msg.message;
            }
            bubble.appendChild(messageText);
            
            const timeDiv = document.createElement('div');
            timeDiv.className = 'message-time';
            timeDiv.textContent = new Date(msg.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
            bubble.appendChild(timeDiv);
            
            messageDiv.appendChild(bubble);
            
            // 添加撤回按钮（默认隐藏）
            if (canRecall) {
                const recallBtn = document.createElement('button');
                recallBtn.className = 'recall-btn';
                recallBtn.style.display = 'none'; // 默认隐藏
                recallBtn.textContent = '撤回';
                recallBtn.onclick = (e) => {
                    e.stopPropagation();
                    recallMessage(msg.id, messageDiv);
                };
                messageDiv.appendChild(recallBtn);
                
                // 点击消息气泡显示/隐藏撤回按钮
                bubble.onclick = (e) => {
                    e.stopPropagation();
                    // 先隐藏所有撤回按钮
                    document.querySelectorAll('.recall-btn').forEach(btn => btn.style.display = 'none');
                    // 显示当前消息的撤回按钮
                    recallBtn.style.display = 'block';
                };
            }
            
            fragment.appendChild(messageDiv);
        });
        
        container.appendChild(fragment);
        lastMessageCount = messages.length;
    } else {
        // 消息数量变少（可能删除了消息），全量刷新
        container.innerHTML = '';
        messages.forEach(msg => {
            const isSent = msg.sender_id === currentUser.id;
            // 移除已读检查，只要是2分钟内且未撤回就可以撤回
            const canRecall = isSent && !msg.is_recalled &&
                (new Date() - new Date(msg.created_at)) / 60000 <= 2;
            
            const messageDiv = document.createElement('div');
            messageDiv.className = `message ${isSent ? 'sent' : 'received'}`;
            messageDiv.id = `msg-${msg.id}`;
            
            const bubble = document.createElement('div');
            bubble.className = 'message-bubble';
            if (msg.is_recalled) {
                bubble.style.background = '#f0f0f0';
            }
            
            const messageText = document.createElement('span');
            if (msg.is_recalled) {
                messageText.style.color = '#999';
                messageText.style.fontStyle = 'italic';
                messageText.textContent = `${isSent ? '你' : '对方'}撤回了一条消息`;
            } else {
                messageText.textContent = msg.message;
            }
            bubble.appendChild(messageText);
            
            const timeDiv = document.createElement('div');
            timeDiv.className = 'message-time';
            timeDiv.textContent = new Date(msg.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
            bubble.appendChild(timeDiv);
            
            messageDiv.appendChild(bubble);
            
            // 添加撤回按钮（默认隐藏）
            if (canRecall) {
                const recallBtn = document.createElement('button');
                recallBtn.className = 'recall-btn';
                recallBtn.style.display = 'none'; // 默认隐藏
                recallBtn.textContent = '撤回';
                recallBtn.onclick = (e) => {
                    e.stopPropagation();
                    recallMessage(msg.id, messageDiv);
                };
                messageDiv.appendChild(recallBtn);
                
                // 点击消息气泡显示/隐藏撤回按钮
                bubble.onclick = (e) => {
                    e.stopPropagation();
                    // 先隐藏所有撤回按钮
                    document.querySelectorAll('.recall-btn').forEach(btn => btn.style.display = 'none');
                    // 显示当前消息的撤回按钮
                    recallBtn.style.display = 'block';
                };
            }
            
            container.appendChild(messageDiv);
        });
        lastMessageCount = messages.length;
    }
    
    // 如果之前在底部，平滑滚动到底部（使用requestAnimationFrame优化）
    if (wasAtBottom) {
        requestAnimationFrame(() => {
            container.scrollTop = container.scrollHeight;
        });
    }
}

// HTML转义函数（防止XSS攻击）
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 发送消息（优化：毫秒级显示，乐观更新）
async function sendMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    
    // 立即清空输入框（0ms响应）
    input.value = '';
    
    // 立即在UI上显示消息（毫秒级）
    const container = document.getElementById('chat-messages-container');
    if (!container) return;
    
    const tempId = 'temp-' + Date.now();
    
    // 创建消息元素（使用DOM方式而不是HTML字符串）
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message sent';
    messageDiv.id = tempId;
    
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    
    const messageText = document.createElement('span');
    messageText.textContent = text;
    bubble.appendChild(messageText);
    
    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time sending-indicator';
    timeDiv.textContent = '发送中...';
    bubble.appendChild(timeDiv);
    
    messageDiv.appendChild(bubble);
    container.appendChild(messageDiv);
    scrollToBottom();
    
    console.log(`📤 发送消息给用户 ${currentChatUserId}: "${text}"`);
    
    // 后台发送API请求
    try {
        const result = await apiRequest('/messages', {
            method: 'POST',
            body: JSON.stringify({
                receiverId: currentChatUserId,
                message: text
            })
        });
        
        if (result) {
            console.log('✅ 消息发送成功，消息ID:', result.messageId);
            
            // 更新临时消息的时间戳和ID
            const tempMsg = document.getElementById(tempId);
            if (tempMsg) {
                const timeEl = tempMsg.querySelector('.message-time');
                if (timeEl) {
                    timeEl.textContent = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
                    timeEl.classList.remove('sending-indicator');
                }
                
                // 更新为真实消息ID
                tempMsg.id = `msg-${result.messageId}`;
                
                // 添加撤回按钮（默认隐藏）
                const recallBtn = document.createElement('button');
                recallBtn.className = 'recall-btn';
                recallBtn.style.display = 'none';
                recallBtn.textContent = '撤回';
                recallBtn.onclick = (e) => {
                    e.stopPropagation();
                    recallMessage(result.messageId, tempMsg);
                };
                tempMsg.appendChild(recallBtn);
                
                // 点击消息气泡显示/隐藏撤回按钮
                const bubbleEl = tempMsg.querySelector('.message-bubble');
                if (bubbleEl) {
                    bubbleEl.onclick = (e) => {
                        e.stopPropagation();
                        // 先隐藏所有撤回按钮
                        document.querySelectorAll('.recall-btn').forEach(btn => btn.style.display = 'none');
                        // 显示当前消息的撤回按钮
                        recallBtn.style.display = 'block';
                    };
                }
            }
        } else {
            throw new Error('发送失败');
        }
    } catch (error) {
        console.error('❌ 消息发送失败:', error);
        
        // 失败时标记消息
        const tempMsg = document.getElementById(tempId);
        if (tempMsg) {
            const timeEl = tempMsg.querySelector('.message-time');
            if (timeEl) {
                timeEl.textContent = '❌ 发送失败';
                timeEl.style.color = '#ff4458';
                timeEl.classList.remove('sending-indicator');
            }
            
            // 3秒后移除失败消息
            setTimeout(() => {
                const failedMsg = document.getElementById(tempId);
                if (failedMsg) {
                    failedMsg.remove();
                }
            }, 3000);
        }
    }
}

// 滚动到底部（优化版 - 使用requestAnimationFrame）
function scrollToBottom() {
    requestAnimationFrame(() => {
        const container = document.getElementById('chat-messages-container');
        if (container) {
            container.scrollTo({
                top: container.scrollHeight,
                behavior: 'smooth'
            });
        }
    });
}

// 加载我的资料
function loadMyProfile() {
    if (!currentUser) return;
    
    const myPhoto = document.getElementById('my-photo');
    if (myPhoto) {
        myPhoto.src = currentUser.photo;
    }
    document.getElementById('profile-name').value = currentUser.name || '';
    document.getElementById('profile-gender').value = currentUser.gender || '';
    
    // 生日格式转换：从ISO格式转为yyyy-MM-dd
    const birthdayInput = document.getElementById('profile-birthday');
    if (currentUser.birthday) {
        const date = new Date(currentUser.birthday);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        birthdayInput.value = `${year}-${month}-${day}`;
    } else {
        birthdayInput.value = '';
    }
    
    document.getElementById('profile-zodiac').value = currentUser.zodiac || '';
    document.getElementById('profile-height').value = currentUser.height || '';
    document.getElementById('profile-relationship-status').value = currentUser.relationship_status || '';
    document.getElementById('profile-location').value = currentUser.location || '';
    document.getElementById('profile-hometown').value = currentUser.hometown || '';
    document.getElementById('profile-occupation').value = currentUser.occupation || '';
    document.getElementById('profile-education').value = currentUser.education || '';
    document.getElementById('profile-income-range').value = currentUser.income_range || '';
    document.getElementById('profile-personality').value = currentUser.personality || '';
    document.getElementById('profile-drinking').value = currentUser.drinking || '';
    document.getElementById('profile-smoking').value = currentUser.smoking || '';
    document.getElementById('profile-bio').value = currentUser.bio || '';
    
    // 加载标签
    const tagsContainer = document.getElementById('tags-container');
    tagsContainer.innerHTML = '';
    if (currentUser.tags && currentUser.tags.length > 0) {
        currentUser.tags.forEach(tag => {
            addTagElement(tag);
        });
    }
}

// 计算星座
function calculateZodiac(birthday) {
    if (!birthday) return '';
    const date = new Date(birthday);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    
    const zodiacs = [
        { name: '摩羯座', start: [12, 22], end: [1, 19] },
        { name: '水瓶座', start: [1, 20], end: [2, 18] },
        { name: '双鱼座', start: [2, 19], end: [3, 20] },
        { name: '白羊座', start: [3, 21], end: [4, 19] },
        { name: '金牛座', start: [4, 20], end: [5, 20] },
        { name: '双子座', start: [5, 21], end: [6, 21] },
        { name: '巨蟹座', start: [6, 22], end: [7, 22] },
        { name: '狮子座', start: [7, 23], end: [8, 22] },
        { name: '处女座', start: [8, 23], end: [9, 22] },
        { name: '天秤座', start: [9, 23], end: [10, 23] },
        { name: '天蝎座', start: [10, 24], end: [11, 22] },
        { name: '射手座', start: [11, 23], end: [12, 21] }
    ];
    
    for (const zodiac of zodiacs) {
        const [startM, startD] = zodiac.start;
        const [endM, endD] = zodiac.end;
        
        if ((month === startM && day >= startD) || (month === endM && day <= endD)) {
            return zodiac.name;
        }
    }
    
    return zodiacs[0].name; // 默认摩羯座
}

// 设置资料表单
function setupProfileForm() {
    const form = document.getElementById('profile-form');
    if (!form) return;
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        await saveProfile();
    });
    
    // 生日输入自动计算星座
    const birthdayInput = document.getElementById('profile-birthday');
    const zodiacInput = document.getElementById('profile-zodiac');
    
    if (birthdayInput && zodiacInput) {
        birthdayInput.addEventListener('change', function() {
            const zodiac = calculateZodiac(this.value);
            zodiacInput.value = zodiac;
        });
    }
    
    // 标签输入
    const tagInput = document.getElementById('tag-input');
    if (tagInput) {
        tagInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                const tag = this.value.trim();
                if (tag && (!currentUser.tags || currentUser.tags.length < 8)) {
                    if (!currentUser.tags) currentUser.tags = [];
                    currentUser.tags.push(tag);
                    addTagElement(tag);
                    this.value = '';
                }
            }
        });
    }
    
    // 头像上传
    const editPhotoBtn = document.getElementById('edit-photo-btn');
    const avatarUpload = document.getElementById('avatar-upload');
    
    if (editPhotoBtn && avatarUpload) {
        editPhotoBtn.addEventListener('click', function() {
            avatarUpload.click();
        });
    }
    
    if (avatarUpload) {
        avatarUpload.addEventListener('change', async function(e) {
            const file = e.target.files[0];
            if (!file) return;
        
        // 检查文件类型
        if (!file.type.startsWith('image/')) {
            alert('请选择图片文件');
            return;
        }
        
        // 检查文件大小（5MB）
        if (file.size > 5 * 1024 * 1024) {
            alert('图片大小不能超过5MB');
            return;
        }
        
        // 显示上传提示
        editPhotoBtn.textContent = '⏳ 上传中...';
        editPhotoBtn.disabled = true;
        
        // 创建FormData上传文件
        const formData = new FormData();
        formData.append('avatar', file);
        
        try {
            const token = getToken();
            const response = await fetch(`${API_URL}/upload-avatar`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            const data = await response.json();
            
            if (response.ok) {
                // 更新头像显示
                document.getElementById('my-photo').src = data.photo;
                currentUser.photo = data.photo;
                localStorage.setItem('user', JSON.stringify(currentUser));
                alert('头像上传成功！');
            } else {
                throw new Error(data.error || '上传失败');
            }
        } catch (error) {
            console.error('上传头像错误:', error);
            alert('上传失败：' + error.message);
        } finally {
            editPhotoBtn.textContent = '📷 上传头像';
            editPhotoBtn.disabled = false;
            avatarUpload.value = ''; // 清空文件选择
            }
        });
    }
    
    // 相册上传
    const photoUpload = document.getElementById('photo-upload');
    const photoGalleryGrid = document.getElementById('photo-gallery-grid');
    
    // 加载用户照片
    loadUserPhotos();
    
    // 点击网格区域上传照片
    if (photoGalleryGrid) {
        photoGalleryGrid.addEventListener('click', function(e) {
            if (e.target.classList.contains('add-photo') || e.target.closest('.add-photo')) {
                photoUpload.click();
            }
        });
    }
    
    // 照片上传处理
    if (photoUpload) {
        photoUpload.addEventListener('change', async function(e) {
            const file = e.target.files[0];
            if (!file) return;
            
            // 检查文件类型
            if (!file.type.startsWith('image/')) {
                alert('请选择图片文件');
                return;
            }
            
            // 检查文件大小（5MB）
            if (file.size > 5 * 1024 * 1024) {
                alert('图片大小不能超过5MB');
                return;
            }
            
            // 检查照片数量
            const currentCount = photoGalleryGrid.querySelectorAll('.photo-item:not(.add-photo)').length;
            if (currentCount >= 9) {
                alert('最多只能上传9张照片');
                return;
            }
            
            // 创建FormData上传文件
            const formData = new FormData();
            formData.append('photo', file);
            
            // 显示上传提示
            const addPhotoBtn = photoGalleryGrid.querySelector('.add-photo');
            if (addPhotoBtn) {
                addPhotoBtn.innerHTML = '⏳<br>上传中...';
            }
            
            try {
                const token = getToken();
                const response = await fetch(`${API_URL}/photos`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: formData
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    alert('照片上传成功！');
                    await loadUserPhotos();
                } else {
                    throw new Error(data.error || '上传失败');
                }
            } catch (error) {
                console.error('上传照片错误:', error);
                alert('上传失败：' + error.message);
            } finally {
                photoUpload.value = ''; // 清空文件选择
                if (addPhotoBtn) {
                    addPhotoBtn.innerHTML = '+<br>添加照片';
                }
            }
        });
    }
}

// 添加标签元素
function addTagElement(tag) {
    const tagsContainer = document.getElementById('tags-container');
    const tagEl = document.createElement('div');
    tagEl.className = 'profile-tag';
    tagEl.innerHTML = `
        ${tag}
        <span class="remove-tag" onclick="removeTag('${tag}')">×</span>
    `;
    tagsContainer.appendChild(tagEl);
}

// 移除标签
function removeTag(tag) {
    if (currentUser.tags) {
        currentUser.tags = currentUser.tags.filter(t => t !== tag);
        loadMyProfile();
    }
}

// 保存资料
async function saveProfile() {
    const name = document.getElementById('profile-name').value;
    const gender = document.getElementById('profile-gender').value;
    const birthday = document.getElementById('profile-birthday').value;
    const zodiac = document.getElementById('profile-zodiac').value;
    const height = document.getElementById('profile-height').value ? parseInt(document.getElementById('profile-height').value) : null;
    const relationshipStatus = document.getElementById('profile-relationship-status').value;
    const location = document.getElementById('profile-location').value;
    const hometown = document.getElementById('profile-hometown').value;
    const occupation = document.getElementById('profile-occupation').value;
    const education = document.getElementById('profile-education').value;
    const incomeRange = document.getElementById('profile-income-range').value;
    const personality = document.getElementById('profile-personality').value;
    const drinking = document.getElementById('profile-drinking').value;
    const smoking = document.getElementById('profile-smoking').value;
    const bio = document.getElementById('profile-bio').value;
    
    // 从生日计算年龄
    let age = null;
    if (birthday) {
        const birthDate = new Date(birthday);
        const today = new Date();
        age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
    }
    
    const result = await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify({
            name,
            age,
            gender,
            birthday,
            zodiac,
            height,
            relationship_status: relationshipStatus,
            location,
            hometown,
            occupation,
            education,
            income_range: incomeRange,
            personality,
            drinking,
            smoking,
            bio,
            tags: currentUser.tags || []
        })
    });
    
    if (result) {
        showSuccessAnimation();
        Toast.success('资料保存成功！');
        await loadUserProfile();
    }
}

// 全局函数供HTML调用
window.closeMatchModal = closeMatchModal;
window.openChat = openChat;
window.removeTag = removeTag;
window.logout = logout;
// 全局函数供HTML调用
window.closeMobileChat = closeMobileChat;

// 加载用户照片
async function loadUserPhotos() {
    try {
        const photos = await apiRequest('/photos');
        if (!photos) return;
        
        const photoGalleryGrid = document.getElementById('photo-gallery-grid');
        if (!photoGalleryGrid) return;
        
        // 清空现有照片
        photoGalleryGrid.innerHTML = '';
        
        // 显示照片
        photos.forEach((photo, index) => {
            const photoItem = document.createElement('div');
            photoItem.className = 'photo-item';
            if (index === 0) {
                photoItem.classList.add('main-photo');
            }
            
            photoItem.innerHTML = `
                <img src="${photo.photo_url}" alt="照片${index + 1}" style="cursor: pointer;">
                <button class="photo-delete-btn" onclick="deletePhoto(${photo.id})">×</button>
            `;
            
            // 给图片添加点击事件，支持放大查看
            const img = photoItem.querySelector('img');
            if (img) {
                img.onclick = (e) => {
                    e.stopPropagation(); // 防止触发其他事件
                    viewFullPhoto(photo.photo_url);
                };
            }
            
            photoGalleryGrid.appendChild(photoItem);
        });
        
        // 如果照片数量少于9张，显示添加按钮
        if (photos.length < 9) {
            const addPhotoBtn = document.createElement('div');
            addPhotoBtn.className = 'photo-item add-photo';
            addPhotoBtn.innerHTML = '+<br>添加照片';
            photoGalleryGrid.appendChild(addPhotoBtn);
        }
        
        // 更新照片计数
        const photoCount = document.getElementById('photo-count');
        if (photoCount) {
            photoCount.textContent = `${photos.length}/9`;
        }
    } catch (error) {
        console.error('加载照片错误:', error);
    }
}

// 删除照片
async function deletePhoto(photoId) {
    if (!confirm('确定要删除这张照片吗？')) return;
    
    try {
        const result = await apiRequest(`/photos/${photoId}`, {
            method: 'DELETE'
        });
        
        if (result) {
            alert('照片已删除');
            await loadUserPhotos();
        }
    } catch (error) {
        console.error('删除照片错误:', error);
        alert('删除失败：' + error.message);
    }
}

// 全局函数供HTML调用
window.deletePhoto = deletePhoto;

// ==================== 戳一戳功能 ====================

let currentPokeUserId = null;
let pokeMessages = [];

// 设置戳一戳按钮事件
function setupPokeButton() {
    const pokeBtn = document.getElementById('poke-btn');
    if (pokeBtn) {
        pokeBtn.addEventListener('click', handlePoke);
    }
}

// 处理戳一戳点击
async function handlePoke() {
    if (currentUserIndex >= discoverUsers.length) return;
    
    const user = discoverUsers[currentUserIndex];
    currentPokeUserId = user.id;
    
    // 先检查是否还有剩余次数
    const limitData = await apiRequest('/poke-limit');
    if (!limitData) return;
    
    if (limitData.remaining <= 0) {
        Toast.warning('今日戳一戳次数已用完，明天再来吧！');
        return;
    }
    
    // 加载剩余次数
    await loadPokeLimit();
    
    // 加载问候语列表
    await loadPokeMessages();
    
    // 显示戳一戳弹窗
    document.getElementById('poke-modal').classList.add('show');
}

// 加载戳一戳剩余次数
async function loadPokeLimit() {
    try {
        const data = await apiRequest('/poke-limit');
        if (data) {
            // 更新新HTML结构中的元素
            const limitInfo = document.querySelector('.poke-limit-info');
            if (limitInfo) {
                limitInfo.textContent = `今日剩余次数: ${data.remaining}/3`;
            }
        }
    } catch (error) {
        console.error('加载戳一戳限制错误:', error);
    }
}

// 加载问候语列表
async function loadPokeMessages() {
    try {
        const messages = await apiRequest('/poke-messages');
        if (messages) {
            pokeMessages = messages;
            displayPokeMessages();
        }
    } catch (error) {
        console.error('加载问候语错误:', error);
    }
}

// 显示问候语列表
function displayPokeMessages() {
    const list = document.getElementById('poke-messages-list');
    list.innerHTML = '';
    
    pokeMessages.forEach((message, index) => {
        const item = document.createElement('div');
        item.className = 'poke-message-item';
        item.textContent = message;
        item.addEventListener('click', () => sendPoke(message));
        list.appendChild(item);
    });
}

// 发送戳一戳
async function sendPoke(message) {
    try {
        const result = await apiRequest('/poke', {
            method: 'POST',
            body: JSON.stringify({
                pokedUserId: currentPokeUserId,
                message: message
            })
        });
        
        if (result) {
            Toast.success(`💫 戳一戳已发送！今日剩余 ${result.remainingPokes} 次`);
            closePokeModal();
            
            // 不再自动切换用户，让用户可以继续操作（喜欢/不喜欢/Super Like）
            // 用户可以自己选择是否继续查看这个人
        }
    } catch (error) {
        console.error('发送戳一戳错误:', error);
        // 错误已经在apiRequest中通过Toast显示了
    }
}

// 显示自定义消息输入
function showCustomPokeMessage() {
    const customMessage = prompt('输入自定义消息（最多200字）：');
    if (customMessage && customMessage.trim()) {
        if (customMessage.length > 200) {
            alert('消息太长了，请控制在200字以内');
            return;
        }
        sendPoke(customMessage.trim());
    }
}

// 关闭戳一戳弹窗
function closePokeModal() {
    document.getElementById('poke-modal').classList.remove('show');
    currentPokeUserId = null;
}

// 显示收到戳一戳通知
function showPokeNotification(data) {
    const notification = document.getElementById('poke-notification');
    document.getElementById('poke-notification-avatar').src = data.pokerPhoto;
    document.getElementById('poke-notification-name').textContent = data.pokerName;
    document.getElementById('poke-notification-message').textContent = 
        data.message || '对你感兴趣～';
    
    notification.style.display = 'block';
    
    // 5秒后自动关闭
    setTimeout(() => {
        closePokeNotification();
    }, 5000);
}

// 关闭戳一戳通知
function closePokeNotification() {
    const notification = document.getElementById('poke-notification');
    notification.style.animation = 'slideOutRight 0.5s ease';
    setTimeout(() => {
        notification.style.display = 'none';
        notification.style.animation = '';
    }, 500);
}

// 全局函数供HTML调用
window.closePokeModal = closePokeModal;
window.showCustomPokeMessage = showCustomPokeMessage;
window.closePokeNotification = closePokeNotification;

// ==================== 访客记录功能 ====================

// 显示访客列表骨架屏
function showVisitorsSkeleton() {
    const visitorsList = document.getElementById('visitors-list');
    if (!visitorsList) return;
    
    visitorsList.innerHTML = '';
    
    // 创建6个骨架屏访客卡片
    for (let i = 0; i < 6; i++) {
        const skeletonCard = document.createElement('div');
        skeletonCard.className = 'visitor-card';
        skeletonCard.innerHTML = `
            <div class="skeleton" style="width: 80px; height: 80px; border-radius: 50%; margin-bottom: 0.5rem;"></div>
            <div class="skeleton skeleton-text" style="width: 60px; height: 18px; margin-bottom: 0.3rem;"></div>
            <div class="skeleton skeleton-text short" style="width: 80px; height: 14px; margin-bottom: 0.3rem;"></div>
            <div class="skeleton skeleton-text short" style="width: 70px; height: 12px;"></div>
        `;
        visitorsList.appendChild(skeletonCard);
    }
}

// 加载访客列表
async function loadVisitors() {
    try {
        // 显示骨架屏
        showVisitorsSkeleton();
        
        const visitors = await apiRequest('/visitors?limit=50');
        if (!visitors) return;
        
        const visitorsList = document.getElementById('visitors-list');
        const visitorsCount = document.getElementById('visitors-count');
        
        // 对访客进行去重，同一用户只保留最新的访问记录
        const uniqueVisitors = [];
        const visitorMap = new Map();
        
        visitors.forEach(visitor => {
            const visitorId = visitor.visitor_id;
            const visitTime = new Date(visitor.visit_time).getTime();
            
            // 如果该访客已存在，比较访问时间
            if (visitorMap.has(visitorId)) {
                const existingVisitTime = new Date(visitorMap.get(visitorId).visit_time).getTime();
                // 只保留最新的访问记录
                if (visitTime > existingVisitTime) {
                    visitorMap.set(visitorId, visitor);
                }
            } else {
                visitorMap.set(visitorId, visitor);
            }
        });
        
        // 将去重后的访客转为数组，并按访问时间降序排列
        uniqueVisitors.push(...visitorMap.values());
        uniqueVisitors.sort((a, b) => new Date(b.visit_time) - new Date(a.visit_time));
        
        // 更新访客数量（显示去重后的唯一访客数）
        visitorsCount.textContent = uniqueVisitors.length;
        
        if (uniqueVisitors.length === 0) {
            visitorsList.innerHTML = `
                <div class="visitors-empty">
                    <div class="visitors-empty-icon">👁️</div>
                    <p>还没有人访问过你的资料</p>
                </div>
            `;
            return;
        }
        
        // 显示访客列表
        visitorsList.innerHTML = '';
        uniqueVisitors.forEach(visitor => {
            const card = document.createElement('div');
            card.className = 'visitor-card';
            card.onclick = () => viewVisitorProfile(visitor.visitor_id);
            
            const timeAgo = formatTimeAgo(visitor.visit_time);
            
            card.innerHTML = `
                <div style="position: relative; display: inline-block;">
                    <img data-src="${visitor.photo}" alt="${visitor.name}" class="visitor-avatar lazy-img">
                    ${visitor.isOnline ? '<span class="online-indicator"></span>' : ''}
                </div>
                <div class="visitor-name">${visitor.name}</div>
                <div class="visitor-info">${visitor.age}岁 · ${visitor.gender}</div>
                <div class="visitor-time">${timeAgo}</div>
            `;
            
            visitorsList.appendChild(card);
        });
        
        // 对新添加的图片启用懒加载
        lazyLoader.observeAll('.lazy-img');
    } catch (error) {
        console.error('加载访客列表错误:', error);
    }
}

// 查看访客资料
async function viewVisitorProfile(userId) {
    try {
        // 记录访问
        await recordVisit(userId);
        
        // 获取用户资料
        const response = await fetch(`${API_URL}/users/${userId}`, {
            headers: {
                'Authorization': `Bearer ${getToken()}`
            }
        });
        
        if (!response.ok) {
            throw new Error('获取用户资料失败');
        }
        
        const user = await response.json();
        
        // 显示资料弹窗
        showUserProfileModal(user);
    } catch (error) {
        console.error('查看资料错误:', error);
        alert('无法查看该用户资料');
    }
}

// 显示用户资料弹窗（完整版 - 包含相册和所有详细信息）
function showUserProfileModal(user) {
    const modal = document.getElementById('user-profile-modal');
    if (!modal) {
        // 创建弹窗
        const modalHtml = `
            <div class="poke-modal" id="user-profile-modal">
                <div class="poke-modal-content" style="max-width: 600px; max-height: 85vh; overflow-y: auto;">
                    <button class="poke-modal-close" onclick="closeUserProfileModal()">×</button>
                    <div id="user-profile-content"></div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }
    
    // 计算配对度
    const matchScore = calculateMatchScore(currentUser, user);
    
    // 生成相册HTML
    let photosHtml = '';
    if (user.photos && user.photos.length > 0) {
        photosHtml = `
            <div style="margin-bottom: 1.5rem;">
                <h3 style="color: #667eea; margin-bottom: 0.8rem;">📷 相册 (${user.photos.length})</h3>
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem;">
                    ${user.photos.map(photo => `
                        <div style="position: relative; padding-bottom: 100%; overflow: hidden; border-radius: 10px; cursor: pointer;" onclick="viewFullPhoto('${photo.photo_url}')">
                            <img src="${photo.photo_url}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 0.3s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }
    
    // 填充内容
    const content = document.getElementById('user-profile-content');
    content.innerHTML = `
        <div style="text-align: center; margin-bottom: 1.5rem;">
            <img src="${user.photo}" alt="${user.name}" style="width: 120px; height: 120px; border-radius: 50%; object-fit: cover; border: 4px solid #667eea; margin-bottom: 1rem;">
            <h2 style="margin: 0.5rem 0; color: #333;">${user.name}</h2>
            <p style="color: #666; margin: 0.3rem 0;">${user.age}岁 · ${user.gender}</p>
            <p style="color: #999; margin: 0.3rem 0;">📍 ${user.location || '未知'}</p>
            ${user.zodiac ? `<p style="color: #999; margin: 0.3rem 0;">⭐ ${user.zodiac}</p>` : ''}
            ${user.isOnline ? '<p style="color: #4caf50; font-size: 0.9rem;">● 在线</p>' : ''}
        </div>
        
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 1rem; border-radius: 12px; text-align: center; margin-bottom: 1.5rem;">
            <div style="font-size: 2rem; font-weight: bold;">${matchScore}%</div>
            <div style="font-size: 0.9rem; opacity: 0.9;">匹配度</div>
        </div>
        
        ${user.bio ? `<div style="margin-bottom: 1.5rem;">
            <h3 style="color: #667eea; margin-bottom: 0.5rem;">✨ 个人简介</h3>
            <p style="color: #666; line-height: 1.6;">${user.bio}</p>
        </div>` : ''}
        
        ${photosHtml}
        
        ${user.tags && user.tags.length > 0 ? `<div style="margin-bottom: 1.5rem;">
            <h3 style="color: #667eea; margin-bottom: 0.5rem;">🏷️ 兴趣标签</h3>
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                ${user.tags.map(tag => `<span style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%); border: 1px solid rgba(102, 126, 234, 0.2); color: #667eea; padding: 0.4rem 1rem; border-radius: 20px; font-size: 0.9rem;">${tag}</span>`).join('')}
            </div>
        </div>` : ''}
        
        <div style="margin-bottom: 1.5rem;">
            <h3 style="color: #667eea; margin-bottom: 0.8rem;">📋 基本信息</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem;">
                ${user.height ? `<div style="padding: 0.8rem; background: #f5f7fa; border-radius: 10px;">
                    <div style="color: #999; font-size: 0.85rem;">身高</div>
                    <div style="color: #333; font-weight: 600; margin-top: 0.3rem;">${user.height}cm</div>
                </div>` : ''}
                ${user.occupation ? `<div style="padding: 0.8rem; background: #f5f7fa; border-radius: 10px;">
                    <div style="color: #999; font-size: 0.85rem;">职业</div>
                    <div style="color: #333; font-weight: 600; margin-top: 0.3rem;">${user.occupation}</div>
                </div>` : ''}
                ${user.education ? `<div style="padding: 0.8rem; background: #f5f7fa; border-radius: 10px;">
                    <div style="color: #999; font-size: 0.85rem;">学历</div>
                    <div style="color: #333; font-weight: 600; margin-top: 0.3rem;">${user.education}</div>
                </div>` : ''}
                ${user.income_range ? `<div style="padding: 0.8rem; background: #f5f7fa; border-radius: 10px;">
                    <div style="color: #999; font-size: 0.85rem;">收入</div>
                    <div style="color: #333; font-weight: 600; margin-top: 0.3rem;">${user.income_range}</div>
                </div>` : ''}
                ${user.hometown ? `<div style="padding: 0.8rem; background: #f5f7fa; border-radius: 10px;">
                    <div style="color: #999; font-size: 0.85rem;">家乡</div>
                    <div style="color: #333; font-weight: 600; margin-top: 0.3rem;">${user.hometown}</div>
                </div>` : ''}
                ${user.relationship_status ? `<div style="padding: 0.8rem; background: #f5f7fa; border-radius: 10px;">
                    <div style="color: #999; font-size: 0.85rem;">感情状态</div>
                    <div style="color: #333; font-weight: 600; margin-top: 0.3rem;">${user.relationship_status}</div>
                </div>` : ''}
            </div>
        </div>
        
        ${user.personality || user.drinking || user.smoking ? `<div style="margin-bottom: 1.5rem;">
            <h3 style="color: #667eea; margin-bottom: 0.8rem;">🌈 生活方式</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem;">
                ${user.personality ? `<div style="padding: 0.8rem; background: #f5f7fa; border-radius: 10px;">
                    <div style="color: #999; font-size: 0.85rem;">性格</div>
                    <div style="color: #333; font-weight: 600; margin-top: 0.3rem;">${user.personality}</div>
                </div>` : ''}
                ${user.drinking ? `<div style="padding: 0.8rem; background: #f5f7fa; border-radius: 10px;">
                    <div style="color: #999; font-size: 0.85rem;">饮酒</div>
                    <div style="color: #333; font-weight: 600; margin-top: 0.3rem;">${user.drinking}</div>
                </div>` : ''}
                ${user.smoking ? `<div style="padding: 0.8rem; background: #f5f7fa; border-radius: 10px;">
                    <div style="color: #999; font-size: 0.85rem;">吸烟</div>
                    <div style="color: #333; font-weight: 600; margin-top: 0.3rem;">${user.smoking}</div>
                </div>` : ''}
            </div>
        </div>` : ''}
    `;
    
    document.getElementById('user-profile-modal').classList.add('show');
}

// 关闭用户资料弹窗
function closeUserProfileModal() {
    const modal = document.getElementById('user-profile-modal');
    if (modal) {
        modal.classList.remove('show');
    }
}

// 全屏查看照片
function viewFullPhoto(photoUrl) {
    // 创建全屏照片查看器
    const viewer = document.createElement('div');
    viewer.className = 'photo-viewer';
    viewer.innerHTML = `
        <div class="photo-viewer-overlay"></div>
        <button class="photo-viewer-close">×</button>
        <img src="${photoUrl}" class="photo-viewer-image" alt="照片">
    `;
    
    document.body.appendChild(viewer);
    
    // 延迟添加show类以触发动画
    setTimeout(() => viewer.classList.add('show'), 10);
    
    // 点击关闭按钮或背景关闭
    const closeBtn = viewer.querySelector('.photo-viewer-close');
    const overlay = viewer.querySelector('.photo-viewer-overlay');
    
    const closeViewer = () => {
        viewer.classList.remove('show');
        setTimeout(() => viewer.remove(), 300);
    };
    
    closeBtn.onclick = closeViewer;
    overlay.onclick = closeViewer;
    
    // 按ESC键关闭
    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            closeViewer();
            document.removeEventListener('keydown', handleEsc);
        }
    };
    document.addEventListener('keydown', handleEsc);
}

// 全局函数供HTML调用
window.closeUserProfileModal = closeUserProfileModal;
window.viewFullPhoto = viewFullPhoto;

// 记录访客（当查看他人资料时调用）
async function recordVisit(userId) {
    try {
        await apiRequest('/record-visit', {
            method: 'POST',
            body: JSON.stringify({ visitedUserId: userId })
        });
    } catch (error) {
        console.error('记录访客错误:', error);
    }
}

// 格式化时间（多久之前）
function formatTimeAgo(timestamp) {
    const now = new Date();
    const past = new Date(timestamp);
    const diffMs = now - past;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}周前`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)}个月前`;
    return `${Math.floor(diffDays / 365)}年前`;
}

// 全局函数供HTML调用
window.loadVisitors = loadVisitors;
window.viewVisitorProfile = viewVisitorProfile;

// ==================== 消息撤回功能 ====================

// 撤回消息
async function recallMessage(messageId, messageElement) {
    if (!confirm('确定要撤回这条消息吗？')) return;
    
    try {
        const result = await apiRequest(`/messages/${messageId}/recall`, {
            method: 'POST'
        });
        
        if (result) {
            // 更新消息显示为已撤回
            const bubble = messageElement.querySelector('.message-bubble');
            if (bubble) {
                bubble.innerHTML = `
                    <span style="color: #999; font-style: italic;">你撤回了一条消息</span>
                    <div class="message-time">${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</div>
                `;
                bubble.style.background = '#f0f0f0';
                // 移除点击事件
                bubble.onclick = null;
            }
            
            // 移除撤回按钮
            const recallBtn = messageElement.querySelector('.recall-btn');
            if (recallBtn) {
                recallBtn.remove();
            }
            
            // 刷新对话列表，更新最后一条消息的显示
            await loadConversations();
            
            Toast.success('消息已撤回');
        }
    } catch (error) {
        console.error('撤回消息错误:', error);
    }
}

// 检查消息是否可以撤回
function canRecallMessage(message) {
    // 不是自己发送的消息不能撤回
    if (message.sender_id !== currentUser.id) return false;
    
    // 已撤回的消息不能再撤回
    if (message.is_recalled) return false;
    
    // 移除已读检查 - 发送者应该可以撤回自己的消息，不管对方是否已读
    // if (message.is_read) return false;
    
    // 超过2分钟不能撤回
    const now = new Date();
    const createdAt = new Date(message.created_at);
    const diffMinutes = (now - createdAt) / 60000;
    
    return diffMinutes <= 2;
}

// 全局函数供HTML调用
window.recallMessage = recallMessage;

// ==================== 黑名单功能 ====================

// 拉黑用户
async function blockUser(userId, userName) {
    if (!confirm(`确定要拉黑 ${userName} 吗？\n拉黑后：\n• 不再推荐给你\n• 无法查看彼此资料\n• 自动解除匹配和对话`)) {
        return;
    }
    
    try {
        const result = await apiRequest('/blacklist', {
            method: 'POST',
            body: JSON.stringify({ blockedUserId: userId })
        });
        
        if (result) {
            alert('已拉黑该用户');
            
            // 如果在发现页面，跳到下一个用户
            if (currentUserIndex < discoverUsers.length && discoverUsers[currentUserIndex].id === userId) {
                currentUserIndex++;
                loadCurrentUser();
            }
            
            // 刷新匹配列表
            await loadMatches();
            
            // 刷新对话列表
            await loadConversations();
        }
    } catch (error) {
        console.error('拉黑用户错误:', error);
    }
}

// 取消拉黑
async function unblockUser(userId, userName) {
    if (!confirm(`确定要取消拉黑 ${userName} 吗？`)) {
        return;
    }
    
    try {
        const result = await apiRequest(`/blacklist/${userId}`, {
            method: 'DELETE'
        });
        
        if (result) {
            alert('已取消拉黑');
            await loadBlacklist();
        }
    } catch (error) {
        console.error('取消拉黑错误:', error);
    }
}

// 加载黑名单
async function loadBlacklist() {
    try {
        const blacklist = await apiRequest('/blacklist');
        if (!blacklist) return;
        
        const blacklistContainer = document.getElementById('blacklist-container');
        if (!blacklistContainer) return;
        
        if (blacklist.length === 0) {
            blacklistContainer.innerHTML = `
                <div class="blacklist-empty">
                    <div class="blacklist-empty-icon">🚫</div>
                    <p>暂无拉黑用户</p>
                </div>
            `;
            return;
        }
        
        blacklistContainer.innerHTML = '';
        blacklist.forEach(item => {
            const card = document.createElement('div');
            card.className = 'blacklist-card';
            
            card.innerHTML = `
                <img src="${item.photo}" alt="${item.name}" class="blacklist-avatar">
                <div class="blacklist-info">
                    <div class="blacklist-name">${item.name}</div>
                    <div class="blacklist-details">${item.age}岁 · ${item.gender}</div>
                </div>
                <button class="unblock-btn" onclick="unblockUser(${item.blocked_user_id}, '${item.name}')">取消拉黑</button>
            `;
            
            blacklistContainer.appendChild(card);
        });
    } catch (error) {
        console.error('加载黑名单错误:', error);
    }
}

// 显示黑名单管理弹窗
function showBlacklistModal() {
    const modal = document.getElementById('blacklist-modal');
    if (modal) {
        modal.classList.add('show');
        loadBlacklist();
    }
}

// 关闭黑名单弹窗
function closeBlacklistModal() {
    const modal = document.getElementById('blacklist-modal');
    if (modal) {
        modal.classList.remove('show');
    }
}

// 全局函数供HTML调用
window.blockUser = blockUser;
window.unblockUser = unblockUser;
window.loadBlacklist = loadBlacklist;
window.showBlacklistModal = showBlacklistModal;

// ==================== 收藏功能 ====================

// 收藏列表
let favorites = [];
// 喜欢我的用户列表
let likedBy = [];

// 加载收藏列表
async function loadFavorites() {
    const favoritesList = await apiRequest('/favorites');
    if (favoritesList) {
        favorites = favoritesList;
        
        // 更新数量徽章
        const favoritesCount = document.getElementById('favorites-count');
        if (favoritesCount) {
            favoritesCount.textContent = favorites.length;
        }
        
        const matchesPage = document.getElementById('matches-page');
        if (matchesPage && matchesPage.classList.contains('active')) {
            displayFavorites();
        }
    }
}

// 加载喜欢我的用户列表
async function loadLikedBy() {
    const likedByList = await apiRequest('/liked-by');
    if (likedByList) {
        likedBy = likedByList;
        
        // 更新数量徽章
        const likedByCount = document.getElementById('liked-by-count');
        if (likedByCount) {
            likedByCount.textContent = likedBy.length;
        }
        
        const matchesPage = document.getElementById('matches-page');
        if (matchesPage && matchesPage.classList.contains('active')) {
            displayLikedBy();
        }
    }
}

// 切换匹配/收藏/喜欢我的标签
function switchMatchesTab(tab) {
    // 更新标签样式
    document.querySelectorAll('.matches-tab').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tab) {
            btn.classList.add('active');
        }
    });
    
    // 切换内容
    document.querySelectorAll('.matches-content').forEach(content => {
        content.classList.remove('active');
    });
    
    if (tab === 'matches') {
        document.getElementById('matches-content').classList.add('active');
        loadMatches();
    } else if (tab === 'favorites') {
        document.getElementById('favorites-content').classList.add('active');
        loadFavorites();
    } else if (tab === 'liked-by') {
        document.getElementById('liked-by-content').classList.add('active');
        loadLikedBy();
    }
}

// 显示收藏列表
function displayFavorites() {
    const grid = document.getElementById('favorites-grid');
    grid.innerHTML = '';
    
    if (favorites.length === 0) {
        grid.innerHTML = `
            <div class="favorites-empty" style="grid-column: 1/-1;">
                <div class="favorites-empty-icon">⭐</div>
                <div class="favorites-empty-title">还没有收藏</div>
                <div class="favorites-empty-message">
                    在发现页面遇到喜欢的人时<br>
                    点击星星按钮即可收藏
                </div>
                <button class="empty-action-btn" onclick="switchPage('discover'); document.querySelector('[data-page=discover]').click();">
                    🔍 去发现
                </button>
            </div>
        `;
        return;
    }
    
    favorites.forEach(user => {
        const card = document.createElement('div');
        card.className = 'match-card';
        card.innerHTML = `
            <div class="match-card-image">
                <img src="${user.photo}" alt="${user.name}">
                ${user.isOnline ? '<span class="online-indicator"></span>' : ''}
                <button class="favorite-remove-btn" onclick="removeFavorite(${user.id}, event)" title="取消收藏">
                    ⭐
                </button>
            </div>
            <div class="match-card-info">
                <div class="match-card-name">${user.name}${user.isOnline ? ' <span class="online-dot"></span>' : ''}</div>
                <div class="match-card-age">${user.age}岁</div>
            </div>
        `;
        
        // 点击卡片查看资料或聊天
        card.addEventListener('click', (e) => {
            // 如果点击的是取消收藏按钮，不触发其他操作
            if (e.target.closest('.favorite-remove-btn')) {
                return;
            }
            // 如果点击的是头像，显示资料；否则打开聊天
            if (e.target.closest('.match-card-image')) {
                viewVisitorProfile(user.id);
            } else {
                openChatWith(user.id);
            }
        });
        
        grid.appendChild(card);
    });
}

// 显示喜欢我的用户列表
function displayLikedBy() {
    const grid = document.getElementById('liked-by-grid');
    grid.innerHTML = '';
    
    if (likedBy.length === 0) {
        grid.innerHTML = `
            <div class="liked-by-empty" style="grid-column: 1/-1;">
                <div class="liked-by-empty-icon">💝</div>
                <div class="liked-by-empty-title">还没有人喜欢你</div>
                <div class="liked-by-empty-message">
                    继续完善资料，增加曝光度<br>
                    让更多人发现你的魅力！
                </div>
                <button class="empty-action-btn" onclick="switchPage('profile'); document.querySelector('[data-page=profile]').click();">
                    ✏️ 完善资料
                </button>
            </div>
        `;
        return;
    }
    
    likedBy.forEach(user => {
        const card = document.createElement('div');
        card.className = 'match-card';
        
        // 计算配对度
        const matchScore = calculateMatchScore(currentUser, user);
        const levelInfo = getMatchLevel(matchScore);
        
        card.innerHTML = `
            <div class="match-card-image" style="position: relative;">
                <img src="${user.photo}" alt="${user.name}">
                ${user.isOnline ? '<span class="online-indicator"></span>' : ''}
                <div style="position: absolute; top: 8px; right: 8px; background: ${levelInfo.color}; color: white; padding: 0.3rem 0.6rem; border-radius: 20px; font-size: 0.75rem; font-weight: bold; box-shadow: 0 2px 8px rgba(0,0,0,0.2);">
                    ${matchScore}% ${levelInfo.emoji}
                </div>
            </div>
            <div class="match-card-info">
                <div class="match-card-name">${user.name}${user.isOnline ? ' <span class="online-dot"></span>' : ''}</div>
                <div class="match-card-age">${user.age}岁 · ${formatTimeAgo(user.liked_at)}喜欢了你</div>
            </div>
        `;
        
        // 点击卡片查看资料或回应喜欢
        card.addEventListener('click', (e) => {
            // 如果点击的是头像，显示资料
            if (e.target.closest('.match-card-image')) {
                viewVisitorProfile(user.id);
            } else {
                // 否则显示操作弹窗
                showLikeBackModal(user);
            }
        });
        
        grid.appendChild(card);
    });
}

// 显示回应喜欢弹窗
function showLikeBackModal(user) {
    const matchScore = calculateMatchScore(currentUser, user);
    const levelInfo = getMatchLevel(matchScore);
    
    const modal = document.createElement('div');
    modal.className = 'poke-modal show';
    modal.innerHTML = `
        <div class="poke-modal-content" style="max-width: 400px;">
            <button class="poke-modal-close" onclick="this.closest('.poke-modal').remove()">×</button>
            
            <div style="text-align: center; padding: 1rem;">
                <img src="${user.photo}" alt="${user.name}" style="width: 100px; height: 100px; border-radius: 50%; object-fit: cover; border: 4px solid ${levelInfo.color}; margin-bottom: 1rem;">
                <h2 style="margin: 0.5rem 0; color: #333;">${user.name}</h2>
                <p style="color: #666; margin: 0.3rem 0;">${user.age}岁 · ${user.gender}</p>
                <p style="color: #999; margin: 0.3rem 0;">📍 ${user.location || '未知'}</p>
                
                <div style="background: linear-gradient(135deg, ${levelInfo.color} 0%, ${levelInfo.color}dd 100%); color: white; padding: 1rem; border-radius: 12px; text-align: center; margin: 1.5rem 0;">
                    <div style="font-size: 1.5rem; font-weight: bold;">${matchScore}% ${levelInfo.emoji}</div>
                    <div style="font-size: 0.9rem; opacity: 0.9;">${levelInfo.level}</div>
                </div>
                
                <p style="color: #999; font-size: 0.9rem; margin-bottom: 1.5rem;">
                    ${formatTimeAgo(user.liked_at)}喜欢了你
                </p>
                
                <div style="display: flex; gap: 1rem;">
                    <button onclick="this.closest('.poke-modal').remove()" style="flex: 1; padding: 0.8rem; background: #f5f7fa; border: none; border-radius: 8px; color: #666; cursor: pointer; font-size: 1rem;">
                        稍后决定
                    </button>
                    <button onclick="likeBackUser(${user.id}); this.closest('.poke-modal').remove();" style="flex: 1; padding: 0.8rem; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border: none; border-radius: 8px; color: white; cursor: pointer; font-size: 1rem; font-weight: bold;">
                        ❤️ 回应喜欢
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// 回应喜欢（直接喜欢对方）
async function likeBackUser(userId) {
    try {
        const result = await apiRequest('/match', {
            method: 'POST',
            body: JSON.stringify({
                matchedUserId: userId,
                action: 'like'
            })
        });
        
        if (result && result.matched) {
            Toast.success('💕 匹配成功！');
            showSuccessAnimation();
            
            // 显示匹配成功弹窗
            showMatchModal(result.user);
            
            // 刷新列表
            await loadLikedBy();
            await loadMatches();
        }
    } catch (error) {
        console.error('回应喜欢错误:', error);
    }
}

// 取消收藏
async function removeFavorite(userId, event) {
    if (event) {
        event.stopPropagation();
    }
    
    if (!confirm('确定要取消收藏吗？')) return;
    
    const result = await apiRequest(`/favorites/${userId}`, {
        method: 'DELETE'
    });
    
    if (result) {
        Toast.success('已取消收藏');
        await loadFavorites();
    }
}

// 全局函数供HTML调用
window.switchMatchesTab = switchMatchesTab;
window.removeFavorite = removeFavorite;
window.closeBlacklistModal = closeBlacklistModal;
window.likeBackUser = likeBackUser;

// ==================== 用户协议与隐私政策功能 ====================

// 显示用户协议弹窗
function showTermsModal() {
    const modal = document.getElementById('terms-modal');
    if (modal) {
        modal.classList.add('show');
    }
}

// 关闭用户协议弹窗
function closeTermsModal() {
    const modal = document.getElementById('terms-modal');
    if (modal) {
        modal.classList.remove('show');
    }
}

// 显示隐私政策弹窗
function showPrivacyModal() {
    const modal = document.getElementById('privacy-modal');
    if (modal) {
        modal.classList.add('show');
    }
}

// 关闭隐私政策弹窗
function closePrivacyModal() {
    const modal = document.getElementById('privacy-modal');
    if (modal) {
        modal.classList.remove('show');
    }
}

// 全局函数供HTML调用
window.showTermsModal = showTermsModal;
window.closeTermsModal = closeTermsModal;
window.showPrivacyModal = showPrivacyModal;
window.closePrivacyModal = closePrivacyModal;