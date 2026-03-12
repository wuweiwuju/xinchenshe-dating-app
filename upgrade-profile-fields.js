require('dotenv').config();
const mysql = require('mysql2/promise');

async function upgradeProfileFields() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        console.log('🔧 开始升级用户资料字段...');

        // 添加新的个人资料字段
        const alterQueries = [
            { sql: `ALTER TABLE users ADD COLUMN height INT DEFAULT NULL COMMENT '身高(cm)'`, name: '身高' },
            { sql: `ALTER TABLE users ADD COLUMN occupation VARCHAR(50) DEFAULT NULL COMMENT '职业'`, name: '职业' },
            { sql: `ALTER TABLE users ADD COLUMN education VARCHAR(20) DEFAULT NULL COMMENT '学历'`, name: '学历' },
            { sql: `ALTER TABLE users ADD COLUMN income_range VARCHAR(20) DEFAULT NULL COMMENT '收入范围'`, name: '收入范围' },
            { sql: `ALTER TABLE users ADD COLUMN zodiac VARCHAR(20) DEFAULT NULL COMMENT '星座'`, name: '星座' },
            { sql: `ALTER TABLE users ADD COLUMN relationship_status VARCHAR(20) DEFAULT '单身' COMMENT '感情状态'`, name: '感情状态' },
            { sql: `ALTER TABLE users ADD COLUMN birthday DATE DEFAULT NULL COMMENT '生日'`, name: '生日' },
            { sql: `ALTER TABLE users ADD COLUMN hometown VARCHAR(100) DEFAULT NULL COMMENT '家乡'`, name: '家乡' },
            { sql: `ALTER TABLE users ADD COLUMN personality VARCHAR(20) DEFAULT NULL COMMENT '性格'`, name: '性格' },
            { sql: `ALTER TABLE users ADD COLUMN drinking VARCHAR(20) DEFAULT NULL COMMENT '是否喝酒'`, name: '是否喝酒' },
            { sql: `ALTER TABLE users ADD COLUMN smoking VARCHAR(20) DEFAULT NULL COMMENT '是否抽烟'`, name: '是否抽烟' },
            { sql: `ALTER TABLE users ADD COLUMN matching_preference JSON DEFAULT NULL COMMENT '择偶要求'`, name: '择偶要求' }
        ];

        for (const item of alterQueries) {
            try {
                await connection.query(item.sql);
                console.log(`✅ 添加字段: ${item.name}`);
            } catch (error) {
                if (error.code === 'ER_DUP_FIELDNAME') {
                    console.log(`⏭️  字段已存在，跳过: ${item.name}`);
                } else {
                    throw error;
                }
            }
        }

        console.log('✅ 用户资料字段升级完成！');
        
    } catch (error) {
        console.error('❌ 升级失败:', error.message);
        throw error;
    } finally {
        await connection.end();
    }
}

// 运行升级
upgradeProfileFields()
    .then(() => {
        console.log('\n🎉 数据库升级成功！');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 数据库升级失败:', error);
        process.exit(1);
    });