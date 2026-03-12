require('dotenv').config();
const mysql = require('mysql2/promise');

async function addBlacklistTable() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        console.log('开始创建黑名单功能表...\n');

        await connection.query(`
            CREATE TABLE IF NOT EXISTS blacklist (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL COMMENT '拉黑用户ID',
                blocked_user_id INT NOT NULL COMMENT '被拉黑用户ID',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (blocked_user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE KEY unique_block (user_id, blocked_user_id),
                INDEX idx_user_id (user_id),
                INDEX idx_blocked_user_id (blocked_user_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='黑名单表'
        `);
        console.log('✅ blacklist表创建成功');

        console.log('\n🎉 黑名单功能创建完成！');
        console.log('功能说明: 拉黑后不再推荐、无法查看彼此资料、自动解除匹配');

    } catch (error) {
        console.error('❌ 创建表失败:', error.message);
        throw error;
    } finally {
        await connection.end();
    }
}

addBlacklistTable()
    .then(() => process.exit(0))
    .catch(err => {
        console.error(err);
        process.exit(1);
    });