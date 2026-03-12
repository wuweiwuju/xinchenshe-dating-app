require('dotenv').config();
const mysql = require('mysql2/promise');

async function addIsReadField() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('✅ 已连接到数据库');

        // 添加is_read字段
        try {
            await connection.query(`
                ALTER TABLE messages 
                ADD COLUMN is_read BOOLEAN DEFAULT FALSE
            `);
            console.log('✅ 成功添加is_read字段');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('ℹ️  is_read字段已存在');
            } else {
                throw err;
            }
        }

        // 添加索引
        try {
            await connection.query(`
                ALTER TABLE messages 
                ADD INDEX idx_read (receiver_id, is_read)
            `);
            console.log('✅ 成功添加索引');
        } catch (err) {
            if (err.code === 'ER_DUP_KEYNAME') {
                console.log('ℹ️  索引已存在');
            } else {
                throw err;
            }
        }

        await connection.end();
        console.log('\n🎉 数据库更新完成！');

    } catch (error) {
        console.error('❌ 更新失败:', error.message);
        process.exit(1);
    }
}

addIsReadField();