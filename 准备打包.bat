@echo off
chcp 65001 >nul
echo ========================================
echo    星辰社 - 应用打包准备工具
echo ========================================
echo.

echo [1/5] 检查Node.js环境...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 未检测到Node.js，请先安装Node.js
    pause
    exit /b 1
)
echo ✅ Node.js环境正常

echo.
echo [2/5] 创建public目录结构...
if not exist public mkdir public
if not exist public\uploads mkdir public\uploads

echo.
echo [3/5] 复制Web应用文件...
copy /Y index.html public\ >nul
copy /Y login.html public\ >nul
copy /Y styles.css public\ >nul
copy /Y app-mysql.js public\ >nul
copy /Y manifest.json public\ >nul

echo.
echo [4/5] 复制图标文件...
copy /Y icon-*.png public\ >nul

echo.
echo [5/5] 复制上传文件...
if exist uploads\*.* (
    xcopy /E /I /Y uploads\*.* public\uploads\ >nul
)

echo.
echo ========================================
echo ✅ 准备工作完成！
echo ========================================
echo.
echo 接下来的步骤：
echo.
echo 方案一：Capacitor原生打包
echo   1. 安装依赖：npm install @capacitor/core @capacitor/cli @capacitor/android
echo   2. 添加平台：npx cap add android
echo   3. 同步资源：npx cap sync android
echo   4. 打开IDE：npx cap open android
echo.
echo 方案二：PWA直接安装（推荐）
echo   1. 启动服务器：node server.js
echo   2. 手机浏览器访问服务器地址
echo   3. 点击"添加到主屏幕"
echo.
echo 详细说明请查看：app打包指南.md
echo ========================================
pause