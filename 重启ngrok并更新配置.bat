@echo off
chcp 65001 >nul
echo ========================================
echo    星辰社 - ngrok 重启与配置更新工具
echo ========================================
echo.

REM 停止旧的ngrok进程
echo [1/6] 停止旧的ngrok进程...
taskkill /F /IM ngrok.exe 2>nul
timeout /t 2 /nobreak >nul

REM 启动新的ngrok
echo [2/6] 启动新的ngrok...
start "ngrok" cmd /c "ngrok http 3000 --authtoken=3AVddrwYtb8nb6Yyos3zvA2pyh8_7ChMNgmHV9iAgBspAFqM8"

echo [3/6] 等待ngrok启动（10秒）...
timeout /t 10 /nobreak >nul

REM 获取新的URL
echo [4/6] 获取新的ngrok URL...
curl -s http://localhost:4040/api/tunnels > temp_ngrok.json 2>nul

REM 提取URL
for /f "tokens=2 delims=:" %%a in ('findstr /C:"public_url" temp_ngrok.json ^| findstr /C:"https"') do (
    set "URL=%%a"
    goto :found
)

:found
REM 清理URL格式
set URL=%URL:"=%
set URL=%URL:,=%
set URL=%URL: =%

if "%URL%"=="" (
    echo.
    echo ❌ 无法自动获取ngrok URL
    echo.
    echo 请手动操作：
    echo 1. 打开浏览器访问: http://localhost:4040
    echo 2. 复制显示的HTTPS地址
    echo 3. 运行: 配置服务器地址.bat
    echo 4. 粘贴URL并更新配置
    echo.
    del temp_ngrok.json 2>nul
    pause
    exit /b 1
)

echo.
echo ========================================
echo ✓ 新的ngrok URL获取成功！
echo ========================================
echo.
echo 新地址: %URL%
echo.

REM 清理临时文件
del temp_ngrok.json 2>nul

echo [5/6] 更新 capacitor.config.json...

REM 备份原配置
copy capacitor.config.json capacitor.config.json.backup >nul 2>&1

REM 使用PowerShell更新JSON配置
powershell -Command ^
  "$json = Get-Content 'capacitor.config.json' -Raw | ConvertFrom-Json; ^
   $json.server.url = '%URL%'; ^
   $json | ConvertTo-Json -Depth 10 | Set-Content 'capacitor.config.json'"

if %errorlevel% neq 0 (
    echo ❌ 配置更新失败
    echo 请手动更新 capacitor.config.json 文件
    pause
    exit /b 1
)

echo ✓ capacitor.config.json 已更新

echo.
echo [6/6] 更新 public/app-mysql.js...

REM 使用PowerShell更新JavaScript文件
powershell -Command ^
  "(Get-Content 'public\app-mysql.js') -replace 'const SERVER_URL = ''https://[^'']*''', 'const SERVER_URL = ''%URL%''' | Set-Content 'public\app-mysql.js'"

if %errorlevel% neq 0 (
    echo ❌ JavaScript配置更新失败
    pause
    exit /b 1
)

echo ✓ public/app-mysql.js 已更新

echo.
echo ========================================
echo ✅ 配置更新完成！
echo ========================================
echo.
echo 新的服务器地址: %URL%
echo.
echo 📱 下一步操作：
echo.
echo 1. 重新同步Capacitor资源：
echo    npx cap sync
echo.
echo 2. 重新构建APK：
echo    - 运行 构建APK.ps1
echo    或在Android Studio中重新构建
echo.
echo 3. 安装到手机测试
echo.
echo 💡 提示：
echo    - 配置备份保存在: capacitor.config.json.backup
echo    - ngrok控制台: http://localhost:4040
echo    - 服务器必须保持运行（端口3000）
echo.
pause