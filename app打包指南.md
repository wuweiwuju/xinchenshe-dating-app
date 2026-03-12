# 星辰社 - Android/iOS 打包指南

本指南将帮助您将星辰社Web应用打包成可在Android和iOS设备上安装的原生应用。

## 📋 目录

- [准备工作](#准备工作)
- [方案一：使用Capacitor打包（推荐）](#方案一使用capacitor打包推荐)
- [方案二：使用PWA安装](#方案二使用pwa安装)
- [方案三：使用在线打包服务](#方案三使用在线打包服务)

---

## 准备工作

### 1. 确保服务器运行
```bash
# 确保Node.js服务器正在运行
node server.js
```

### 2. 准备应用图标
- 已有图标位置：`/icon-*.png` (多个尺寸)
- 主图标：`icon-512x512.png`

---

## 方案一：使用Capacitor打包（推荐）

Capacitor是Ionic团队开发的现代化混合应用框架，可将Web应用打包成原生应用。

### 第一步：安装Capacitor

```bash
# 在dating-app目录下执行
npm install @capacitor/core @capacitor/cli
npm install @capacitor/android @capacitor/ios

# 初始化Capacitor（已创建capacitor.config.json）
npx cap init
```

### 第二步：创建公共目录结构

```bash
# 创建public目录并复制文件
mkdir public
copy index.html public\
copy login.html public\
copy styles.css public\
copy app-mysql.js public\
copy manifest.json public\
xcopy /E /I uploads public\uploads
xcopy /E /I icon-*.png public\
```

或使用提供的批处理脚本：
```bash
.\准备打包.bat
```

### 第三步：添加平台

#### Android平台
```bash
# 添加Android平台
npx cap add android

# 同步Web资源到Android
npx cap sync android

# 打开Android Studio进行构建
npx cap open android
```

**在Android Studio中：**
1. 等待Gradle构建完成
2. 点击 `Build` → `Build Bundle(s) / APK(s)` → `Build APK(s)`
3. APK文件生成位置：`android/app/build/outputs/apk/debug/app-debug.apk`

#### iOS平台（需要Mac电脑）
```bash
# 添加iOS平台
npx cap add ios

# 同步Web资源到iOS
npx cap sync ios

# 打开Xcode进行构建
npx cap open ios
```

**在Xcode中：**
1. 选择目标设备或模拟器
2. 点击 `Product` → `Archive`
3. 导出IPA文件用于分发

### 第四步：配置服务器地址

由于这是一个需要连接后端服务器的应用，您需要修改应用中的服务器地址：

**方案A：使用公网服务器（推荐）**

1. 将服务器部署到云服务器（阿里云、腾讯云等）
2. 修改 `public/app-mysql.js` 中的API地址：
```javascript
// 将localhost替换为您的服务器IP或域名
const API_BASE_URL = 'http://your-server-ip:3000';
const socket = io('http://your-server-ip:3000');
```

**方案B：使用ngrok临时公网地址**
```bash
# 已在运行ngrok
# 复制ngrok提供的公网地址，如：https://xxxx.ngrok.io
# 修改app-mysql.js中的地址
```

---

## 方案二：使用PWA安装（最简单）

Progressive Web App方式，无需打包，直接在浏览器中添加到主屏幕。

### Android设备

1. 使用Chrome浏览器访问应用
2. 点击地址栏右侧的"添加到主屏幕"图标
3. 确认安装
4. 应用图标将出现在桌面

### iOS设备

1. 使用Safari浏览器访问应用
2. 点击底部的"分享"按钮
3. 选择"添加到主屏幕"
4. 点击"添加"

**优点：**
- 无需打包编译
- 即时更新
- 安装简单

**缺点：**
- 需要联网访问
- 部分原生功能受限

---

## 方案三：使用在线打包服务

如果不想配置开发环境，可以使用在线打包服务。

### Cordova PhoneGap Build

1. 访问 https://build.phonegap.com/
2. 注册账号
3. 上传项目文件
4. 配置config.xml
5. 点击构建
6. 下载APK/IPA

### AppGyver / Ionic Appflow

1. 注册账号
2. 上传Web应用
3. 配置打包参数
4. 在线构建
5. 下载安装包

---

## 🔧 常见问题

### Q1: Android APK安装时提示"不安全"？
**A:** 这是因为APK未经Google Play签名。解决方案：
1. 在手机设置中允许"未知来源应用安装"
2. 或者为APK签名后发布到应用商店

### Q2: iOS无法安装？
**A:** iOS应用需要：
1. 苹果开发者账号（$99/年）
2. 应用签名证书
3. 通过App Store或企业分发

### Q3: 应用无法连接服务器？
**A:** 检查：
1. 服务器是否在运行
2. 手机能否访问服务器地址
3. 防火墙设置
4. API地址配置是否正确

### Q4: 如何更新应用？
**A:** 
- PWA方式：刷新浏览器即可
- 原生应用：需要重新打包并安装

---

## 📱 发布到应用商店

### Google Play Store（Android）

1. **注册开发者账号**
   - 费用：$25一次性
   - 地址：https://play.google.com/console

2. **准备材料**
   - 应用签名密钥
   - 应用图标、截图
   - 应用描述、隐私政策

3. **创建应用**
   - 上传APK或AAB文件
   - 填写应用信息
   - 提交审核

### Apple App Store（iOS）

1. **注册开发者账号**
   - 费用：$99/年
   - 地址：https://developer.apple.com/

2. **准备材料**
   - 应用签名证书
   - 应用图标、截图
   - 应用描述、隐私政策

3. **使用App Store Connect**
   - 上传IPA文件
   - 填写应用信息
   - 提交审核

---

## 🚀 推荐方案

**对于快速体验：**
→ 使用 PWA方式（方案二），无需打包

**对于正式发布：**
→ 使用 Capacitor打包（方案一），功能完整

**对于没有开发环境：**
→ 使用在线打包服务（方案三）

---

## 📞 技术支持

如有问题，请检查：
1. Node.js版本：v14或更高
2. Android Studio版本：最新稳定版
3. Xcode版本：最新稳定版（仅Mac）

## 🔗 相关文档

- Capacitor官方文档：https://capacitorjs.com/
- Android开发文档：https://developer.android.com/
- iOS开发文档：https://developer.apple.com/
- PWA文档：https://web.dev/progressive-web-apps/

---

**注意：** 本应用目前为本地开发版本，打包为原生应用后需要确保后端服务器可通过公网访问。建议将服务器部署到云服务器（阿里云、腾讯云、AWS等）。