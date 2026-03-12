require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});
const PORT = process.env.PORT || 3000;

// 创建uploads目录（如果不存在）
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

// 配置multer用于文件上传
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        // 生成唯一文件名：时间戳-随机数-原始文件名
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'avatar-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 限制5MB
    },
    fileFilter: function (req, file, cb) {
        // 只允许图片文件
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const ext = path.extname(file.originalname).toLowerCase();
        const mimetype = allowedTypes.test(file.mimetype);
        const extname = allowedTypes.test(ext);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('只支持图片文件（jpeg、jpg、png、gif、webp）'));
        }
    }
});

// 中间件
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname)));
// 静态文件服务 - 提供上传的头像访问
app.use('/uploads', express.static(uploadsDir));

// 错误处理中间件
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: '文件大小不能超过5MB' });
        }
        return res.status(400).json({ error: '文件上传错误：' + err.message });
    }
    next(err);
});

// 数据库连接池（优化：支持500-1000人并发）
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    waitForConnections: true,
    connectionLimit: 50,  // 从10增加到50
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    connectTimeout: 10000,  // 连接超时10秒
    charset: 'utf8mb4'
});

// 验证JWT令牌的中间件
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: '未提供认证令牌' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: '令牌无效' });
        }
        req.user = user;
        next();
    });
}

// ==================== 用户认证API ====================

// 注册
app.post('/api/register', async (req, res) => {
    try {
        const { username, password, name, age, gender, location, bio } = req.body;

        // 验证必填字段
        if (!username || !password) {
            return res.status(400).json({ error: '用户名和密码不能为空' });
        }

        // 检查用户名是否已存在
        const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
        if (existing.length > 0) {
            return res.status(400).json({ error: '用户名已存在' });
        }

        // 加密密码
        const passwordHash = await bcrypt.hash(password, 10);

        // 生成默认头像URL（使用UI Avatars）
        const defaultPhoto = `https://ui-avatars.com/api/?name=${encodeURIComponent(name || username)}&size=500&background=random&color=fff&bold=true`;
        
        // 插入新用户
        const [result] = await pool.query(
            'INSERT INTO users (username, password_hash, name, age, gender, location, bio, photo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [username, passwordHash, name || username, age || 25, gender || '未知', location || '未设置', bio || '', defaultPhoto]
        );

        // 生成JWT令牌
        const token = jwt.sign(
            { id: result.insertId, username },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            message: '注册成功',
            token,
            user: {
                id: result.insertId,
                username,
                name: name || username
            }
        });
    } catch (error) {
        console.error('注册错误:', error);
        res.status(500).json({ error: '注册失败' });
    }
});

// 登录（支持单点登录 - 新登录挤掉旧登录）
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // 查找用户
        const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
        if (users.length === 0) {
            return res.status(401).json({ error: '用户名或密码错误' });
        }

        const user = users[0];

        // 验证密码
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: '用户名或密码错误' });
        }

        // 生成唯一的会话令牌（用于单点登录）
        const sessionToken = require('crypto').randomBytes(32).toString('hex');
        
        // 如果该用户已有旧的会话，发送强制下线通知
        const oldSocketId = userSockets.get(user.id);
        if (oldSocketId) {
            io.to(oldSocketId).emit('force_logout', {
                reason: '您的账号在其他设备登录'
            });
            console.log(`🔄 用户 ${user.id} 在新设备登录，强制下线旧设备`);
        }
        
        // 更新数据库中的会话令牌和登录时间
        await pool.query(
            'UPDATE users SET session_token = ?, last_login = CURRENT_TIMESTAMP WHERE id = ?',
            [sessionToken, user.id]
        );

        // 生成JWT令牌
        const token = jwt.sign(
            { id: user.id, username: user.username, sessionToken },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        // 获取用户标签
        const [tags] = await pool.query('SELECT tag FROM user_tags WHERE user_id = ?', [user.id]);

        console.log(`✅ 用户 ${user.id} (${username}) 登录成功，会话令牌: ${sessionToken.substring(0, 8)}...`);

        res.json({
            message: '登录成功',
            token,
            sessionToken,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                age: user.age,
                gender: user.gender,
                location: user.location,
                bio: user.bio,
                photo: user.photo,
                tags: tags.map(t => t.tag)
            }
        });
    } catch (error) {
        console.error('登录错误:', error);
        res.status(500).json({ error: '登录失败' });
    }
});

// ==================== 用户资料API ====================

// 获取当前用户资料
app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
        const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0) {
            return res.status(404).json({ error: '用户不存在' });
        }

        const user = users[0];
        const [tags] = await pool.query('SELECT tag FROM user_tags WHERE user_id = ?', [user.id]);

        res.json({
            id: user.id,
            username: user.username,
            name: user.name,
            age: user.age,
            gender: user.gender,
            birthday: user.birthday,
            zodiac: user.zodiac,
            height: user.height,
            relationship_status: user.relationship_status,
            location: user.location,
            hometown: user.hometown,
            occupation: user.occupation,
            education: user.education,
            income_range: user.income_range,
            personality: user.personality,
            drinking: user.drinking,
            smoking: user.smoking,
            bio: user.bio,
            photo: user.photo,
            tags: tags.map(t => t.tag)
        });
    } catch (error) {
        console.error('获取资料错误:', error);
        res.status(500).json({ error: '获取资料失败' });
    }
});

// 获取指定用户的资料（用于查看他人资料）- 包含相册
app.get('/api/users/:userId', authenticateToken, async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        
        const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({ error: '用户不存在' });
        }

        const user = users[0];
        const [tags] = await pool.query('SELECT tag FROM user_tags WHERE user_id = ?', [user.id]);
        
        // 获取用户的相册照片
        const [photos] = await pool.query(`
            SELECT id, photo_url, photo_order, created_at
            FROM user_photos
            WHERE user_id = ?
            ORDER BY photo_order ASC, created_at ASC
        `, [user.id]);
        
        // 计算是否在线（5分钟内活跃）
        const isOnline = user.last_active && (new Date() - new Date(user.last_active)) < 5 * 60 * 1000;

        res.json({
            id: user.id,
            name: user.name,
            age: user.age,
            gender: user.gender,
            birthday: user.birthday,
            zodiac: user.zodiac,
            height: user.height,
            relationship_status: user.relationship_status,
            location: user.location,
            hometown: user.hometown,
            occupation: user.occupation,
            education: user.education,
            income_range: user.income_range,
            personality: user.personality,
            drinking: user.drinking,
            smoking: user.smoking,
            bio: user.bio,
            photo: user.photo,
            photos: photos,  // 添加相册照片
            tags: tags.map(t => t.tag),
            isOnline: isOnline
        });
    } catch (error) {
        console.error('获取用户资料错误:', error);
        res.status(500).json({ error: '获取用户资料失败' });
    }
});

// 更新用户资料
app.put('/api/profile', authenticateToken, async (req, res) => {
    try {
        const {
            name, age, gender, birthday, zodiac, height, relationship_status,
            location, hometown, occupation, education, income_range,
            personality, drinking, smoking, bio, tags
        } = req.body;

        await pool.query(
            `UPDATE users SET
                name = ?, age = ?, gender = ?, birthday = ?, zodiac = ?,
                height = ?, relationship_status = ?, location = ?, hometown = ?,
                occupation = ?, education = ?, income_range = ?, personality = ?,
                drinking = ?, smoking = ?, bio = ?
            WHERE id = ?`,
            [
                name, age, gender, birthday, zodiac, height, relationship_status,
                location, hometown, occupation, education, income_range,
                personality, drinking, smoking, bio, req.user.id
            ]
        );

        // 更新标签
        if (tags !== undefined) {
            await pool.query('DELETE FROM user_tags WHERE user_id = ?', [req.user.id]);
            if (tags.length > 0) {
                const tagValues = tags.map(tag => [req.user.id, tag]);
                await pool.query('INSERT INTO user_tags (user_id, tag) VALUES ?', [tagValues]);
            }
        }

        res.json({ message: '资料更新成功' });
    } catch (error) {
        console.error('更新资料错误:', error);
        res.status(500).json({ error: '更新资料失败' });
    }
});

// 上传头像
app.post('/api/upload-avatar', authenticateToken, upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: '请选择要上传的图片' });
        }

        // 先获取旧头像URL（在更新数据库之前）
        const [users] = await pool.query('SELECT photo FROM users WHERE id = ?', [req.user.id]);
        const oldPhoto = users.length > 0 ? users[0].photo : null;

        // 构建头像URL（修复HTTPS混合内容问题）
        const protocol = req.get('x-forwarded-proto') || req.protocol;
        const host = req.get('host');
        const avatarUrl = `${protocol}://${host}/uploads/${req.file.filename}`;

        // 更新数据库中的头像URL
        await pool.query('UPDATE users SET photo = ? WHERE id = ?', [avatarUrl, req.user.id]);

        // 删除旧头像文件（如果是本地文件）
        if (oldPhoto && oldPhoto.includes('/uploads/')) {
            const oldFilename = path.basename(oldPhoto);
            const oldFilePath = path.join(uploadsDir, oldFilename);
            if (fs.existsSync(oldFilePath) && oldFilePath !== req.file.path) {
                try {
                    fs.unlinkSync(oldFilePath);
                } catch (err) {
                    console.log('删除旧头像失败:', err.message);
                }
            }
        }

        res.json({
            message: '头像上传成功',
            photo: avatarUrl
        });
    } catch (error) {
        console.error('上传头像错误:', error);
        // 如果出错，删除已上传的文件
        if (req.file && fs.existsSync(req.file.path)) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (err) {
                console.log('删除上传失败的文件出错:', err.message);
            }
        }
        res.status(500).json({ error: '上传头像失败：' + error.message });
    }
});

// ==================== 相册API ====================

// 获取用户照片
app.get('/api/photos', authenticateToken, async (req, res) => {
    try {
        const userId = req.query.userId || req.user.id;
        
        const [photos] = await pool.query(`
            SELECT id, photo_url, photo_order, created_at
            FROM user_photos
            WHERE user_id = ?
            ORDER BY photo_order ASC, created_at ASC
        `, [userId]);
        
        res.json(photos);
    } catch (error) {
        console.error('获取照片错误:', error);
        res.status(500).json({ error: '获取照片失败' });
    }
});

// 上传照片
app.post('/api/photos', authenticateToken, upload.single('photo'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: '请选择要上传的图片' });
        }
        
        // 检查照片数量
        const [existingPhotos] = await pool.query(
            'SELECT COUNT(*) as count FROM user_photos WHERE user_id = ?',
            [req.user.id]
        );
        
        if (existingPhotos[0].count >= 9) {
            // 删除刚上传的文件
            if (fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ error: '最多只能上传9张照片' });
        }
        
        // 构建照片URL（修复HTTPS混合内容问题）
        const protocol = req.get('x-forwarded-proto') || req.protocol;
        const host = req.get('host');
        const photoUrl = `${protocol}://${host}/uploads/${req.file.filename}`;
        
        // 确定照片顺序（如果是第一张，order=0作为主图）
        const photoOrder = existingPhotos[0].count;
        
        // 插入照片记录
        const [result] = await pool.query(`
            INSERT INTO user_photos (user_id, photo_url, photo_order)
            VALUES (?, ?, ?)
        `, [req.user.id, photoUrl, photoOrder]);
        
        // 如果是第一张照片，同时更新用户表的主头像
        if (photoOrder === 0) {
            await pool.query('UPDATE users SET photo = ? WHERE id = ?', [photoUrl, req.user.id]);
        }
        
        res.json({
            message: '照片上传成功',
            photo: {
                id: result.insertId,
                photo_url: photoUrl,
                photo_order: photoOrder
            }
        });
    } catch (error) {
        console.error('上传照片错误:', error);
        // 如果出错，删除已上传的文件
        if (req.file && fs.existsSync(req.file.path)) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (err) {
                console.log('删除上传失败的文件出错:', err.message);
            }
        }
        res.status(500).json({ error: '上传照片失败：' + error.message });
    }
});

// 删除照片
app.delete('/api/photos/:photoId', authenticateToken, async (req, res) => {
    try {
        const photoId = parseInt(req.params.photoId);
        
        // 获取照片信息
        const [photos] = await pool.query(
            'SELECT * FROM user_photos WHERE id = ? AND user_id = ?',
            [photoId, req.user.id]
        );
        
        if (photos.length === 0) {
            return res.status(404).json({ error: '照片不存在' });
        }
        
        const photo = photos[0];
        const wasMainPhoto = photo.photo_order === 0;
        
        // 删除数据库记录
        await pool.query('DELETE FROM user_photos WHERE id = ?', [photoId]);
        
        // 删除文件
        if (photo.photo_url && photo.photo_url.includes('/uploads/')) {
            const filename = path.basename(photo.photo_url);
            const filePath = path.join(uploadsDir, filename);
            if (fs.existsSync(filePath)) {
                try {
                    fs.unlinkSync(filePath);
                } catch (err) {
                    console.log('删除照片文件失败:', err.message);
                }
            }
        }
        
        // 如果删除的是主图，需要更新照片顺序并设置新的主图
        if (wasMainPhoto) {
            // 获取剩余照片
            const [remainingPhotos] = await pool.query(
                'SELECT id, photo_url FROM user_photos WHERE user_id = ? ORDER BY photo_order ASC, created_at ASC',
                [req.user.id]
            );
            
            if (remainingPhotos.length > 0) {
                // 更新第一张照片为主图
                await pool.query('UPDATE user_photos SET photo_order = 0 WHERE id = ?', [remainingPhotos[0].id]);
                await pool.query('UPDATE users SET photo = ? WHERE id = ?', [remainingPhotos[0].photo_url, req.user.id]);
                
                // 更新其他照片的顺序
                for (let i = 1; i < remainingPhotos.length; i++) {
                    await pool.query('UPDATE user_photos SET photo_order = ? WHERE id = ?', [i, remainingPhotos[i].id]);
                }
            } else {
                // 没有照片了，设置默认头像
                const defaultPhoto = `https://ui-avatars.com/api/?name=${encodeURIComponent(req.user.username)}&size=500&background=random&color=fff&bold=true`;
                await pool.query('UPDATE users SET photo = ? WHERE id = ?', [defaultPhoto, req.user.id]);
            }
        } else {
            // 更新后续照片的顺序
            await pool.query(
                'UPDATE user_photos SET photo_order = photo_order - 1 WHERE user_id = ? AND photo_order > ?',
                [req.user.id, photo.photo_order]
            );
        }
        
        res.json({ message: '照片已删除' });
    } catch (error) {
        console.error('删除照片错误:', error);
        res.status(500).json({ error: '删除照片失败：' + error.message });
    }
});

// ==================== 戳一戳API ====================

// 预设问候语
const pokeMessages = [
    '嗨，看到你的资料，觉得我们可能很合拍！',
    '你好呀，有兴趣认识一下吗？',
    '看起来你是个有趣的人，想和你聊聊天～',
    'Hi，觉得我们有很多共同点，想认识你！',
    '你的资料很吸引我，可以聊聊吗？'
];

// 发送戳一戳
app.post('/api/poke', authenticateToken, async (req, res) => {
    try {
        const { pokedUserId, message } = req.body;
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        
        // 检查今天的戳一戳次数
        let [limits] = await pool.query(
            'SELECT poke_count FROM daily_poke_limits WHERE user_id = ? AND poke_date = ?',
            [req.user.id, today]
        );
        
        let pokeCount = 0;
        if (limits.length > 0) {
            pokeCount = limits[0].poke_count;
        }
        
        // 检查是否超过每日限制（3次）
        if (pokeCount >= 3) {
            return res.status(400).json({ error: '今天的戳一戳次数已用完（每天3次）' });
        }
        
        // 检查是否已经戳过这个人（今天）
        const [existingPokes] = await pool.query(
            'SELECT id FROM pokes WHERE poker_id = ? AND poked_id = ? AND DATE(created_at) = ?',
            [req.user.id, pokedUserId, today]
        );
        
        if (existingPokes.length > 0) {
            return res.status(400).json({ error: '今天已经戳过这个人了' });
        }
        
        // 插入戳一戳记录
        const [result] = await pool.query(
            'INSERT INTO pokes (poker_id, poked_id, message) VALUES (?, ?, ?)',
            [req.user.id, pokedUserId, message || null]
        );
        
        console.log(`💫 用户 ${req.user.id} 戳了用户 ${pokedUserId}`);
        
        // 更新或创建每日限制记录
        await pool.query(`
            INSERT INTO daily_poke_limits (user_id, poke_date, poke_count)
            VALUES (?, ?, 1)
            ON DUPLICATE KEY UPDATE poke_count = poke_count + 1
        `, [req.user.id, today]);
        
        // 获取当前用户信息
        const [pokerData] = await pool.query('SELECT name, photo FROM users WHERE id = ?', [req.user.id]);
        
        // 发送实时通知给被戳的人
        sendRealtimeNotification(pokedUserId, 'new_poke', {
            pokerId: req.user.id,
            pokerName: pokerData[0].name,
            pokerPhoto: pokerData[0].photo,
            message: message,
            timestamp: new Date()
        });
        
        res.json({
            message: '戳一戳发送成功！',
            pokeId: result.insertId,
            remainingPokes: 3 - pokeCount - 1
        });
    } catch (error) {
        console.error('发送戳一戳错误:', error);
        res.status(500).json({ error: '发送戳一戳失败' });
    }
});

// 获取收到的戳一戳列表
app.get('/api/pokes', authenticateToken, async (req, res) => {
    try {
        const [pokes] = await pool.query(`
            SELECT p.*, u.name as poker_name, u.photo as poker_photo, u.age, u.gender, u.location
            FROM pokes p
            INNER JOIN users u ON p.poker_id = u.id
            WHERE p.poked_id = ?
            ORDER BY p.created_at DESC
            LIMIT 50
        `, [req.user.id]);
        
        res.json(pokes);
    } catch (error) {
        console.error('获取戳一戳列表错误:', error);
        res.status(500).json({ error: '获取戳一戳列表失败' });
    }
});

// 获取今日剩余戳一戳次数
app.get('/api/poke-limit', authenticateToken, async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        
        const [limits] = await pool.query(
            'SELECT poke_count FROM daily_poke_limits WHERE user_id = ? AND poke_date = ?',
            [req.user.id, today]
        );
        
        const usedCount = limits.length > 0 ? limits[0].poke_count : 0;
        const remaining = 3 - usedCount;
        
        res.json({
            total: 3,
            used: usedCount,
            remaining: Math.max(0, remaining)
        });
    } catch (error) {
        console.error('获取戳一戳限制错误:', error);
        res.status(500).json({ error: '获取戳一戳限制失败' });
    }
});

// 标记戳一戳为已读
app.put('/api/pokes/:pokeId/read', authenticateToken, async (req, res) => {
    try {
        const pokeId = parseInt(req.params.pokeId);
        
        await pool.query(
            'UPDATE pokes SET is_read = TRUE WHERE id = ? AND poked_id = ?',
            [pokeId, req.user.id]
        );
        
        res.json({ message: '已标记为已读' });
    } catch (error) {
        console.error('标记已读错误:', error);
        res.status(500).json({ error: '标记已读失败' });
    }
});

// 获取预设问候语
app.get('/api/poke-messages', authenticateToken, (req, res) => {
    res.json(pokeMessages);
});

// ==================== 访客记录API ====================

// 记录访客（当查看他人资料时自动调用）
app.post('/api/record-visit', authenticateToken, async (req, res) => {
    try {
        const { visitedUserId } = req.body;
        
        // 不记录访问自己的资料
        if (req.user.id === visitedUserId) {
            return res.json({ message: '不记录访问自己' });
        }
        
        // 使用INSERT ... ON DUPLICATE KEY UPDATE来更新访问时间
        await pool.query(`
            INSERT INTO profile_visitors (visitor_id, visited_id, visit_time)
            VALUES (?, ?, NOW())
            ON DUPLICATE KEY UPDATE visit_time = NOW()
        `, [req.user.id, visitedUserId]);
        
        console.log(`👁️ 用户 ${req.user.id} 访问了用户 ${visitedUserId} 的资料`);
        
        res.json({ message: '访问已记录' });
    } catch (error) {
        console.error('记录访客错误:', error);
        res.status(500).json({ error: '记录访客失败' });
    }
});

// 获取访客列表
app.get('/api/visitors', authenticateToken, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        
        const [visitors] = await pool.query(`
            SELECT 
                pv.id,
                pv.visitor_id,
                pv.visit_time,
                u.name,
                u.photo,
                u.age,
                u.gender,
                u.location,
                u.bio,
                u.last_active
            FROM profile_visitors pv
            INNER JOIN users u ON pv.visitor_id = u.id
            WHERE pv.visited_id = ?
            ORDER BY pv.visit_time DESC
            LIMIT ?
        `, [req.user.id, limit]);
        
        // 计算每个访客的在线状态
        for (let visitor of visitors) {
            visitor.isOnline = visitor.last_active && 
                (new Date() - new Date(visitor.last_active)) < 5 * 60 * 1000;
        }
        
        res.json(visitors);
    } catch (error) {
        console.error('获取访客列表错误:', error);
        res.status(500).json({ error: '获取访客列表失败' });
    }
});

// 获取访客数量
app.get('/api/visitors/count', authenticateToken, async (req, res) => {
    try {
        const [result] = await pool.query(`
            SELECT COUNT(DISTINCT visitor_id) as count
            FROM profile_visitors
            WHERE visited_id = ?
        `, [req.user.id]);
        
        res.json({ count: result[0].count });
    } catch (error) {
        console.error('获取访客数量错误:', error);
        res.status(500).json({ error: '获取访客数量失败' });
    }
});

// 清空访客记录
app.delete('/api/visitors', authenticateToken, async (req, res) => {
    try {
        await pool.query('DELETE FROM profile_visitors WHERE visited_id = ?', [req.user.id]);
        res.json({ message: '访客记录已清空' });
    } catch (error) {
        console.error('清空访客记录错误:', error);
        res.status(500).json({ error: '清空访客记录失败' });
    }
});

// ==================== 黑名单API ====================

// 拉黑用户
app.post('/api/blacklist', authenticateToken, async (req, res) => {
    try {
        const { blockedUserId } = req.body;
        
        // 添加到黑名单
        await pool.query(
            'INSERT IGNORE INTO blacklist (user_id, blocked_user_id) VALUES (?, ?)',
            [req.user.id, blockedUserId]
        );
        
        // 解除匹配关系
        await pool.query('DELETE FROM matches WHERE (user_id = ? AND matched_user_id = ?) OR (user_id = ? AND matched_user_id = ?)',
            [req.user.id, blockedUserId, blockedUserId, req.user.id]);
        
        // 删除对话
        await pool.query('DELETE FROM conversations WHERE (user_id = ? AND other_user_id = ?) OR (user_id = ? AND other_user_id = ?)',
            [req.user.id, blockedUserId, blockedUserId, req.user.id]);
        
        console.log(`🚫 用户 ${req.user.id} 拉黑了用户 ${blockedUserId}`);
        
        res.json({ message: '已拉黑该用户' });
    } catch (error) {
        console.error('拉黑用户错误:', error);
        res.status(500).json({ error: '拉黑用户失败' });
    }
});

// 取消拉黑
app.delete('/api/blacklist/:userId', authenticateToken, async (req, res) => {
    try {
        const blockedUserId = parseInt(req.params.userId);
        
        await pool.query('DELETE FROM blacklist WHERE user_id = ? AND blocked_user_id = ?',
            [req.user.id, blockedUserId]);
        
        res.json({ message: '已取消拉黑' });
    } catch (error) {
        console.error('取消拉黑错误:', error);
        res.status(500).json({ error: '取消拉黑失败' });
    }
});

// 获取黑名单列表
app.get('/api/blacklist', authenticateToken, async (req, res) => {
    try {
        const [blacklist] = await pool.query(`
            SELECT b.*, u.name, u.photo, u.age, u.gender
            FROM blacklist b
            INNER JOIN users u ON b.blocked_user_id = u.id
            WHERE b.user_id = ?
            ORDER BY b.created_at DESC
        `, [req.user.id]);
        
        res.json(blacklist);
    } catch (error) {
        console.error('获取黑名单错误:', error);
        res.status(500).json({ error: '获取黑名单失败' });
    }
});
// ==================== 收藏功能API ====================

// 添加收藏（Super Like模式：收藏时自动标记为喜欢）
app.post('/api/favorites', authenticateToken, async (req, res) => {
    try {
        const { favoriteUserId } = req.body;
        
        // 不能收藏自己
        if (req.user.id === favoriteUserId) {
            return res.status(400).json({ error: '不能收藏自己' });
        }
        
        // 检查用户是否存在
        const [targetUser] = await pool.query('SELECT id, is_bot FROM users WHERE id = ?', [favoriteUserId]);
        if (targetUser.length === 0) {
            return res.status(404).json({ error: '用户不存在' });
        }
        
        const isBot = targetUser[0].is_bot;
        
        // 添加到收藏列表（使用INSERT IGNORE避免重复收藏）
        const [favoriteResult] = await pool.query(
            'INSERT IGNORE INTO favorites (user_id, favorite_user_id) VALUES (?, ?)',
            [req.user.id, favoriteUserId]
        );
        
        // 如果affectedRows为0，说明已经收藏过了
        if (favoriteResult.affectedRows === 0) {
            return res.status(400).json({ error: '已经收藏过这个用户了' });
        }
        
        console.log(`⭐ 用户 ${req.user.id} Super Like了用户 ${favoriteUserId}`);
        
        // Super Like模式：同时标记为"喜欢"
        await pool.query(
            'INSERT IGNORE INTO likes (user_id, liked_user_id) VALUES (?, ?)',
            [req.user.id, favoriteUserId]
        );
        
        console.log(`❤️ 用户 ${req.user.id} 同时喜欢了用户 ${favoriteUserId}`);
        
        // 检查是否应该匹配
        let matched = false;
        let matchedUser = null;
        
        // 如果对方是AI机器人，或者对方也喜欢自己，则匹配成功
        let shouldMatch = isBot;
        
        if (!isBot) {
            // 检查对方是否也喜欢自己
            const [mutualLikes] = await pool.query(
                'SELECT * FROM likes WHERE user_id = ? AND liked_user_id = ?',
                [favoriteUserId, req.user.id]
            );
            shouldMatch = mutualLikes.length > 0;
        }
        
        if (shouldMatch) {
            console.log(`💕 Super Like匹配成功！用户 ${req.user.id} 和${isBot ? 'AI机器人' : '用户'} ${favoriteUserId}`);
            
            // 双向添加匹配
            await pool.query('INSERT IGNORE INTO matches (user_id, matched_user_id) VALUES (?, ?)', [req.user.id, favoriteUserId]);
            await pool.query('INSERT IGNORE INTO matches (user_id, matched_user_id) VALUES (?, ?)', [favoriteUserId, req.user.id]);
            
            // 创建对话
            await pool.query(`
                INSERT IGNORE INTO conversations (user_id, other_user_id, last_message)
                VALUES (?, ?, '开始聊天吧！')
            `, [req.user.id, favoriteUserId]);
            await pool.query(`
                INSERT IGNORE INTO conversations (user_id, other_user_id, last_message)
                VALUES (?, ?, '开始聊天吧！')
            `, [favoriteUserId, req.user.id]);
            
            // 获取匹配用户信息
            const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [favoriteUserId]);
            matchedUser = users[0];
            const [tags] = await pool.query('SELECT tag FROM user_tags WHERE user_id = ?', [favoriteUserId]);
            matchedUser.tags = tags.map(t => t.tag);
            
            matched = true;
            
            // 如果不是机器人，发送实时通知给对方
            if (!isBot) {
                sendRealtimeNotification(favoriteUserId, 'new_match', {
                    userId: req.user.id,
                    message: '你们Super Like匹配成功了！'
                });
            }
        }
        
        res.json({
            message: 'Super Like成功',
            favoriteId: favoriteResult.insertId,
            favoriteUserId: favoriteUserId,
            matched: matched,
            user: matched ? matchedUser : null
        });
    } catch (error) {
        console.error('Super Like错误:', error);
        res.status(500).json({ error: 'Super Like失败' });
    }
});

// 获取收藏列表
app.get('/api/favorites', authenticateToken, async (req, res) => {
    try {
        // 更新当前用户的活跃时间
        await pool.query('UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE id = ?', [req.user.id]);
        
        const [favorites] = await pool.query(`
            SELECT u.* FROM users u
            INNER JOIN favorites f ON u.id = f.favorite_user_id
            WHERE f.user_id = ?
            AND u.id NOT IN (
                SELECT blocked_user_id FROM blacklist WHERE user_id = ?
            )
            AND u.id NOT IN (
                SELECT user_id FROM blacklist WHERE blocked_user_id = ?
            )
            ORDER BY f.created_at DESC
        `, [req.user.id, req.user.id, req.user.id]);
        
        // 为每个用户获取标签和在线状态
        for (let user of favorites) {
            const [tags] = await pool.query('SELECT tag FROM user_tags WHERE user_id = ?', [user.id]);
            user.tags = tags.map(t => t.tag);
            // 计算是否在线（5分钟内活跃）
            user.isOnline = user.last_active && (new Date() - new Date(user.last_active)) < 5 * 60 * 1000;
        }
        
        console.log(`⭐ 用户 ${req.user.id} 查看收藏列表，共 ${favorites.length} 人`);
        
        res.json(favorites);
    } catch (error) {
        console.error('获取收藏列表错误:', error);
        res.status(500).json({ error: '获取收藏列表失败' });
    }
});

// 取消收藏
app.delete('/api/favorites/:userId', authenticateToken, async (req, res) => {
    try {
        const favoriteUserId = parseInt(req.params.userId);
        
        const [result] = await pool.query(
            'DELETE FROM favorites WHERE user_id = ? AND favorite_user_id = ?',
            [req.user.id, favoriteUserId]
        );
        
        // 检查是否成功删除
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: '该用户不在收藏列表中' });
        }
        
        console.log(`⭐ 用户 ${req.user.id} 取消收藏了用户 ${favoriteUserId}`);
        
        res.json({ message: '已取消收藏' });
    } catch (error) {
        console.error('取消收藏错误:', error);
        res.status(500).json({ error: '取消收藏失败' });
    }
});


// ==================== 发现用户API ====================

// 获取推荐用户列表（带性别筛选）
app.get('/api/discover', authenticateToken, async (req, res) => {
    try {
        // 更新当前用户的活跃时间
        await pool.query('UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE id = ?', [req.user.id]);
        
        // 获取当前用户信息
        const [currentUserData] = await pool.query('SELECT gender FROM users WHERE id = ?', [req.user.id]);
        const currentUserGender = currentUserData[0].gender;
        
        // 确定要筛选的性别（男推女，女推男）
        let targetGender = null;
        if (currentUserGender === '男') {
            targetGender = '女';
        } else if (currentUserGender === '女') {
            targetGender = '男';
        }
        
        console.log(`👤 用户 ${req.user.id} (${currentUserGender}) 正在查找 ${targetGender || '所有性别'} 用户`);
        
        // 获取当前用户的浏览进度
        const [progress] = await pool.query('SELECT current_index FROM user_progress WHERE user_id = ?', [req.user.id]);
        const currentIndex = progress.length > 0 ? progress[0].current_index : 0;

        // 获取符合性别条件的其他用户（只排除：自己、已匹配的、黑名单用户）
        // 不再排除已经喜欢过的用户，让用户可以跨天重新浏览
        let query = `
            SELECT u.* FROM users u
            WHERE u.id != ?
            AND u.id NOT IN (
                SELECT matched_user_id FROM matches WHERE user_id = ?
            )
            AND u.id NOT IN (
                SELECT blocked_user_id FROM blacklist WHERE user_id = ?
            )
            AND u.id NOT IN (
                SELECT user_id FROM blacklist WHERE blocked_user_id = ?
            )
        `;
        
        const params = [req.user.id, req.user.id, req.user.id, req.user.id];
        
        // 如果有目标性别，添加性别筛选
        if (targetGender) {
            query += ` AND u.gender = ?`;
            params.push(targetGender);
        }
        
        // 智能排序：优先推荐活跃用户
        query += ` ORDER BY
            CASE
                WHEN u.last_active IS NOT NULL AND TIMESTAMPDIFF(MINUTE, u.last_active, NOW()) <= 5 THEN 1
                WHEN u.last_active IS NOT NULL AND TIMESTAMPDIFF(HOUR, u.last_active, NOW()) <= 24 THEN 2
                WHEN u.last_active IS NOT NULL AND TIMESTAMPDIFF(DAY, u.last_active, NOW()) <= 7 THEN 3
                ELSE 4
            END,
            u.created_at DESC`;
        
        const [users] = await pool.query(query, params);
        
        console.log(`✅ 智能排序完成：在线用户 > 24小时内活跃 > 7天内活跃 > 其他`);

        console.log(`✅ 找到 ${users.length} 个符合条件的用户`);

        // 为每个用户获取标签和在线状态
        for (let user of users) {
            const [tags] = await pool.query('SELECT tag FROM user_tags WHERE user_id = ?', [user.id]);
            user.tags = tags.map(t => t.tag);
            // 计算是否在线（5分钟内活跃）
            user.isOnline = user.last_active && (new Date() - new Date(user.last_active)) < 5 * 60 * 1000;
        }

        res.json({
            users,
            currentIndex
        });
    } catch (error) {
        console.error('获取推荐用户错误:', error);
        res.status(500).json({ error: '获取推荐用户失败' });
    }
});

// 更新浏览进度
app.post('/api/progress', authenticateToken, async (req, res) => {
    try {
        const { index } = req.body;
        
        await pool.query(`
            INSERT INTO user_progress (user_id, current_index)
            VALUES (?, ?)
            ON DUPLICATE KEY UPDATE current_index = ?
        `, [req.user.id, index, index]);

        res.json({ message: '进度已更新' });
    } catch (error) {
        console.error('更新进度错误:', error);
        res.status(500).json({ error: '更新进度失败' });
    }
});

// ==================== 匹配API ====================

// 喜欢用户（点赞）
app.post('/api/match', authenticateToken, async (req, res) => {
    try {
        const { matchedUserId, action } = req.body;
        
        if (action === 'pass') {
            // 跳过用户，不做任何操作
            console.log(`⏭️  用户 ${req.user.id} 跳过了用户 ${matchedUserId}`);
            res.json({ matched: false, action: 'pass' });
            return;
        }

        // 检查对方是否是AI机器人
        const [targetUser] = await pool.query('SELECT is_bot FROM users WHERE id = ?', [matchedUserId]);
        const isBot = targetUser.length > 0 && targetUser[0].is_bot;

        // 记录喜欢操作到likes表
        await pool.query(
            'INSERT IGNORE INTO likes (user_id, liked_user_id) VALUES (?, ?)',
            [req.user.id, matchedUserId]
        );
        
        console.log(`❤️  用户 ${req.user.id} 喜欢了${isBot ? 'AI机器人' : '用户'} ${matchedUserId}`);

        // 如果对方是机器人，或者对方也喜欢自己，则直接匹配
        let shouldMatch = isBot;
        
        if (!isBot) {
            // 检查对方是否也喜欢自己（真正的相互喜欢）
            const [mutualLikes] = await pool.query(
                'SELECT * FROM likes WHERE user_id = ? AND liked_user_id = ?',
                [matchedUserId, req.user.id]
            );
            shouldMatch = mutualLikes.length > 0;
        }

        if (shouldMatch) {
            console.log(`💕 匹配成功！用户 ${req.user.id} 和${isBot ? 'AI机器人' : '用户'} ${matchedUserId} ${isBot ? '自动' : '相互喜欢'}`);
            
            // 双向添加匹配到matches表
            await pool.query('INSERT IGNORE INTO matches (user_id, matched_user_id) VALUES (?, ?)', [req.user.id, matchedUserId]);
            await pool.query('INSERT IGNORE INTO matches (user_id, matched_user_id) VALUES (?, ?)', [matchedUserId, req.user.id]);

            // 创建对话
            await pool.query(`
                INSERT IGNORE INTO conversations (user_id, other_user_id, last_message)
                VALUES (?, ?, '开始聊天吧！')
            `, [req.user.id, matchedUserId]);
            await pool.query(`
                INSERT IGNORE INTO conversations (user_id, other_user_id, last_message)
                VALUES (?, ?, '开始聊天吧！')
            `, [matchedUserId, req.user.id]);

            // 获取匹配用户信息
            const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [matchedUserId]);
            const matchedUser = users[0];
            const [tags] = await pool.query('SELECT tag FROM user_tags WHERE user_id = ?', [matchedUserId]);
            matchedUser.tags = tags.map(t => t.tag);

            // 如果不是机器人，发送实时通知给对方
            if (!isBot) {
                sendRealtimeNotification(matchedUserId, 'new_match', {
                    userId: req.user.id,
                    message: '你们匹配成功了！'
                });
            }

            res.json({
                matched: true,
                user: matchedUser
            });
        } else {
            // 只有一方喜欢，等待对方回应
            console.log(`⏳ 用户 ${req.user.id} 喜欢了用户 ${matchedUserId}，等待对方回应`);
            res.json({ matched: false, action: 'like' });
        }
    } catch (error) {
        console.error('匹配错误:', error);
        res.status(500).json({ error: '匹配失败' });
    }
});

// 获取匹配列表
app.get('/api/matches', authenticateToken, async (req, res) => {
    try {
        // 更新当前用户的活跃时间
        await pool.query('UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE id = ?', [req.user.id]);
        
        const [matches] = await pool.query(`
            SELECT u.* FROM users u
            INNER JOIN matches m ON u.id = m.matched_user_id
            WHERE m.user_id = ?
            AND u.id NOT IN (
                SELECT blocked_user_id FROM blacklist WHERE user_id = ?
            )
            AND u.id NOT IN (
                SELECT user_id FROM blacklist WHERE blocked_user_id = ?
            )
        `, [req.user.id, req.user.id, req.user.id]);

        // 为每个用户获取标签和在线状态
        for (let user of matches) {
            const [tags] = await pool.query('SELECT tag FROM user_tags WHERE user_id = ?', [user.id]);
            user.tags = tags.map(t => t.tag);
            // 计算是否在线（5分钟内活跃）
            user.isOnline = user.last_active && (new Date() - new Date(user.last_active)) < 5 * 60 * 1000;
        }

        res.json(matches);
    } catch (error) {
        console.error('获取匹配列表错误:', error);
        res.status(500).json({ error: '获取匹配列表失败' });
    }
});

// 获取喜欢我的用户列表（单向喜欢，还没有相互匹配）
app.get('/api/liked-by', authenticateToken, async (req, res) => {
    try {
        // 更新当前用户的活跃时间
        await pool.query('UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE id = ?', [req.user.id]);
        
        // 查找喜欢我的用户（单向喜欢，排除已匹配和黑名单）
        const [likedBy] = await pool.query(`
            SELECT DISTINCT u.*, l.created_at as liked_at
            FROM users u
            INNER JOIN likes l ON u.id = l.user_id
            WHERE l.liked_user_id = ?
            AND u.id NOT IN (
                SELECT matched_user_id FROM matches WHERE user_id = ?
            )
            AND u.id NOT IN (
                SELECT blocked_user_id FROM blacklist WHERE user_id = ?
            )
            AND u.id NOT IN (
                SELECT user_id FROM blacklist WHERE blocked_user_id = ?
            )
            ORDER BY l.created_at DESC
        `, [req.user.id, req.user.id, req.user.id, req.user.id]);

        // 为每个用户获取标签和在线状态
        for (let user of likedBy) {
            const [tags] = await pool.query('SELECT tag FROM user_tags WHERE user_id = ?', [user.id]);
            user.tags = tags.map(t => t.tag);
            // 计算是否在线（5分钟内活跃）
            user.isOnline = user.last_active && (new Date() - new Date(user.last_active)) < 5 * 60 * 1000;
        }

        console.log(`💝 用户 ${req.user.id} 查看喜欢TA的人，共 ${likedBy.length} 人`);

        res.json(likedBy);
    } catch (error) {
        console.error('获取喜欢我的用户错误:', error);
        res.status(500).json({ error: '获取喜欢我的用户失败' });
    }
});

// ==================== 消息API ====================

// 获取对话列表
app.get('/api/conversations', authenticateToken, async (req, res) => {
    try {
        // 更新当前用户的活跃时间
        await pool.query('UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE id = ?', [req.user.id]);
        
        const [conversations] = await pool.query(`
            SELECT c.id, c.user_id, c.other_user_id, c.last_message_time,
                   u.name, u.photo, u.age, u.last_active,
                   (SELECT message FROM messages
                    WHERE ((sender_id = c.user_id AND receiver_id = c.other_user_id)
                       OR (sender_id = c.other_user_id AND receiver_id = c.user_id))
                    AND is_recalled = FALSE
                    ORDER BY created_at DESC
                    LIMIT 1) as last_message,
                   (SELECT COUNT(*) FROM messages
                    WHERE receiver_id = ?
                    AND sender_id = c.other_user_id
                    AND is_read = FALSE) as unread_count
            FROM conversations c
            INNER JOIN users u ON c.other_user_id = u.id
            WHERE c.user_id = ?
            ORDER BY c.last_message_time DESC
        `, [req.user.id, req.user.id]);

        // 计算每个用户的在线状态
        for (let conv of conversations) {
            conv.isOnline = conv.last_active && (new Date() - new Date(conv.last_active)) < 5 * 60 * 1000;
        }

        res.json(conversations);
    } catch (error) {
        console.error('获取对话列表错误:', error);
        res.status(500).json({ error: '获取对话列表失败' });
    }
});

// 获取对话消息
app.get('/api/messages/:userId', authenticateToken, async (req, res) => {
    try {
        const otherUserId = parseInt(req.params.userId);

        const [messages] = await pool.query(`
            SELECT m.*, u.name as sender_name
            FROM messages m
            INNER JOIN users u ON m.sender_id = u.id
            WHERE (m.sender_id = ? AND m.receiver_id = ?)
               OR (m.sender_id = ? AND m.receiver_id = ?)
            ORDER BY m.created_at ASC
        `, [req.user.id, otherUserId, otherUserId, req.user.id]);

        // 标记对方发送给我的消息为已读
        const [result] = await pool.query(`
            UPDATE messages
            SET is_read = TRUE
            WHERE sender_id = ? AND receiver_id = ? AND is_read = FALSE
        `, [otherUserId, req.user.id]);
        
        // 如果有消息被标记为已读，通知发送者实时更新未读数
        if (result.affectedRows > 0) {
            sendRealtimeNotification(otherUserId, 'messages_read', {
                readerId: req.user.id,
                count: result.affectedRows
            });
        }

        res.json(messages);
    } catch (error) {
        console.error('获取消息错误:', error);
        res.status(500).json({ error: '获取消息失败' });
    }
});

// AI机器人回复模板
const botReplies = [
    '嗨！很高兴认识你😊',
    '你好啊！今天过得怎么样？',
    '真开心能和你聊天！',
    '哈哈，有意思！能再多说说吗？',
    '听起来不错！我很感兴趣',
    '真的吗？听起来很棒！',
    '我也这么想！',
    '说得对！👍',
    '这个话题很有趣呢',
    '我很赞同你的观点',
    '能告诉我更多吗？',
    '我也喜欢这样😄',
    '哇，太有趣了！',
    '你说得很有道理',
    '我们很有默契呢！'
];

// 发送消息
app.post('/api/messages', authenticateToken, async (req, res) => {
    try {
        const { receiverId, message } = req.body;
        
        console.log(`📤 用户 ${req.user.id} 发送消息给用户 ${receiverId}: "${message}"`);

        // 检查接收者是否是AI机器人
        const [receiverData] = await pool.query('SELECT is_bot FROM users WHERE id = ?', [receiverId]);
        const isBot = receiverData.length > 0 && receiverData[0].is_bot;

        // 获取或创建对话ID
        let [conversations] = await pool.query(`
            SELECT id FROM conversations
            WHERE user_id = ? AND other_user_id = ?
        `, [req.user.id, receiverId]);

        let conversationId;
        if (conversations.length > 0) {
            conversationId = conversations[0].id;
            console.log(`✅ 使用现有对话ID: ${conversationId}`);
        } else {
            const [result] = await pool.query(`
                INSERT INTO conversations (user_id, other_user_id, last_message)
                VALUES (?, ?, ?)
            `, [req.user.id, receiverId, message]);
            conversationId = result.insertId;
            console.log(`✅ 创建新对话ID: ${conversationId}`);
        }

        // 插入消息到数据库
        const [insertResult] = await pool.query(`
            INSERT INTO messages (conversation_id, sender_id, receiver_id, message)
            VALUES (?, ?, ?, ?)
        `, [conversationId, req.user.id, receiverId, message]);
        
        console.log(`✅ 消息已保存到数据库，消息ID: ${insertResult.insertId}`);

        // 更新对话的最后消息
        await pool.query(`
            UPDATE conversations
            SET last_message = ?, last_message_time = CURRENT_TIMESTAMP
            WHERE id = ?
        `, [message, conversationId]);

        // 同时更新对方的对话记录
        await pool.query(`
            INSERT INTO conversations (user_id, other_user_id, last_message)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE
            last_message = ?, last_message_time = CURRENT_TIMESTAMP
        `, [receiverId, req.user.id, message, message]);

        // 发送WebSocket实时通知给接收者（毫秒级延迟）
        const notified = sendRealtimeNotification(receiverId, 'new_message', {
            senderId: req.user.id,
            message: message,
            timestamp: new Date()
        });
        
        if (!notified) {
            console.log(`⚠️  接收者 ${receiverId} 不在线，消息已保存等待查看`);
        }

        // 如果接收者是AI机器人，1-3秒后自动回复
        if (isBot) {
            const replyDelay = 1000 + Math.random() * 2000; // 1-3秒随机延迟
            setTimeout(async () => {
                try {
                    // 获取机器人的对话ID
                    let [botConversations] = await pool.query(`
                        SELECT id FROM conversations
                        WHERE user_id = ? AND other_user_id = ?
                    `, [receiverId, req.user.id]);

                    let botConversationId;
                    if (botConversations.length > 0) {
                        botConversationId = botConversations[0].id;
                    } else {
                        const [result] = await pool.query(`
                            INSERT INTO conversations (user_id, other_user_id, last_message)
                            VALUES (?, ?, ?)
                        `, [receiverId, req.user.id, '']);
                        botConversationId = result.insertId;
                    }

                    // 随机选择一个回复
                    const botReply = botReplies[Math.floor(Math.random() * botReplies.length)];

                    // 插入机器人回复到数据库
                    const [botInsertResult] = await pool.query(`
                        INSERT INTO messages (conversation_id, sender_id, receiver_id, message)
                        VALUES (?, ?, ?, ?)
                    `, [botConversationId, receiverId, req.user.id, botReply]);

                    console.log(`🤖 AI机器人 ${receiverId} 自动回复: "${botReply}"`);

                    // 更新对话的最后消息
                    await pool.query(`
                        UPDATE conversations
                        SET last_message = ?, last_message_time = CURRENT_TIMESTAMP
                        WHERE id = ?
                    `, [botReply, botConversationId]);

                    await pool.query(`
                        UPDATE conversations
                        SET last_message = ?, last_message_time = CURRENT_TIMESTAMP
                        WHERE user_id = ? AND other_user_id = ?
                    `, [botReply, req.user.id, receiverId]);

                    // 发送实时通知
                    sendRealtimeNotification(req.user.id, 'new_message', {
                        senderId: receiverId,
                        message: botReply,
                        timestamp: new Date()
                    });
                } catch (error) {
                    console.error('❌ AI机器人回复错误:', error);
                }
            }, replyDelay);
        }

        res.json({
            message: '消息发送成功',
            messageId: insertResult.insertId,
            timestamp: new Date()
        });
    } catch (error) {
        console.error('❌ 发送消息错误:', error);
        res.status(500).json({ error: '发送消息失败：' + error.message });
    }
});

// 获取未读消息总数
app.get('/api/unread-count', authenticateToken, async (req, res) => {
    try {
        const [result] = await pool.query(`
            SELECT COUNT(*) as count
            FROM messages
            WHERE receiver_id = ? AND is_read = FALSE
        `, [req.user.id]);

        res.json({ count: result[0].count });
    } catch (error) {
        console.error('获取未读数量错误:', error);
        res.status(500).json({ error: '获取未读数量失败' });
    }
// 撤回消息
app.post('/api/messages/:messageId/recall', authenticateToken, async (req, res) => {
    try {
        const messageId = parseInt(req.params.messageId);
        
        // 获取消息信息
        const [messages] = await pool.query(
            'SELECT * FROM messages WHERE id = ? AND sender_id = ?',
            [messageId, req.user.id]
        );
        
        if (messages.length === 0) {
            return res.status(404).json({ error: '消息不存在或无权撤回' });
        }
        
        const message = messages[0];
        
        // 检查是否已撤回
        if (message.is_recalled) {
            return res.status(400).json({ error: '消息已经撤回过了' });
        }
        
        // 检查是否超过2分钟
        const now = new Date();
        const createdAt = new Date(message.created_at);
        const diffMinutes = (now - createdAt) / 60000;
        
        if (diffMinutes > 2) {
            return res.status(400).json({ error: '超过2分钟，无法撤回' });
        }
        
        // 撤回消息（不检查是否已读）
        await pool.query(
            'UPDATE messages SET is_recalled = TRUE, recalled_at = NOW() WHERE id = ?',
            [messageId]
        );
        
        console.log(`↩️ 用户 ${req.user.id} 撤回了消息 ${messageId}`);
        
        // 通知对方消息已撤回
        sendRealtimeNotification(message.receiver_id, 'message_recalled', {
            messageId: messageId,
            senderId: req.user.id
        });
        
        res.json({ message: '消息已撤回' });
    } catch (error) {
        console.error('撤回消息错误:', error);
        res.status(500).json({ error: '撤回消息失败' });
    }
});

});

// ==================== WebSocket连接管理 ====================

// 存储用户ID到socket ID的映射
const userSockets = new Map();

io.on('connection', (socket) => {
    console.log('WebSocket客户端连接:', socket.id);
    
    // 用户登录时注册socket（增加会话验证）
    socket.on('register', async (data) => {
        const userId = typeof data === 'object' ? data.userId : data;
        const sessionToken = typeof data === 'object' ? data.sessionToken : null;
        
        // 验证会话令牌（单点登录检查）
        if (sessionToken) {
            try {
                const [users] = await pool.query('SELECT session_token FROM users WHERE id = ?', [userId]);
                if (users.length > 0) {
                    const dbSessionToken = users[0].session_token;
                    
                    // 如果会话令牌不匹配，说明在其他设备登录了
                    if (dbSessionToken !== sessionToken) {
                        console.log(`⚠️ 用户 ${userId} 的会话令牌不匹配，强制下线`);
                        socket.emit('force_logout', {
                            reason: '您的账号在其他设备登录'
                        });
                        socket.disconnect();
                        return;
                    }
                }
            } catch (error) {
                console.error('验证会话令牌错误:', error);
            }
        }
        
        // 如果该用户已有连接，断开旧连接
        const oldSocketId = userSockets.get(userId);
        if (oldSocketId && oldSocketId !== socket.id) {
            const oldSocket = io.sockets.sockets.get(oldSocketId);
            if (oldSocket) {
                oldSocket.emit('force_logout', {
                    reason: '您的账号在其他设备登录'
                });
                oldSocket.disconnect();
                console.log(`🔄 用户 ${userId} 的旧WebSocket连接已断开`);
            }
        }
        
        userSockets.set(userId, socket.id);
        socket.userId = userId;
        socket.sessionToken = sessionToken;
        console.log(`✅ 用户 ${userId} 已注册WebSocket连接（会话: ${sessionToken ? sessionToken.substring(0, 8) + '...' : '无'}）`);
        
        // 更新用户的最后活跃时间
        try {
            await pool.query('UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE id = ?', [userId]);
        } catch (error) {
            console.error('更新last_active错误:', error);
        }
    });
    
    // 接收心跳ping，更新用户活跃时间
    socket.on('heartbeat', async (userId) => {
        try {
            await pool.query('UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE id = ?', [userId]);
        } catch (error) {
            console.error('心跳更新错误:', error);
        }
    });
    
    // 用户断开连接
    socket.on('disconnect', () => {
        if (socket.userId) {
            userSockets.delete(socket.userId);
            console.log(`用户 ${socket.userId} 断开WebSocket连接`);
        }
    });
});

// 辅助函数：向特定用户发送实时通知
function sendRealtimeNotification(userId, event, data) {
    const socketId = userSockets.get(userId);
    if (socketId) {
        io.to(socketId).emit(event, data);
        console.log(`✅ 发送实时通知给用户 ${userId}:`, event);
        return true;
    }
    console.log(`⚠️  用户 ${userId} 未连接WebSocket`);
    return false;
}

// 广播函数：向所有在线用户发送通知
function broadcastToAll(event, data) {
    io.emit(event, data);
    console.log(`📢 广播通知给所有用户:`, event);
}

// ==================== 服务器启动 ====================

server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 服务器运行在 http://0.0.0.0:${PORT}`);
    console.log(`📊 数据库: ${process.env.DB_NAME}`);
    console.log('✅ API就绪');
    console.log('🔌 WebSocket就绪');
    console.log(`🌐 局域网访问: http://<你的IP>:${PORT}`);
    console.log(`🌍 公网访问: http://<你的公网IP>:${PORT}\n`);
});

// 测试数据库连接
pool.query('SELECT 1')
    .then(() => console.log('✅ 数据库连接成功'))
    .catch(err => console.error('❌ 数据库连接失败:', err.message));