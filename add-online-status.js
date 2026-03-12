// 添加在线状态相关字段
const mysql = require('mysql2/promise');
require('dotenv').config();

async function addOnlineStatus() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        console.log('Adding online status fields...');
        
        // 检查列是否存在，不存在则添加
        const [columns] = await connection.execute(`
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'last_active'
        `, [process.env.DB_NAME]);
        
        if (columns.length === 0) {
            await connection.execute(`
                ALTER TABLE users
                ADD COLUMN last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            `);
            console.log('last_active field added successfully');
        } else {
            console.log('last_active field already exists');
        }
        
        // 初始化所有现有用户的last_active为当前时间
        await connection.execute(`
            UPDATE users 
            SET last_active = CURRENT_TIMESTAMP 
            WHERE last_active IS NULL
        `);
        
        console.log('Initialized last_active for existing users');
        
        console.log('Online status setup completed!');
    } catch (error) {
        console.error('Error adding online status:', error);
    } finally {
        await connection.end();
    }
}

addOnlineStatus();