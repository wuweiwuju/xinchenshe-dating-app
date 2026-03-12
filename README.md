# 🌟 星辰社 - 现代化交友社交平台

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/mysql-%3E%3D8.0-orange.svg)](https://www.mysql.com/)

一个功能完整的现代化交友社交平台，采用原生JavaScript + Node.js + Express + MySQL + Socket.IO技术栈，具有精美的毛玻璃UI设计和丰富的社交功能。

## ✨ 核心功能

### 🎯 发现与匹配
- 🎲 **智能推荐**：基于兴趣、年龄、地区的智能用户推荐
- 📊 **配对度计算**：多维度配对度算法（兴趣、年龄、地区等）
- ⭐ **Super Like**：收藏功能，收藏的用户会优先出现
- 💫 **戳一戳**：心动信号，向喜欢的人发送心动通知（每日限额）
- 👁️ **访客记录**：查看谁访问过你的资料
- 🖤 **黑名单**：屏蔽不想看到的用户

### 💬 实时通信
- 📱 **即时消息**：基于WebSocket的实时聊天
- 😊 **表情包支持**：96个常用表情，丰富聊天体验
- 🔙 **消息撤回**：2分钟内可撤回已发送消息
- 🟢 **在线状态**：实时显示用户在线/离线状态
- 🔔 **消息通知**：未读消息提醒和桌面通知
- 🤖 **AI机器人**：内置AI助手，可进行智能对话

### 👤 个人资料
- 📸 **照片相册**：支持多张照片展示，点击可放大查看
- ✏️ **资料编辑**：昵称、性别、年龄、身高、职业、学历等
- 🎨 **兴趣标签**：多达20+种兴趣标签选择
- 📍 **地理位置**：城市定位，寻找附近的人
- 🎯 **交友目的**：明确表达交友意向

### 🔐 安全与隐私
- 🔑 **单点登录**：同一账号只能在一个设备登录（SSO）
- 🛡️ **密码加密**：BCrypt加密，安全可靠
- 📜 **用户协议**：完善的用户协议和免责声明
- 🔒 **隐私保护**：严格的数据保护措施

## 🎨 技术特色

### 前端技术
- **原生JavaScript**：无框架依赖，轻量高效
- **毛玻璃UI**：现代化的玻璃态设计（Glassmorphism）
- **响应式布局**：完美适配PC和移动端
- **CSS动画**：丰富的交互动画和过渡效果
- **Socket.IO Client**：实时双向通信

### 后端技术
- **Node.js + Express**：高性能服务端框架
- **MySQL 8.0**：关系型数据库，支持事务
- **Socket.IO**：WebSocket实时通信
- **JWT认证**：无状态身份验证
- **Multer**：文件上传处理
- **BCrypt**：密码加密

### 性能优化
- 🚀 **图片懒加载**：IntersectionObserver API
- 💾 **DOM缓存**：Map缓存常用查询
- ⏱️ **防抖节流**：优化高频操作
- 📦 **Gzip压缩**：减少传输体积
- 🔄 **连接池**：MySQL连接池管理
- 📊 **索引优化**：数据库查询优化

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- MySQL >= 8.0
- npm >= 9.0.0

### 本地开发

1. **克隆项目**
```bash
git clone https://github.com/wuweiwuju/xinchenshe-dating-app.git
cd xinchenshe-dating-app
```

2. **安装依赖**
```bash
npm install
```

3. **配置数据库**

创建MySQL数据库：
```sql
CREATE DATABASE xinchenshe CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

导入数据库结构：
```bash
mysql -u root -p xinchenshe < database.sql
mysql -u root -p xinchenshe < database-migration.sql
```

4. **配置环境变量**

复制 `.env.example` 为 `.env` 并填写配置：
```env
NODE_ENV=development
PORT=3000

MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=xinchenshe

JWT_SECRET=your-super-secret-jwt-key
OPENAI_API_KEY=your-openai-api-key  # 可选
```

5. **启动应用**
```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

6. **访问应用**
```
http://localhost:3000
```

## 📦 部署到线上

我们提供多种部署方案，满足不同需求：

### 🚄 方案1：Railway（推荐）
**最简单，5分钟部署**
- ✅ 免费额度：$5/月
- ✅ 一键部署
- ✅ 自动HTTPS
- ✅ 内置MySQL

👉 [查看Railway快速部署指南](快速部署到Railway.md)

### 🌐 方案2：云服务器
**完全控制，适合长期运营**
- 阿里云、腾讯云、华为云
- 学生优惠：￥9.5/月起

👉 [查看完整部署指南](部署指南.md)

### 📋 部署前准备
👉 [部署前检查清单](部署前检查清单.md)

## 📂 项目结构

```
xinchenshe-dating-app/
├── public/                    # 前端文件
│   ├── index.html            # 主页面
│   ├── login.html            # 登录页面
│   ├── register.html         # 注册页面
│   ├── styles.css            # 样式文件
│   ├── app-mysql.js          # 前端主逻辑
│   └── manifest.json         # PWA配置
├── uploads/                   # 用户上传文件
├── server.js                  # 服务器主文件
├── database.sql               # 数据库结构
├── database-migration.sql     # 数据库迁移
├── package.json               # 项目配置
├── .env.example               # 环境变量模板
├── ecosystem.config.js        # PM2配置
├── nginx.conf                 # Nginx配置
└── README.md                  # 项目文档
```

## 🔧 配置文件说明

| 文件 | 用途 |
|-----|------|
| `.env` | 环境变量配置（数据库、密钥等） |
| `ecosystem.config.js` | PM2进程管理配置 |
| `nginx.conf` | Nginx反向代理配置 |
| `railway.json` | Railway平台部署配置 |
| `vercel.json` | Vercel平台部署配置 |

## 📊 数据库表结构

### users - 用户表
存储用户基本信息、资料、配置等

### messages - 消息表
存储用户间的聊天消息

### visitors - 访客记录表
记录用户访问记录

### pokes - 戳一戳记录表
记录心动信号发送记录

### favorites - 收藏表
记录用户收藏关系

### blacklist - 黑名单表
记录用户屏蔽关系

### photos - 照片表
存储用户相册照片信息

## 🛠️ 开发指南

### 添加新功能

1. **前端**：修改 `public/app-mysql.js`
2. **后端**：修改 `server.js`
3. **数据库**：添加到 `database-migration.sql`
4. **文档**：更新 `README.md`

### 调试技巧

```bash
# 查看应用日志
pm2 logs xinchenshe

# 数据库查询
mysql -u root -p xinchenshe

# 实时监控
pm2 monit
```

### 性能优化建议

1. **启用CDN**：静态资源使用CDN加速
2. **图片优化**：压缩图片，使用WebP格式
3. **数据库优化**：添加索引，优化查询
4. **缓存策略**：使用Redis缓存热点数据

## 📈 更新日志

### v2.0.0 (2026-03-12)
- ✨ 新增单点登录（SSO）机制
- ✨ 完善部署文档和配置
- 🐛 修复登录sessionToken保存问题
- 📝 创建完整的部署指南

### v1.0.0 (2026-03)
- 🎉 项目初始版本发布
- ✨ 完整的交友社交功能
- ✨ 实时消息系统
- ✨ AI机器人对话
- ✨ 丰富的UI动画效果

## 🤝 贡献指南

欢迎提交Issue和Pull Request！

1. Fork本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m '✨ Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交Pull Request

## 📄 开源协议

本项目采用 [MIT](LICENSE) 协议开源。

## 📞 联系方式

- **GitHub**: [@wuweiwuju](https://github.com/wuweiwuju)
- **Email**: 305086028@qq.com

## 🎯 路线图

- [ ] 动态广场/朋友圈功能
- [ ] 礼物系统
- [ ] 视频认证功能
- [ ] 语音通话
- [ ] 视频通话
- [ ] 定位附近的人
- [ ] 推送通知优化
- [ ] 移动端原生App（React Native）

## 🙏 致谢

感谢以下开源项目：

- [Node.js](https://nodejs.org/)
- [Express](https://expressjs.com/)
- [Socket.IO](https://socket.io/)
- [MySQL](https://www.mysql.com/)
- [Railway](https://railway.app/)

## 📸 功能截图

（建议添加应用截图展示主要功能）

---

**⭐ 如果这个项目对你有帮助，请给个Star支持一下！**

Made with ❤️ by [WangFan](https://github.com/wuweiwuju)