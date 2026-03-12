@echo off
chcp 65001 >nul
echo ========================================
echo    星辰社 - 服务器地址配置工具
echo ========================================
echo.
echo 此工具将帮助您配置应用连接的服务器地址
echo.
echo 当前需要配置的文件：
echo   - public\app-mysql.js
echo   - app-mysql.js
echo.

REM 获取用户输入
echo 请选择服务器类型：
echo   1. 本地服务器（localhost）
echo   2. 局域网服务器（本机IP）
echo   3. 公网服务器（云服务器或ngrok）
echo.
set /p server_type=请输入选择 (1/2/3): 

if "%server_type%"=="1" (
    set server_url=http://localhost:3000
    echo 已选择：本地服务器
) else if "%server_type%"=="2" (
    echo.
    echo 正在获取本机IP地址...
    for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
        set local_ip=%%a
        goto :got_ip
    )
    :got_ip
    set local_ip=%local_ip:~1%
    echo 检测到IP地址：%local_ip%
    echo.
    set /p confirm=使用此IP？(Y/N): 
    if /i "%confirm%"=="Y" (
        set server_url=http://%local_ip%:3000
    ) else (
        set /p custom_ip=请输入服务器IP地址: 
        set server_url=http://%custom_ip%:3000
    )
) else if "%server_type%"=="3" (
    echo.
    set /p custom_url=请输入完整服务器地址 (如 https://xxxx.ngrok.io): 
    set server_url=%custom_url%
) else (
    echo ❌ 无效选择
    pause
    exit /b 1
)

echo.
echo ========================================
echo 将配置服务器地址为：%server_url%
echo ========================================
echo.
set /p final_confirm=确认修改？(Y/N): 

if /i not "%final_confirm%"=="Y" (
    echo 已取消
    pause
    exit /b 0
)

echo.
echo 正在修改配置文件...

REM 修改app-mysql.js
if exist app-mysql.js (
    powershell -Command "(Get-Content app-mysql.js) -replace 'http://localhost:3000', '%server_url%' | Set-Content app-mysql.js"
    echo ✅ 已修改 app-mysql.js
)

REM 修改public/app-mysql.js
if exist public\app-mysql.js (
    powershell -Command "(Get-Content public\app-mysql.js) -replace 'http://localhost:3000', '%server_url%' | Set-Content public\app-mysql.js"
    echo ✅ 已修改 public\app-mysql.js
)

echo.
echo ========================================
echo ✅ 配置完成！
echo ========================================
echo.
echo 服务器地址已设置为：%server_url%
echo.
echo 接下来的步骤：
echo   1. 如果已经打包，需要重新打包应用
echo   2. 运行：npx cap sync android （同步更改）
echo   3. 重新构建APK
echo.
echo ⚠️  重要提示：
echo   - 确保服务器在 %server_url% 上运行
echo   - 手机需要能访问此地址
echo   - 局域网IP只能在同一WiFi下访问
echo   - 公网地址可以在任何地方访问
echo ========================================
pause