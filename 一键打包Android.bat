@echo off
chcp 65001 >nul
echo ========================================
echo    星辰社 - Android一键打包工具
echo ========================================
echo.

echo 检查环境...
echo.

REM 检查Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 未安装Node.js
    echo 请从 https://nodejs.org/ 下载安装
    pause
    exit /b 1
)
echo ✅ Node.js已安装

REM 检查npm
npm --version >nul 2>&1
if errorlevel 1 (
    echo ❌ npm不可用
    pause
    exit /b 1
)
echo ✅ npm可用

echo.
echo ========================================
echo 第一步：准备打包文件
echo ========================================
call 准备打包.bat
if errorlevel 1 (
    echo ❌ 准备失败
    pause
    exit /b 1
)

echo.
echo ========================================
echo 第二步：安装Capacitor依赖
echo ========================================
echo 这可能需要几分钟...
call npm install --save @capacitor/core @capacitor/cli
call npm install --save @capacitor/android

echo.
echo ========================================
echo 第三步：初始化Capacitor
echo ========================================
if not exist node_modules\@capacitor (
    echo ❌ Capacitor安装失败
    pause
    exit /b 1
)

REM 初始化（如果还没初始化）
if not exist capacitor.config.json (
    call npx cap init "星辰社" "com.xinchenshe.dating" --web-dir=public
)

echo.
echo ========================================
echo 第四步：添加Android平台
echo ========================================
if not exist android (
    call npx cap add android
    if errorlevel 1 (
        echo ❌ Android平台添加失败
        echo 可能需要安装Android Studio
        pause
        exit /b 1
    )
)

echo.
echo ========================================
echo 第五步：同步资源到Android
echo ========================================
call npx cap sync android
if errorlevel 1 (
    echo ❌ 资源同步失败
    pause
    exit /b 1
)

echo.
echo ========================================
echo ✅ Android项目准备完成！
echo ========================================
echo.
echo 接下来有两种方式构建APK：
echo.
echo 方式一：使用Android Studio（推荐）
echo   1. 运行命令：npx cap open android
echo   2. 在Android Studio中点击：Build → Build Bundle/APK → Build APK
echo   3. APK位置：android\app\build\outputs\apk\debug\app-debug.apk
echo.
echo 方式二：使用命令行（需要配置环境）
echo   1. 进入android目录：cd android
echo   2. 构建APK：gradlew assembleDebug
echo   3. APK位置：app\build\outputs\apk\debug\app-debug.apk
echo.
echo 现在打开Android Studio？(Y/N)
set /p choice=输入选择：

if /i "%choice%"=="Y" (
    echo 正在打开Android Studio...
    call npx cap open android
) else (
    echo.
    echo 您可以稍后手动运行：npx cap open android
)

echo.
echo ========================================
echo 重要提示：
echo ========================================
echo 1. 打包后的APK需要修改服务器地址
echo 2. 将app-mysql.js中的localhost改为公网IP
echo 3. 建议部署服务器到云服务器（阿里云、腾讯云）
echo 4. 详细说明请查看：app打包指南.md
echo ========================================
pause