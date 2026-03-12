require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function addAIBots() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('✅ 已连接到数据库');

        // 添加is_bot字段到users表
        try {
            await connection.query(`
                ALTER TABLE users 
                ADD COLUMN is_bot BOOLEAN DEFAULT FALSE
            `);
            console.log('✅ 已添加is_bot字段');
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('⚠️  is_bot字段已存在，跳过添加');
            } else {
                throw error;
            }
        }

        // 女性AI机器人数据
        const femaleBots = [
            {
                username: 'ai_girl_1',
                name: '小雨',
                age: 24,
                gender: '女',
                location: '上海',
                bio: '喜欢旅行和美食，热爱生活🌸',
                photo: 'https://ui-avatars.com/api/?name=XiaoYu&size=500&background=ff69b4&color=fff&bold=true',
                tags: ['旅行', '美食', '摄影', '音乐']
            },
            {
                username: 'ai_girl_2',
                name: '晓雪',
                age: 26,
                gender: '女',
                location: '北京',
                bio: '热爱阅读和咖啡，寻找有趣的灵魂☕',
                photo: 'https://ui-avatars.com/api/?name=XiaoXue&size=500&background=9370db&color=fff&bold=true',
                tags: ['阅读', '咖啡', '电影', '艺术']
            },
            {
                username: 'ai_girl_3',
                name: '诗琪',
                age: 25,
                gender: '女',
                location: '深圳',
                bio: '运动达人，喜欢瑜伽和健身💪',
                photo: 'https://ui-avatars.com/api/?name=ShiQi&size=500&background=20b2aa&color=fff&bold=true',
                tags: ['运动', '瑜伽', '健身', '旅行']
            }
        ];

        // 男性AI机器人数据
        const maleBots = [
            {
                username: 'ai_boy_1',
                name: '阿杰',
                age: 27,
                gender: '男',
                location: '上海',
                bio: '程序员一枚，喜欢科技和电影🎬',
                photo: 'https://ui-avatars.com/api/?name=AJie&size=500&background=4169e1&color=fff&bold=true',
                tags: ['科技', '电影', '游戏', '音乐']
            },
            {
                username: 'ai_boy_2',
                name: '子豪',
                age: 28,
                gender: '男',
                location: '北京',
                bio: '热爱运动和摄影，寻找志同道合的你📷',
                photo: 'https://ui-avatars.com/api/?name=ZiHao&size=500&background=32cd32&color=fff&bold=true',
                tags: ['运动', '摄影', '旅行', '美食']
            },
            {
                username: 'ai_boy_3',
                name: '晨曦',
                age: 29,
                gender: '男',
                location: '杭州',
                bio: '设计师，喜欢艺术和音乐🎨',
                photo: 'https://ui-avatars.com/api/?name=ChenXi&size=500&background=ff8c00&color=fff&bold=true',
                tags: ['设计', '艺术', '音乐', '咖啡']
            }
        ];

        const allBots = [...femaleBots, ...maleBots];
        const password = await bcrypt.hash('bot123456', 10);

        for (const bot of allBots) {
            // 检查是否已存在
            const [existing] = await connection.query(
                'SELECT id FROM users WHERE username = ?',
                [bot.username]
            );

            if (existing.length > 0) {
                console.log(`⚠️  机器人 ${bot.name} 已存在，跳过`);
                continue;
            }

            // 插入机器人用户
            const [result] = await connection.query(
                `INSERT INTO users (username, password_hash, name, age, gender, location, bio, photo, is_bot)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
                [bot.username, password, bot.name, bot.age, bot.gender, bot.location, bot.bio, bot.photo]
            );

            const botId = result.insertId;

            // 添加标签
            if (bot.tags && bot.tags.length > 0) {
                const tagValues = bot.tags.map(tag => [botId, tag]);
                await connection.query(
                    'INSERT INTO user_tags (user_id, tag) VALUES ?',
                    [tagValues]
                );
            }

            console.log(`✅ 已创建机器人: ${bot.name} (${bot.gender})`);
        }

        await connection.end();
        console.log('\n🎉 AI机器人创建完成！');
        console.log('💡 提示：机器人会自动出现在用户的发现列表中');
        console.log('💡 点击喜欢机器人会立即匹配成功');
        console.log('💡 给机器人发消息会收到自动回复');

    } catch (error) {
        console.error('❌ 创建失败:', error.message);
        process.exit(1);
    }
}

addAIBots();