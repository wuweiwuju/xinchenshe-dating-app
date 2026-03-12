require('dotenv').config();
const mysql = require('mysql2/promise');

async function addMessageRecall() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        console.log('开始添加消息撤回功能...\n');

        // 添加is_recalled字段
        try {
            await connection.query(`
                ALTER TABLE messages 
                ADD COLUMN is_recalled BOOLEAN DEFAULT FALSE COMMENT '是否已撤回'
            `);
            console.log('✅ 添加is_recalled字段成功');
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('⏭️  is_recalled字段已存在，跳过');
            } else {
                throw error;
            }
        }

        // 添加recalled_at字段
        try {
            await connection.query(`
                ALTER TABLE messages 
                ADD COLUMN recalled_at TIMESTAMP NULL COMMENT '撤回时间'
            `);
            console.log('✅ 添加recalled_at字段成功');
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('⏭️  recalled_at字段已存在，跳过');
            } else {
                throw error;
            }
        }

        console.log('\n🎉 消息撤回功能添加完成！');
        console.log('\n功能说明:');
        console.log('- 发送后2分钟内可撤回');
        console.log('- 已读消息无法撤回');
        console.log('- 撤回后显示"你撤回了一条消息"');
        console.log('- 记录撤回时间');

    } catch (error) {
        console.error('❌ 添加功能失败:', error.message);
        throw error;
    } finally {
        await connection.end();
    }
}

addMessageRecall()
    .then(() => process.exit(0))
    .catch(err => {
        console.error(err);
        process.exit(1);
    });