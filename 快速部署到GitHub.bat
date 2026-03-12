@echo off
chcp 65001 >nul
echo ==========================================
echo   🚀 星辰社 - 快速部署到GitHub
echo ==========================================
echo.
echo 用户名: wuweiwuju
echo 仓库地址: https://github.com/wuweiwuju/xinchenshe-dating-app
echo.
echo ⚠️ 重要提示：
echo    1. 请先访问 https://github.com/new 创建仓库
echo    2. 仓库名：xinchenshe-dating-app
echo    3. 不要勾选 "Add a README file"
echo.
pause

echo.
echo 📦 配置远程仓库...
git remote remove origin 2>nul
git remote add origin https://github.com/wuweiwuju/xinchenshe-dating-app.git

echo.
echo 🌿 设置主分支...
git branch -M main

echo.
echo 🚀 开始推送到GitHub...
echo.
echo 推送时需要输入：
echo   Username: wuweiwuju
echo   Password: 粘贴您的Token（github_pat_11ALWY3XI001E3T5agRzGB_...）
echo.
pause

git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ==========================================
    echo   ✅ 推送成功！
    echo ==========================================
    echo.
    echo 🎉 项目已成功上传到GitHub
    echo 📍 访问地址: https://github.com/wuweiwuju/xinchenshe-dating-app
    echo.
) else (
    echo.
    echo ==========================================
    echo   ❌ 推送失败
    echo ==========================================
    echo.
    echo 可能的原因：
    echo   1. 仓库尚未创建，请访问 https://github.com/new
    echo   2. Token错误或已过期
    echo   3. 网络连接问题
    echo.
    echo 手动推送命令：
    echo   git push -u origin main
    echo.
)

pause