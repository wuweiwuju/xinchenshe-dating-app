@echo off
chcp 65001 >nul
title 交友软件一键安装程序
color 0A

echo ================================================
echo           交友软件一键安装程序
echo ================================================
echo.

:: 检查Node.js是否已安装
echo [1/5] 检查Node.js环境...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到Node.js！
    echo.
    echo 请先安装Node.js: https://nodejs.org/
    echo 推荐安装LTS版本
    pause
    exit /b 1
)
echo ✅ Node.js已安装
node --version
echo.

:: 检查MySQL是否已安装
echo [2/5] 检查MySQL环境...
mysql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  未检测到MySQL命令行工具
    echo 请确保MySQL已安装并添加到系统PATH
    echo.
    echo 如果MySQL已安装但未加入PATH，可以继续安装
    echo （稍后需要手动配置数据库连接）
    echo.
    set /p continue="是否继续安装？(Y/N): "
    if /i not "%continue%"=="Y" exit /b 1
) else (
    echo ✅ MySQL已安装
    mysql --version
)
echo.

:: 安装依赖
echo [3/5] 安装项目依赖...
echo 这可能需要几分钟时间，请耐心等待...
call npm install
if %errorlevel% neq 0 (
    echo ❌ 依赖安装失败！
    pause
    exit /b 1
)
echo ✅ 依赖安装成功
echo.

:: 创建.env配置文件
echo [4/5] 配置数据库连接...
if not exist .env (
    echo 正在创建配置文件...
    (
        echo # 数据库配置
        echo DB_HOST=localhost
        echo DB_PORT=3306
        echo DB_USER=root
        echo DB_PASSWORD=your_password_here
        echo DB_NAME=dating_app
        echo.
        echo # 服务器配置
        echo PORT=3000
        echo.
        echo # JWT密钥（请修改为随机字符串）
        echo JWT_SECRET=your-secret-key-change-this-in-production
    ) > .env
    echo ✅ 配置文件已创建：.env
    echo.
    echo ⚠️  重要：请编辑 .env 文件，修改数据库密码和JWT密钥！
    echo.
) else (
    echo ✅ 配置文件已存在
)
echo.

:: 初始化数据库
echo [5/5] 初始化数据库...
echo.
set /p init_db="是否现在初始化数据库？(Y/N): "
if /i "%init_db%"=="Y" (
    echo 正在初始化数据库表...
    node init-database.js
    if %errorlevel% neq 0 (
        echo ⚠️  数据库初始化失败
        echo 请检查.env文件中的数据库配置是否正确
        echo.
    ) else (
        echo ✅ 数据库初始化成功
        echo.
        echo 正在创建AI机器人...
        node add-ai-bots.js
        echo.
    )
) else (
    echo ⏭️  跳过数据库初始化
    echo 稍后可手动运行: node init-database.js
    echo.
)

echo ================================================
echo           安装完成！
echo ================================================
echo.
echo 📝 下一步操作：
echo 1. 编辑 .env 文件，设置数据库密码
echo 2. 如果跳过了数据库初始化，请运行: node init-database.js
echo 3. 启动服务器：
echo    - 方式1: 运行 启动服务器.bat
echo    - 方式2: 运行 npm start
echo.
echo 🌐 访问地址：http://localhost:3000
echo.
echo 💡 提示：首次使用需要注册账号
echo.
pause