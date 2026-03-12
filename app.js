// 模拟用户数据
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
    },
    {
        id: 3,
        name: "晓晓",
        age: 24,
        gender: "女",
        location: "广州",
        bio: "设计师，喜欢艺术和咖啡，享受慢节奏的生活。",
        photo: "https://i.pravatar.cc/500?img=5",
        tags: ["设计", "艺术", "咖啡", "瑜伽"]
    },
    {
        id: 4,
        name: "大伟",
        age: 30,
        gender: "男",
        location: "深圳",
        bio: "创业者，热爱挑战，喜欢健身和登山。",
        photo: "https://i.pravatar.cc/500?img=15",
        tags: ["创业", "健身", "登山", "投资"]
    },
    {
        id: 5,
        name: "萌萌",
        age: 23,
        gender: "女",
        location: "成都",
        bio: "教师，喜欢读书和弹钢琴，寻找温暖的陪伴。",
        photo: "https://i.pravatar.cc/500?img=9",
        tags: ["阅读", "钢琴", "美食", "宠物"]
    },
    {
        id: 6,
        name: "小杰",
        age: 27,
        gender: "男",
        location: "杭州",
        bio: "摄影爱好者，喜欢探索未知的世界。",
        photo: "https://i.pravatar.cc/500?img=13",
        tags: ["摄影", "旅行", "咖啡", "电影"]
    }
];

// 当前用户信息
let currentUser = {
    id: 0,
    name: "我",
    age: 25,
    gender: "男",
    location: "上海",
    bio: "这是你的个人简介，点击编辑完善资料。",
    photo: "https://i.pravatar.cc/500?img=33",
    tags: []
};

// 应用状态
let currentUserIndex = 0;
let matches = [];
let conversations = [];
let currentChatUserId = null;

// LocalStorage 键名
const STORAGE_KEYS = {
    CURRENT_USER: 'dating_app_current_user',
    CURRENT_INDEX: 'dating_app_current_index',
    MATCHES: 'dating_app_matches',
    CONVERSATIONS: 'dating_app_conversations'
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // 从localStorage加载数据
    loadFromStorage();
    
    // 初始化导航
    setupNavigation();
    
    // 加载第一个用户
    loadCurrentUser();
    
    // 设置按钮事件
    setupCardActions();
    
    // 加载我的资料
    loadMyProfile();
    
    // 设置资料表单
    setupProfileForm();
    
    // 如果是首次使用，初始化一些匹配和对话
    if (matches.length === 0 && conversations.length === 0) {
        initializeMatches();
    }
}

// 从localStorage加载数据
function loadFromStorage() {
    try {
        // 加载用户资料
        const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
        if (savedUser) {
            currentUser = JSON.parse(savedUser);
        }
        
        // 加载浏览进度
        const savedIndex = localStorage.getItem(STORAGE_KEYS.CURRENT_INDEX);
        if (savedIndex !== null) {
            currentUserIndex = parseInt(savedIndex);
        }
        
        // 加载匹配列表
        const savedMatches = localStorage.getItem(STORAGE_KEYS.MATCHES);
        if (savedMatches) {
            matches = JSON.parse(savedMatches);
        }
        
        // 加载对话记录
        const savedConversations = localStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
        if (savedConversations) {
            conversations = JSON.parse(savedConversations);
        }
        
        console.log('✅ 数据已从浏览器存储加载');
    } catch (error) {
        console.error('加载数据失败:', error);
    }
}

// 保存数据到localStorage
function saveToStorage() {
    try {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
        localStorage.setItem(STORAGE_KEYS.CURRENT_INDEX, currentUserIndex.toString());
        localStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(matches));
        localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
        console.log('💾 数据已保存到浏览器存储');
    } catch (error) {
        console.error('保存数据失败:', error);
    }
}

// 清除所有存储数据
function clearStorage() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_INDEX);
    localStorage.removeItem(STORAGE_KEYS.MATCHES);
    localStorage.removeItem(STORAGE_KEYS.CONVERSATIONS);
    console.log('🗑️ 所有数据已清除');
}

// 导出数据为JSON文件
function exportData() {
    try {
        const data = {
            currentUser: currentUser,
            currentUserIndex: currentUserIndex,
            matches: matches,
            conversations: conversations,
            exportTime: new Date().toISOString(),
            version: '1.0'
        };
        
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dating-app-data-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        alert('✅ 数据已导出！可以在其他浏览器导入此文件。');
        console.log('📤 数据已导出');
    } catch (error) {
        console.error('导出失败:', error);
        alert('❌ 导出失败：' + error.message);
    }
}

// 导入数据
function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const data = JSON.parse(event.target.result);
                
                // 验证数据格式
                if (!data.currentUser || !data.version) {
                    throw new Error('数据格式不正确');
                }
                
                // 确认导入
                if (!confirm('确定要导入数据吗？这将覆盖当前所有数据！')) {
                    return;
                }
                
                // 导入数据
                currentUser = data.currentUser;
                currentUserIndex = data.currentUserIndex || 0;
                matches = data.matches || [];
                conversations = data.conversations || [];
                
                // 保存到localStorage
                saveToStorage();
                
                alert('✅ 数据导入成功！页面将刷新。');
                console.log('📥 数据已导入');
                
                // 刷新页面
                location.reload();
            } catch (error) {
                console.error('导入失败:', error);
                alert('❌ 导入失败：' + error.message);
            }
        };
        
        reader.readAsText(file);
    };
    
    input.click();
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

// 切换页面
function switchPage(page) {
    const pages = document.querySelectorAll('.page');
    pages.forEach(p => p.classList.remove('active'));
    document.getElementById(page + '-page').classList.add('active');
    
    // 根据页面执行特定操作
    if (page === 'matches') {
        displayMatches();
    } else if (page === 'messages') {
        displayConversations();
    }
}

// 加载当前卡片用户
function loadCurrentUser() {
    if (currentUserIndex >= users.length) {
        showNoMoreUsers();
        return;
    }
    
    const user = users[currentUserIndex];
    const card = document.getElementById('current-card');
    
    document.getElementById('card-photo').src = user.photo;
    card.querySelector('.card-name').textContent = user.name;
    card.querySelector('.card-age').textContent = `${user.age}岁 · ${user.gender}`;
    card.querySelector('.card-location').textContent = `📍 ${user.location}`;
    card.querySelector('.card-bio').textContent = user.bio;
    
    // 显示标签
    const tagsContainer = card.querySelector('.card-tags');
    tagsContainer.innerHTML = '';
    user.tags.forEach(tag => {
        const tagEl = document.createElement('span');
        tagEl.className = 'tag';
        tagEl.textContent = tag;
        tagsContainer.appendChild(tagEl);
    });
}

// 显示没有更多用户
function showNoMoreUsers() {
    const card = document.getElementById('current-card');
    card.querySelector('.card-image').innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:white;font-size:1.5rem;">🎉 已浏览所有用户</div>';
    card.querySelector('.card-name').textContent = '暂无更多';
    card.querySelector('.card-age').textContent = '';
    card.querySelector('.card-location').textContent = '';
    card.querySelector('.card-bio').textContent = '稍后再来看看吧！';
    card.querySelector('.card-tags').innerHTML = '';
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
function handleDislike() {
    animateCard('left');
    setTimeout(() => {
        currentUserIndex++;
        saveToStorage(); // 保存浏览进度
        loadCurrentUser();
    }, 300);
}

// 处理喜欢
function handleLike() {
    const user = users[currentUserIndex];
    animateCard('right');
    
    // 随机匹配成功（50%概率）
    if (Math.random() > 0.5) {
        setTimeout(() => {
            showMatchModal(user);
            addMatch(user);
            saveToStorage(); // 保存匹配和对话
        }, 300);
    }
    
    setTimeout(() => {
        currentUserIndex++;
        saveToStorage(); // 保存浏览进度
        loadCurrentUser();
    }, 300);
}

// 处理超级喜欢
function handleSuperlike() {
    const user = users[currentUserIndex];
    animateCard('up');
    
    // 超级喜欢有更高匹配概率（80%）
    if (Math.random() > 0.2) {
        setTimeout(() => {
            showMatchModal(user);
            addMatch(user);
            saveToStorage(); // 保存匹配和对话
        }, 300);
    }
    
    setTimeout(() => {
        currentUserIndex++;
        saveToStorage(); // 保存浏览进度
        loadCurrentUser();
    }, 300);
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

// 添加匹配
function addMatch(user) {
    if (!matches.find(m => m.id === user.id)) {
        matches.push(user);
        // 创建新对话
        conversations.push({
            userId: user.id,
            user: user,
            messages: [],
            lastMessage: '开始聊天吧！',
            time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
        });
    }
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

// 显示匹配列表
function displayMatches() {
    const grid = document.getElementById('matches-grid');
    grid.innerHTML = '';
    
    if (matches.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align:center; color:#999; padding:3rem;">暂无匹配，去发现页面寻找吧！</p>';
        return;
    }
    
    matches.forEach(user => {
        const card = document.createElement('div');
        card.className = 'match-card';
        card.innerHTML = `
            <div class="match-card-image">
                <img src="${user.photo}" alt="${user.name}">
            </div>
            <div class="match-card-info">
                <div class="match-card-name">${user.name}</div>
                <div class="match-card-age">${user.age}岁</div>
            </div>
        `;
        card.addEventListener('click', () => {
            openChatWith(user.id);
        });
        grid.appendChild(card);
    });
}

// 打开与某人的聊天
function openChatWith(userId) {
    currentChatUserId = userId;
    switchPage('messages');
    document.querySelector('[data-page="messages"]').click();
    displayConversations();
    loadChat(userId);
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
        if (currentChatUserId === conv.userId) {
            item.classList.add('active');
        }
        item.innerHTML = `
            <div class="conversation-avatar">
                <img src="${conv.user.photo}" alt="${conv.user.name}">
            </div>
            <div class="conversation-info">
                <div class="conversation-name">${conv.user.name}</div>
                <div class="conversation-preview">${conv.lastMessage}</div>
            </div>
        `;
        item.addEventListener('click', () => {
            loadChat(conv.userId);
        });
        list.appendChild(item);
    });
}

// 加载聊天
function loadChat(userId) {
    currentChatUserId = userId;
    const conversation = conversations.find(c => c.userId === userId);
    if (!conversation) return;
    
    const chatArea = document.getElementById('chat-area');
    chatArea.innerHTML = `
        <div class="chat-header">
            <div class="chat-header-avatar">
                <img src="${conversation.user.photo}" alt="${conversation.user.name}">
            </div>
            <div class="chat-header-name">${conversation.user.name}</div>
        </div>
        <div class="chat-messages" id="chat-messages-container">
            ${conversation.messages.map(msg => `
                <div class="message ${msg.sent ? 'sent' : 'received'}">
                    <div class="message-bubble">
                        ${msg.text}
                        <div class="message-time">${msg.time}</div>
                    </div>
                </div>
            `).join('')}
        </div>
        <div class="chat-input-area">
            <input type="text" class="chat-input" id="chat-input" placeholder="输入消息...">
            <button class="send-btn" id="send-message-btn">发送</button>
        </div>
    `;
    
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
}

// 发送消息
function sendMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    
    const conversation = conversations.find(c => c.userId === currentChatUserId);
    if (!conversation) return;
    
    const time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    const message = {
        text: text,
        sent: true,
        time: time
    };
    
    conversation.messages.push(message);
    conversation.lastMessage = text;
    conversation.time = time;
    
    saveToStorage(); // 保存消息
    
    input.value = '';
    loadChat(currentChatUserId);
    
    // 模拟对方回复
    setTimeout(() => {
        const replies = [
            '哈哈，有意思！',
            '是的，我也这么想',
            '听起来不错',
            '那我们约个时间见面吧',
            '你的兴趣爱好是什么？',
            '很高兴认识你！'
        ];
        const reply = replies[Math.floor(Math.random() * replies.length)];
        const replyMessage = {
            text: reply,
            sent: false,
            time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
        };
        conversation.messages.push(replyMessage);
        conversation.lastMessage = reply;
        saveToStorage(); // 保存回复消息
        loadChat(currentChatUserId);
    }, 1000 + Math.random() * 2000);
}

// 滚动到底部
function scrollToBottom() {
    setTimeout(() => {
        const container = document.getElementById('chat-messages-container');
        if (container) {
            container.scrollTop = container.scrollHeight;
        }
    }, 100);
}

// 加载我的资料
function loadMyProfile() {
    document.getElementById('my-photo').src = currentUser.photo;
    document.getElementById('profile-name').value = currentUser.name;
    document.getElementById('profile-age').value = currentUser.age;
    document.getElementById('profile-gender').value = currentUser.gender;
    document.getElementById('profile-location').value = currentUser.location;
    document.getElementById('profile-bio').value = currentUser.bio;
    
    // 加载标签
    const tagsContainer = document.getElementById('tags-container');
    tagsContainer.innerHTML = '';
    currentUser.tags.forEach(tag => {
        addTagElement(tag);
    });
}

// 设置资料表单
function setupProfileForm() {
    const form = document.getElementById('profile-form');
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        saveProfile();
    });
    
    // 标签输入
    const tagInput = document.getElementById('tag-input');
    tagInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const tag = this.value.trim();
            if (tag && currentUser.tags.length < 8) {
                currentUser.tags.push(tag);
                saveToStorage(); // 保存新标签
                addTagElement(tag);
                this.value = '';
            }
        }
    });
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
    currentUser.tags = currentUser.tags.filter(t => t !== tag);
    saveToStorage(); // 保存标签变更
    loadMyProfile();
}

// 保存资料
function saveProfile() {
    currentUser.name = document.getElementById('profile-name').value;
    currentUser.age = parseInt(document.getElementById('profile-age').value);
    currentUser.gender = document.getElementById('profile-gender').value;
    currentUser.location = document.getElementById('profile-location').value;
    currentUser.bio = document.getElementById('profile-bio').value;
    
    saveToStorage(); // 保存用户资料
    alert('资料已保存！');
}

// 初始化一些匹配和对话（用于演示）
function initializeMatches() {
    // 添加2个初始匹配
    if (users.length >= 2) {
        addMatch(users[0]);
        addMatch(users[1]);
        
        // 添加一些示例消息
        conversations[0].messages = [
            { text: '你好！很高兴认识你', sent: false, time: '10:30' },
            { text: '你好！我也很高兴', sent: true, time: '10:32' }
        ];
        conversations[0].lastMessage = '你好！我也很高兴';
    }
}

// 全局函数供HTML调用
window.closeMatchModal = closeMatchModal;
window.openChat = openChat;
window.removeTag = removeTag;
window.clearStorage = clearStorage; // 暴露清除存储功能
window.exportData = exportData; // 暴露导出功能
window.importData = importData; // 暴露导入功能