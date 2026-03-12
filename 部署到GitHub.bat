@echo off
chcp 65001 >nul
echo ==========================================
echo   🌟 星辰社 - GitHub自动部署脚本
echo ==========================================
echo.

REM 检查Git是否安装
where git >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误：未检测到Git
    echo.
    echo 请先安装Git：https://git-scm.com/downloads
    pause
    exit /b 1
)

echo ✅ Git已安装
echo.

REM 初始化Git仓库（如果尚未初始化）
if not exist .git (
    echo 📦 初始化Git仓库...
    git init
    echo ✅ Git仓库初始化完成
    echo.
) else (
    echo ✅ Git仓库已存在
    echo.
)

REM 配置Git用户信息（如果尚未配置）
git config user.name >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo 📝 配置Git用户信息...
    set /p GIT_NAME="请输入您的姓名: "
    set /p GIT_EMAIL="请输入您的邮箱: "
    git config --global user.name "%GIT_NAME%"
    git config --global user.email "%GIT_EMAIL%"
    echo ✅ 用户信息配置完成
    echo.
)

REM 检查是否有远程仓库
git remote get-url origin >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo 🔗 添加远程仓库...
    echo.
    echo 请输入GitHub仓库地址（例如：https://github.com/username/repo.git）
    set /p REPO_URL="仓库地址: "
    git remote add origin %REPO_URL%
    echo ✅ 远程仓库已添加
    echo.
) else (
    echo ✅ 远程仓库已配置
    for /f "tokens=*" %%i in ('git remote get-url origin') do set REPO_URL=%%i
    echo    仓库地址: %REPO_URL%
    echo.
)

REM 添加所有文件
echo 📂 添加项目文件...
git add .
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 添加文件失败
    pause
    exit /b 1
)
echo ✅ 文件已添加
echo.

REM 提交更改
echo 💾 提交更改...
set COMMIT_MSG=🎉 部署星辰社交友平台到GitHub
git commit -m "%COMMIT_MSG%"
if %ERRORLEVEL% NEQ 0 (
    echo ⚠️ 没有新的更改需要提交，或提交失败
    echo.
)
echo.

REM 设置主分支为main
echo 🌿 设置主分支...
git branch -M main
echo.

REM 推送到GitHub
echo 🚀 推送到GitHub...
echo.
echo 注意：如果提示输入用户名和密码
echo   - 用户名：您的GitHub用户名
echo   - 密码：使用Personal Access Token（不是GitHub密码）
echo.
echo 如何获取Token：
echo   1. 访问 https://github.com/settings/tokens
echo   2. 点击 Generate new token (classic)
echo   3. 勾选 repo 权限
echo   4. 复制生成的token
echo.
pause

git push -u origin main
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ❌ 推送失败
    echo.
    echo 常见问题解决：
    echo   1. 确认GitHub仓库地址正确
    echo   2. 使用Personal Access Token作为密码
    echo   3. 检查网络连接
    echo   4. 如果是首次推送且仓库已有内容，尝试：
    echo      git pull origin main --allow-unrelated-histories
    echo      git push -u origin main
    echo.
    pause
    exit /b 1
)

echo.
echo ==========================================
echo   ✅ 部署成功！
echo ==========================================
echo.
echo 🎉 项目已成功推送到GitHub
echo 📍 仓库地址: %REPO_URL%
echo.
echo 下一步：
echo   1. 访问GitHub查看您的项目
echo   2. 在README.md中添加仓库链接
echo   3. 创建Release版本（可选）
echo.
pause