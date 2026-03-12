@echo off
chcp 65001 >nul
title 交友软件服务器
color 0B

echo ================================================
echo           交友软件服务器
echo ================================================
echo.

:: 检查Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到Node.js！请先安装Node.js
    pause
    exit /b 1
)

:: 检查node_modules
if not exist node_modules (
    echo ⚠️  检测到依赖未安装
    echo 正在自动安装依赖...
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败！
        pause
        exit /b 1
    )
    echo.
)

:: 检查配置文件
if not exist .env (
    echo ❌ 配置文件不存在！
    echo 请先运行"一键安装.bat"进行初始化
    pause
    exit /b 1
)

echo 🚀 正在启动服务器...
echo.
echo 📝 提示：
echo    - 访问地址：http://localhost:3000
echo    - 按 Ctrl+C 停止服务器
echo.
echo ================================================
echo.

:: 启动服务器
npm start