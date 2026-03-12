-- ==========================================
-- 星辰社 - 数据库迁移脚本
-- 功能：添加单点登录支持
-- 日期：2026-03-12
-- ==========================================

-- 添加会话令牌字段（用于单点登录）
-- 注意：如果字段已存在会报错，可忽略
ALTER TABLE users ADD COLUMN session_token VARCHAR(64) DEFAULT NULL;

-- 添加最后登录时间字段
ALTER TABLE users ADD COLUMN last_login TIMESTAMP NULL DEFAULT NULL;

-- 创建索引以提高查询性能
CREATE INDEX idx_session_token ON users(session_token);
CREATE INDEX idx_last_login ON users(last_login);

-- 显示修改结果
SELECT
    'users' as table_name,
    COUNT(*) as total_users,
    COUNT(session_token) as users_with_session
FROM users;

-- 完成提示
SELECT '✅ 数据库迁移完成！单点登录功能已启用。' as status;