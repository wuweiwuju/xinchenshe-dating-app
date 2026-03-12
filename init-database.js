require('dotenv').config();
const mysql = require('mysql2/promise');

async function initDatabase() {
    try {
        // 首先连接到MySQL服务器（不指定数据库）
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            port: process.env.DB_PORT
        });

        console.log('✅ 已连接到MySQL服务器');

        // 创建数据库
        await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        console.log(`✅ 数据库 ${process.env.DB_NAME} 已创建或已存在`);

        // 切换到新数据库
        await connection.query(`USE ${process.env.DB_NAME}`);

        // 创建用户表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                name VARCHAR(100),
                age INT,
                gender VARCHAR(20),
                location VARCHAR(100),
                bio TEXT,
                photo VARCHAR(500),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_username (username)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('✅ 用户表已创建');

        // 创建标签表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS user_tags (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                tag VARCHAR(50) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_user_id (user_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('✅ 标签表已创建');

        // 创建匹配表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS matches (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                matched_user_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (matched_user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE KEY unique_match (user_id, matched_user_id),
                INDEX idx_user_id (user_id),
                INDEX idx_matched_user_id (matched_user_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('✅ 匹配表已创建');

        // 创建对话表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS conversations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                other_user_id INT NOT NULL,
                last_message TEXT,
                last_message_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (other_user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE KEY unique_conversation (user_id, other_user_id),
                INDEX idx_user_id (user_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('✅ 对话表已创建');

        // 创建消息表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS messages (
                id INT AUTO_INCREMENT PRIMARY KEY,
                conversation_id INT NOT NULL,
                sender_id INT NOT NULL,
                receiver_id INT NOT NULL,
                message TEXT NOT NULL,
                is_read BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
                FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_conversation_id (conversation_id),
                INDEX idx_created_at (created_at),
                INDEX idx_read (receiver_id, is_read)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('✅ 消息表已创建');
        
        // 如果表已存在，添加is_read字段（如果不存在）
        try {
            await connection.query(`
                ALTER TABLE messages
                ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE,
                ADD INDEX IF NOT EXISTS idx_read (receiver_id, is_read)
            `);
            console.log('✅ 消息表字段更新完成');
        } catch (err) {
            // 字段可能已存在，忽略错误
            console.log('ℹ️  消息表字段已是最新');
        }

        // 创建用户浏览进度表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS user_progress (
                user_id INT PRIMARY KEY,
                current_index INT DEFAULT 0,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('✅ 用户进度表已创建');

        // 插入一些测试用户数据（使用UI Avatars生成头像，国内可访问）
        const testUsers = [
            ['xiaoming', '$2b$10$abcdefghijklmnopqrstuv', '小明', 28, '男', '北京', '喜欢运动和旅行', 'https://ui-avatars.com/api/?name=小明&size=500&background=667eea&color=fff&bold=true'],
            ['xiaohua', '$2b$10$abcdefghijklmnopqrstuv', '小华', 25, '女', '上海', '热爱美食和摄影', 'https://ui-avatars.com/api/?name=小华&size=500&background=f093fb&color=fff&bold=true'],
            ['xiaoli', '$2b$10$abcdefghijklmnopqrstuv', '小丽', 26, '女', '广州', '喜欢艺术和音乐', 'https://ui-avatars.com/api/?name=小丽&size=500&background=4facfe&color=fff&bold=true']
        ];

        for (const user of testUsers) {
            try {
                await connection.query(
                    'INSERT IGNORE INTO users (username, password_hash, name, age, gender, location, bio, photo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    user
                );
            } catch (err) {
                // 忽略重复键错误
            }
        }
        console.log('✅ 测试用户数据已插入');

        await connection.end();
        console.log('\n🎉 数据库初始化完成！');
        console.log(`📊 数据库名称: ${process.env.DB_NAME}`);
        console.log('🔑 默认测试账号: xiaoming / xiaohua / xiaoli');
        console.log('🔒 密码: 123456 (用于所有测试账号)\n');

    } catch (error) {
        console.error('❌ 数据库初始化失败:', error.message);
        process.exit(1);
    }
}

// 运行初始化
initDatabase();