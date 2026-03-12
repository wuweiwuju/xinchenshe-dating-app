@echo off
chcp 65001 >nul
echo ==========================================
echo   📤 更新代码到GitHub
echo ==========================================
echo.

REM 检查是否有更改
git status

echo.
echo 📝 请输入本次更新的说明（例如：修复了XXX bug）
set /p COMMIT_MSG="更新说明: "

if "%COMMIT_MSG%"=="" (
    echo ❌ 更新说明不能为空
    pause
    exit /b 1
)

echo.
echo 📦 添加所有更改的文件...
git add .

echo.
echo 💾 提交更改...
git commit -m "%COMMIT_MSG%"

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ⚠️  没有新的更改需要提交
    pause
    exit /b 0
)

echo.
echo 🚀 推送到GitHub...
git push

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ==========================================
    echo   ✅ 更新成功！
    echo ==========================================
    echo.
    echo 🎉 代码已成功推送到GitHub
    echo 📍 查看更新: https://github.com/wuweiwuju/xinchenshe-dating-app
    echo.
) else (
    echo.
    echo ==========================================
    echo   ❌ 推送失败
    echo ==========================================
    echo.
    echo 可能需要输入认证信息：
    echo   Username: wuweiwuju
    echo   Password: 粘贴您的Token
    echo.
    echo 或者检查网络连接
    echo.
)

pause