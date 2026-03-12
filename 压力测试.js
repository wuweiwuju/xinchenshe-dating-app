// 压力测试工具 - 模拟多用户并发
const io = require('socket.io-client');
const axios = require('axios');

const SERVER_URL = 'http://localhost:3000';
const TEST_USERS = 50; // 模拟用户数量（先用50测试）
const TEST_DURATION = 30000; // 测试时长（30秒）

console.log(`🧪 压力测试开始`);
console.log(`📊 测试参数：`);
console.log(`   - 服务器地址: ${SERVER_URL}`);
console.log(`   - 模拟用户数: ${TEST_USERS}`);
console.log(`   - 测试时长: ${TEST_DURATION/1000}秒\n`);

// 统计数据
const stats = {
    totalRequests: 0,
    successRequests: 0,
    failedRequests: 0,
    totalResponseTime: 0,
    socketConnections: 0,
    socketDisconnections: 0,
    messagesSent: 0,
    errors: []
};

// 模拟单个用户
async function simulateUser(userId) {
    const username = `testuser${userId}`;
    const password = 'test123';
    
    try {
        // 1. 注册/登录
        stats.totalRequests++;
        const startTime = Date.now();
        
        let token;
        try {
            // 尝试登录
            const loginRes = await axios.post(`${SERVER_URL}/api/login`, {
                username,
                password
            });
            token = loginRes.data.token;
            stats.successRequests++;
        } catch {
            // 登录失败则注册
            const registerRes = await axios.post(`${SERVER_URL}/api/register`, {
                username,
                password,
                name: `测试用户${userId}`,
                age: 20 + (userId % 20),
                gender: userId % 2 === 0 ? '男' : '女',
                location: '测试城市',
                bio: '这是一个测试账号'
            });
            token = registerRes.data.token;
            stats.successRequests++;
        }
        
        stats.totalResponseTime += Date.now() - startTime;
        
        // 2. 建立WebSocket连接
        const socket = io(SERVER_URL, {
            reconnection: false
        });
        
        socket.on('connect', () => {
            stats.socketConnections++;
            socket.emit('register', userId);
            
            // 发送心跳
            const heartbeat = setInterval(() => {
                socket.emit('heartbeat', userId);
            }, 30000);
            
            // 测试时长后断开
            setTimeout(() => {
                clearInterval(heartbeat);
                socket.disconnect();
            }, TEST_DURATION);
        });
        
        socket.on('disconnect', () => {
            stats.socketDisconnections++;
        });
        
        // 3. 随机执行操作
        const operations = setInterval(async () => {
            const action = Math.floor(Math.random() * 4);
            
            try {
                stats.totalRequests++;
                const opStart = Date.now();
                
                switch(action) {
                    case 0:
                        // 获取推荐用户
                        await axios.get(`${SERVER_URL}/api/discover`, {
                            headers: { Authorization: `Bearer ${token}` }
                        });
                        break;
                    case 1:
                        // 获取匹配列表
                        await axios.get(`${SERVER_URL}/api/matches`, {
                            headers: { Authorization: `Bearer ${token}` }
                        });
                        break;
                    case 2:
                        // 获取对话列表
                        await axios.get(`${SERVER_URL}/api/conversations`, {
                            headers: { Authorization: `Bearer ${token}` }
                        });
                        break;
                    case 3:
                        // 获取未读数
                        await axios.get(`${SERVER_URL}/api/unread-count`, {
                            headers: { Authorization: `Bearer ${token}` }
                        });
                        break;
                }
                
                stats.successRequests++;
                stats.totalResponseTime += Date.now() - opStart;
            } catch (error) {
                stats.failedRequests++;
                if (stats.errors.length < 10) {
                    stats.errors.push(error.message);
                }
            }
        }, 5000 + Math.random() * 5000); // 5-10秒随机间隔
        
        // 测试时长后停止操作
        setTimeout(() => {
            clearInterval(operations);
        }, TEST_DURATION);
        
    } catch (error) {
        stats.failedRequests++;
        console.error(`❌ 用户${userId}初始化失败:`, error.message);
    }
}

// 启动测试
async function runTest() {
    console.log('🚀 正在启动模拟用户...\n');
    
    // 分批启动用户（避免瞬间过载）
    const batchSize = 10;
    for (let i = 0; i < TEST_USERS; i += batchSize) {
        const batch = [];
        for (let j = 0; j < batchSize && (i + j) < TEST_USERS; j++) {
            batch.push(simulateUser(i + j + 1));
        }
        await Promise.all(batch);
        await new Promise(resolve => setTimeout(resolve, 1000)); // 每批间隔1秒
        console.log(`✅ 已启动 ${Math.min(i + batchSize, TEST_USERS)}/${TEST_USERS} 个用户`);
    }
    
    console.log('\n⏱️  测试进行中...\n');
    
    // 定期报告
    const reportInterval = setInterval(() => {
        const avgResponseTime = stats.totalRequests > 0 
            ? (stats.totalResponseTime / stats.totalRequests).toFixed(2) 
            : 0;
        
        console.log(`\n📊 当前状态：`);
        console.log(`   - 总请求数: ${stats.totalRequests}`);
        console.log(`   - 成功: ${stats.successRequests}`);
        console.log(`   - 失败: ${stats.failedRequests}`);
        console.log(`   - 成功率: ${stats.totalRequests > 0 ? ((stats.successRequests / stats.totalRequests) * 100).toFixed(2) : 0}%`);
        console.log(`   - 平均响应时间: ${avgResponseTime}ms`);
        console.log(`   - Socket连接数: ${stats.socketConnections}`);
        console.log(`   - Socket断开数: ${stats.socketDisconnections}`);
    }, 10000);
    
    // 测试结束
    setTimeout(() => {
        clearInterval(reportInterval);
        
        const avgResponseTime = stats.totalRequests > 0 
            ? (stats.totalResponseTime / stats.totalRequests).toFixed(2) 
            : 0;
        
        console.log('\n\n' + '='.repeat(60));
        console.log('🎉 测试完成！');
        console.log('='.repeat(60));
        console.log('\n📊 最终统计：');
        console.log(`   总请求数: ${stats.totalRequests}`);
        console.log(`   成功请求: ${stats.successRequests}`);
        console.log(`   失败请求: ${stats.failedRequests}`);
        console.log(`   成功率: ${stats.totalRequests > 0 ? ((stats.successRequests / stats.totalRequests) * 100).toFixed(2) : 0}%`);
        console.log(`   平均响应时间: ${avgResponseTime}ms`);
        console.log(`   Socket连接数: ${stats.socketConnections}`);
        console.log(`   Socket断开数: ${stats.socketDisconnections}`);
        
        if (stats.errors.length > 0) {
            console.log('\n❌ 错误样本:');
            stats.errors.slice(0, 5).forEach((err, i) => {
                console.log(`   ${i + 1}. ${err}`);
            });
        }
        
        console.log('\n' + '='.repeat(60));
        
        // 性能评估
        console.log('\n💡 性能评估:');
        if (avgResponseTime < 200) {
            console.log('   ✅ 优秀 - 响应时间 < 200ms');
        } else if (avgResponseTime < 500) {
            console.log('   ⚠️  良好 - 响应时间 200-500ms');
        } else {
            console.log('   ❌ 需要优化 - 响应时间 > 500ms');
        }
        
        const successRate = stats.totalRequests > 0 ? (stats.successRequests / stats.totalRequests) * 100 : 0;
        if (successRate > 95) {
            console.log('   ✅ 稳定性优秀 - 成功率 > 95%');
        } else if (successRate > 90) {
            console.log('   ⚠️  稳定性良好 - 成功率 90-95%');
        } else {
            console.log('   ❌ 稳定性需要改进 - 成功率 < 90%');
        }
        
        process.exit(0);
    }, TEST_DURATION + 5000);
}

runTest().catch(error => {
    console.error('测试失败:', error);
    process.exit(1);
});