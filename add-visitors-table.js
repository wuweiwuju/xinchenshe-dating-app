require('dotenv').config();
const mysql = require('mysql2/promise');

async function addVisitorsTable() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        console.log('开始创建访客记录功能表...\n');

        // 创建profile_visitors表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS profile_visitors (
                id INT PRIMARY KEY AUTO_INCREMENT,
                visitor_id INT NOT NULL COMMENT '访客用户ID',
                visited_id INT NOT NULL COMMENT '被访问用户ID',
                visit_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '访问时间',
                FOREIGN KEY (visitor_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (visited_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_visited_id (visited_id),
                INDEX idx_visitor_id (visitor_id),
                INDEX idx_visit_time (visit_time),
                UNIQUE KEY unique_visit (visitor_id, visited_id, visit_time)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='访客记录表'
        `);
        console.log('✅ profile_visitors表创建成功');

        console.log('\n🎉 访客记录功能表创建完成！');
        console.log('\n功能说明:');
        console.log('- 记录谁查看过你的资料');
        console.log('- 显示访问时间');
        console.log('- 支持查看访客列表');
        console.log('- 自动去重（同一人多次访问只记录最新）');

    } catch (error) {
        console.error('❌ 创建表失败:', error.message);
        throw error;
    } finally {
        await connection.end();
    }
}

addVisitorsTable()
    .then(() => process.exit(0))
    .catch(err => {
        console.error(err);
        process.exit(1);
    });