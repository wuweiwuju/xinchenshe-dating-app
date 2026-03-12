# 🌟 星辰社 - 现代化交友社交平台

一个功能完整、设计精美的在线交友社交应用，采用现代化毛玻璃UI设计，提供流畅的用户体验。

![版本](https://img.shields.io/badge/version-2.0.0-blue)
![Node.js](https://img.shields.io/badge/node-%3E%3D14.0.0-green)
![MySQL](https://img.shields.io/badge/mysql-%3E%3D5.7-orange)
![License](https://img.shields.io/badge/license-MIT-brightgreen)

## ✨ 核心功能

### 🎯 匹配系统
- **智能推荐**：基于性别、活跃度的智能排序算法
- **配对度计算**：多维度匹配度评分系统
- **Super Like**：收藏即匹配，快速建立联系
- **戳一戳**：每日3次主动打招呼机会
- **喜欢我的人**：查看单向喜欢列表

### 💬 实时通讯
- **WebSocket实时消息**：毫秒级消息推送
- **表情包支持**：96个常用表情
- **消息撤回**：2分钟内可撤回未读消息
- **已读状态**：实时消息已读提醒
- **AI机器人**：自动回复测试机器人

### 👤 用户系统
- **完整资料**：身高、职业、学历、星座等20+字段
- **相册功能**：最多9张照片展示
- **访客记录**：查看谁看过我
- **在线状态**：实时显示用户在线情况
- **单点登录**：同一账号同时只能在一个设备登录

### 🔒 安全与隐私
- **黑名单系统**：拉黑不想看到的用户
- **用户协议**：完整的用户协议和隐私政策
- **会话管理**：JWT + sessionToken双重认证
- **密码加密**：bcrypt加密存储

### 🎨 UI/UX
- **现代化设计**：毛玻璃质感、渐变色彩
- **流畅动画**：丝滑的过渡和交互动效
- **响应式设计**：完美适配桌面和移动端
- **移动端优化**：触控反馈、手势支持

## 🚀 快速开始

### 环境要求

- Node.js >= 14.0.0
- MySQL >= 5.7
- npm >= 6.0.0

### 安装步骤

1. **克隆项目**
```bash
git clone https://github.com/your-username/xinchenshe-dating-app.git
cd xinchenshe-dating-app
```

2. **安装依赖**
```bash
npm install
```

3. **配置数据库**

创建数据库：
```sql
CREATE DATABASE dating_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

导入数据库结构：
```bash
mysql -u root -p dating_app < database-schema.sql
```

执行数据库迁移（单点登录功能）：
```bash
mysql -u root -p dating_app < database-migration.sql
```

4. **配置环境变量**

复制 `.env.example` 到 `.env` 并修改：
```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=dating_app
DB_PORT=3306

PORT=3000
JWT_SECRET=your-super-secret-key-change-this
```

5. **启动服务**
```bash
node server.js
```

6. **访问应用**
```
http://localhost:3000
```

## 📖 详细文档

- [单点登录使用指南](单点登录使用指南.md)
- [数据库结构说明](database-schema.sql)
- [API接口文档](#api接口文档)

## 🛠️ 技术栈

### 后端
- **Node.js + Express**：服务器框架
- **MySQL**：关系型数据库
- **Socket.IO**：WebSocket实时通信
- **JWT**：用户认证
- **bcrypt**：密码加密
- **Multer**：文件上传

### 前端
- **原生JavaScript**：无框架依赖
- **WebSocket**：实时通信
- **Fetch API**：HTTP请求
- **LocalStorage**：本地存储
- **CSS3**：现代化样式（毛玻璃、动画）

### 数据库设计
- 用户表（users）
- 匹配表（matches）
- 消息表（messages）
- 对话表（conversations）
- 访客记录表（profile_visitors）
- 戳一戳表（pokes）
- 黑名单表（blacklist）
- 收藏表（favorites）
- 用户标签表（user_tags）
- 用户相册表（user_photos）

## 📊 性能优化

- **数据库连接池**：50个并发连接
- **智能排序**：活跃度优先推荐
- **图片懒加载**：IntersectionObserver
- **DOM缓存**：Map缓存减少查询
- **防抖节流**：优化高频操作
- **WebSocket心跳**：保持连接活跃

## 🎯 核心特性详解

### 单点登录（互踢）
- 同一账号同时只能在一个设备登录
- 新设备登录自动踢出旧设备
- 友好的提示和自动跳转

### Super Like模式
- 收藏即表示强烈喜欢
- 自动标记为"喜欢"
- 如果对方也喜欢，立即匹配

### 戳一戳系统
- 每天3次免费戳一戳机会
- 5条预设问候语
- 实时通知对方

### 智能推荐
- 性别筛选（男推女，女推男）
- 活跃度优先排序
- 排除已匹配和黑名单用户

## 🔧 配置说明

### 环境变量
```env
# 数据库配置
DB_HOST=localhost          # 数据库主机
DB_USER=root              # 数据库用户名
DB_PASSWORD=password      # 数据库密码
DB_NAME=dating_app        # 数据库名称
DB_PORT=3306              # 数据库端口

# 服务器配置
PORT=3000                 # 服务器端口

# JWT密钥（请修改为强密码）
JWT_SECRET=your-secret-key
```

### 端口配置
- 默认端口：3000
- WebSocket端口：与HTTP端口相同

## 📱 移动端支持

### PWA支持
- 添加到主屏幕
- 离线缓存
- 推送通知（规划中）

### 响应式设计
- 完美适配手机、平板、桌面
- 触控优化
- 手势支持

## 🐛 故障排查

### 常见问题

**1. 数据库连接失败**
```bash
# 检查MySQL服务状态
# Windows
net start MySQL

# Linux/Mac
sudo systemctl status mysql
```

**2. 端口被占用**
```bash
# 修改.env中的PORT变量
PORT=3001
```

**3. 单点登录不生效**
- 确保执行了database-migration.sql
- 清除浏览器localStorage
- 重启服务器

## 🤝 贡献指南

欢迎提交Issue和Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📝 开发计划

### 进行中
- [ ] 动态广场/朋友圈
- [ ] 礼物系统
- [ ] 视频认证

### 规划中
- [ ] 语音/视频通话
- [ ] 地理位置匹配
- [ ] 活动组织功能
- [ ] VIP会员系统

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 👨‍💻 作者

**Kilo Code**

## 🙏 致谢

感谢所有为这个项目做出贡献的开发者！

---

⭐ 如果这个项目对你有帮助，请给它一个星标！