require('dotenv').config();
const mysql = require('mysql2/promise');

async function addFavoritesTable() {
    try {
        // 连接到数据库
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('✅ 已连接到MySQL服务器');

        // 创建收藏表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS favorites (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                favorite_user_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (favorite_user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE KEY unique_favorite (user_id, favorite_user_id),
                INDEX idx_user_id (user_id),
                INDEX idx_favorite_user_id (favorite_user_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('✅ favorites表已创建');

        await connection.end();
        console.log('\n🎉 收藏功能数据表添加完成！');

    } catch (error) {
        console.error('❌ 添加收藏表失败:', error.message);
        process.exit(1);
    }
}

// 运行脚本
addFavoritesTable();