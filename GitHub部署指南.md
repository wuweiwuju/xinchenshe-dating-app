# 📦 GitHub部署指南

本指南将帮助您将"星辰社"项目上传到GitHub。

## 🚀 快速部署（Windows）

### 方法1：使用自动化脚本

1. **双击运行**：`部署到GitHub.bat`
2. **按提示输入**：GitHub仓库地址
3. **完成**：自动完成所有Git操作

### 方法2：手动部署

#### 步骤1：初始化Git仓库

打开命令行（CMD或PowerShell），进入项目目录：

```bash
cd dating-app
git init
```

#### 步骤2：添加所有文件

```bash
git add .
```

#### 步骤3：提交更改

```bash
git commit -m "🎉 初始提交：星辰社交友平台 v2.0"
```

#### 步骤4：创建GitHub仓库

1. 访问 [GitHub](https://github.com)
2. 点击右上角 `+` → `New repository`
3. 填写信息：
   - Repository name: `xinchenshe-dating-app`（或您喜欢的名字）
   - Description: `🌟 星辰社 - 现代化交友社交平台`
   - 可见性: `Public`（公开）或 `Private`（私有）
4. **不要**勾选 `Initialize this repository with a README`
5. 点击 `Create repository`

#### 步骤5：关联远程仓库

复制GitHub显示的仓库地址，然后执行：

```bash
git remote add origin https://github.com/your-username/xinchenshe-dating-app.git
```

#### 步骤6：推送到GitHub

```bash
git branch -M main
git push -u origin main
```

## 🔐 使用Personal Access Token（推荐）

如果推送时要求输入密码：

1. 访问 [GitHub Settings → Developer settings → Personal access tokens](https://github.com/settings/tokens)
2. 点击 `Generate new token` → `Generate new token (classic)`
3. 设置：
   - Note: `星辰社项目访问`
   - Expiration: `No expiration`或选择期限
   - 勾选: `repo` (所有选项)
4. 点击 `Generate token`
5. **复制token**（只显示一次！）
6. 推送时使用token作为密码：
   ```bash
   Username: your-github-username
   Password: ghp_xxxxxxxxxxxx（您的token）
   ```

## 📝 后续更新

### 提交新更改

```bash
# 查看更改
git status

# 添加所有更改
git add .

# 提交
git commit -m "✨ 添加新功能：XXX"

# 推送
git push
```

### 常用提交消息前缀

- `✨` 新功能：`git commit -m "✨ 添加动态广场功能"`
- `🐛` Bug修复：`git commit -m "🐛 修复登录闪退问题"`
- `📝` 文档：`git commit -m "📝 更新README"`
- `🎨` UI改进：`git commit -m "🎨 优化卡片动画效果"`
- `⚡️` 性能优化：`git commit -m "⚡️ 优化数据库查询"`
- `🔒` 安全：`git commit -m "🔒 增强密码加密"`
- `♻️` 重构：`git commit -m "♻️ 重构用户匹配逻辑"`

## 🌲 分支管理

### 创建功能分支

```bash
# 创建并切换到新分支
git checkout -b feature/new-feature

# 开发完成后合并到main
git checkout main
git merge feature/new-feature

# 删除分支
git branch -d feature/new-feature
```

### 推荐分支策略

- `main` - 主分支（稳定版本）
- `dev` - 开发分支（最新开发代码）
- `feature/xxx` - 功能分支
- `hotfix/xxx` - 紧急修复分支

## 🔄 同步远程仓库

### 拉取最新代码

```bash
git pull origin main
```

### 克隆到新机器

```bash
git clone https://github.com/your-username/xinchenshe-dating-app.git
cd xinchenshe-dating-app
npm install
cp .env.example .env
# 编辑.env配置数据库
node server.js
```

## ⚠️ 注意事项

### 1. 敏感信息保护

`.gitignore` 已配置忽略：
- ✅ `.env` - 环境变量（含数据库密码）
- ✅ `node_modules/` - 依赖包
- ✅ `uploads/` - 用户上传的文件

**请确认这些文件不会被提交！**

检查方法：
```bash
git status
```
如果看到 `.env` 或 `uploads/`，说明配置有问题。

### 2. 首次推送如遇到问题

**问题1：rejected (non-fast-forward)**
```bash
# 强制推送（仅首次使用）
git push -f origin main
```

**问题2：refused to merge unrelated histories**
```bash
git pull origin main --allow-unrelated-histories
git push origin main
```

### 3. 配置Git用户信息

首次使用Git需要配置：
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

## 📊 项目统计

查看项目统计信息：

```bash
# 查看提交历史
git log --oneline --graph

# 查看代码统计
git ls-files | xargs wc -l
```

## 🎯 GitHub Actions（可选）

可以添加自动化CI/CD流程：

创建 `.github/workflows/test.yml`：
```yaml
name: Test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '14'
      - run: npm install
      - run: npm test
```

## 📱 发布Release

1. 打上版本标签：
```bash
git tag -a v2.0.0 -m "版本 2.0.0 - 单点登录功能"
git push origin v2.0.0
```

2. 在GitHub创建Release：
   - 访问仓库的 `Releases` 页面
   - 点击 `Create a new release`
   - 选择标签 `v2.0.0`
   - 填写Release说明
   - 发布

## 🆘 常见问题

### Q: 如何撤销上次提交？
```bash
# 保留更改
git reset --soft HEAD~1

# 不保留更改
git reset --hard HEAD~1
```

### Q: 如何查看远程仓库地址？
```bash
git remote -v
```

### Q: 如何更改远程仓库地址？
```bash
git remote set-url origin https://github.com/new-username/new-repo.git
```

### Q: 推送失败怎么办？
1. 检查网络连接
2. 确认GitHub账号权限
3. 使用Personal Access Token
4. 查看错误信息详情

## 📚 更多资源

- [Git官方文档](https://git-scm.com/doc)
- [GitHub Docs](https://docs.github.com)
- [Pro Git Book（中文版）](https://git-scm.com/book/zh/v2)

---

**部署成功后，记得在README.md中更新GitHub仓库链接！** 🎉