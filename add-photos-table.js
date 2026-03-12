require('dotenv').config();
const mysql = require('mysql2/promise');

async function addPhotosTable() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        console.log('🔧 开始创建照片表...');

        // 创建user_photos表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS user_photos (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                photo_url VARCHAR(500) NOT NULL,
                photo_order INT DEFAULT 0 COMMENT '照片顺序，0为主图',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_user_id (user_id),
                INDEX idx_photo_order (photo_order)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户照片表';
        `);
        console.log('✅ 照片表创建成功');

        // 迁移现有用户的主图到photos表
        console.log('🔄 迁移现有用户照片...');
        await connection.query(`
            INSERT INTO user_photos (user_id, photo_url, photo_order)
            SELECT id, photo, 0
            FROM users
            WHERE photo IS NOT NULL
            AND photo != ''
            AND NOT EXISTS (
                SELECT 1 FROM user_photos 
                WHERE user_photos.user_id = users.id 
                AND user_photos.photo_order = 0
            )
        `);
        console.log('✅ 照片迁移完成');

        console.log('✅ 相册功能数据库准备完成！');
        
    } catch (error) {
        console.error('❌ 创建表失败:', error.message);
        throw error;
    } finally {
        await connection.end();
    }
}

// 运行
addPhotosTable()
    .then(() => {
        console.log('\n🎉 相册功能数据库配置成功！');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 失败:', error);
        process.exit(1);
    });