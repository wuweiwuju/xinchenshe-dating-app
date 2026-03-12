require('dotenv').config();
const mysql = require('mysql2/promise');

async function addPokesTable() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        console.log('开始创建戳一戳功能表...\n');

        // 创建pokes表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS pokes (
                id INT PRIMARY KEY AUTO_INCREMENT,
                poker_id INT NOT NULL COMMENT '戳的人',
                poked_id INT NOT NULL COMMENT '被戳的人',
                message VARCHAR(200) DEFAULT NULL COMMENT '附带消息',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                is_read BOOLEAN DEFAULT FALSE COMMENT '是否已读',
                FOREIGN KEY (poker_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (poked_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_poked_id (poked_id),
                INDEX idx_poker_id (poker_id),
                INDEX idx_created_at (created_at),
                UNIQUE KEY unique_poke (poker_id, poked_id, created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='戳一戳记录表'
        `);
        console.log('✅ pokes表创建成功');

        // 创建每日戳一戳次数限制表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS daily_poke_limits (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                poke_date DATE NOT NULL COMMENT '日期',
                poke_count INT DEFAULT 0 COMMENT '当天戳一戳次数',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE KEY unique_user_date (user_id, poke_date),
                INDEX idx_user_date (user_id, poke_date)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='每日戳一戳次数限制表'
        `);
        console.log('✅ daily_poke_limits表创建成功');

        console.log('\n🎉 戳一戳功能表创建完成！');
        console.log('\n功能说明:');
        console.log('- 每天3次免费戳一戳');
        console.log('- 可以附带预设问候语');
        console.log('- 接收者收到"有人对你感兴趣"通知');
        console.log('- 记录已读/未读状态');

    } catch (error) {
        console.error('❌ 创建表失败:', error.message);
        throw error;
    } finally {
        await connection.end();
    }
}

addPokesTable()
    .then(() => process.exit(0))
    .catch(err => {
        console.error(err);
        process.exit(1);
    });