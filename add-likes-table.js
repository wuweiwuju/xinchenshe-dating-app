require('dotenv').config();
const mysql = require('mysql2/promise');

async function addLikesTable() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('✅ 已连接到数据库');

        // 创建likes表（记录用户的喜欢操作）
        await connection.query(`
            CREATE TABLE IF NOT EXISTS likes (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                liked_user_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (liked_user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE KEY unique_like (user_id, liked_user_id),
                INDEX idx_user_id (user_id),
                INDEX idx_liked_user_id (liked_user_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        console.log('✅ likes表已创建');

        await connection.end();
        console.log('\n🎉 数据库更新完成！');

    } catch (error) {
        console.error('❌ 更新失败:', error.message);
        process.exit(1);
    }
}

addLikesTable();