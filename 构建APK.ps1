# 星辰社 - Android APK构建脚本
# 使用方法：右键点击此文件，选择"使用PowerShell运行"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  星辰社 - Android APK 构建工具" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 切换到脚本目录
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptPath

Write-Host "工作目录: $scriptPath" -ForegroundColor Green
Write-Host ""

# 检查Android目录
if (-not (Test-Path "android")) {
    Write-Host "错误: android 目录不存在" -ForegroundColor Red
    Read-Host "按回车键退出"
    exit 1
}

# 设置Java环境变量（使用JDK 17）
$javaHome = "C:\Program Files\Java\jdk-17"
if (Test-Path $javaHome) {
    $env:JAVA_HOME = $javaHome
    $env:PATH = "$javaHome\bin;$env:PATH"
    Write-Host "✓ 设置 JAVA_HOME: $javaHome" -ForegroundColor Green
} else {
    Write-Host "警告: 未找到 JDK 17，尝试使用系统默认 Java" -ForegroundColor Yellow
}

# 显示Java版本
try {
    $javaVersion = java -version 2>&1 | Select-Object -First 1
    Write-Host "✓ Java 版本: $javaVersion" -ForegroundColor Green
} catch {
    Write-Host "错误: 无法找到 Java" -ForegroundColor Red
    Write-Host "请安装 JDK 17 或更高版本" -ForegroundColor Yellow
    Read-Host "按回车键退出"
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "开始构建 APK..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 进入android目录
Set-Location android

# 执行构建
Write-Host "正在执行: gradlew.bat assembleDebug" -ForegroundColor Yellow
Write-Host ""

& .\gradlew.bat assembleDebug

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  ✓ APK 构建成功！" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    
    $apkPath = "app\build\outputs\apk\debug\app-debug.apk"
    if (Test-Path $apkPath) {
        $apkFullPath = Resolve-Path $apkPath
        $apkSize = (Get-Item $apkPath).Length / 1MB
        
        Write-Host "APK 文件位置:" -ForegroundColor Cyan
        Write-Host "  $apkFullPath" -ForegroundColor White
        Write-Host ""
        Write-Host "APK 文件大小: $([math]::Round($apkSize, 2)) MB" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "下一步操作:" -ForegroundColor Yellow
        Write-Host "  1. 在MuMu模拟器中卸载旧版本APK" -ForegroundColor White
        Write-Host "  2. 将新APK拖入MuMu模拟器或使用'安装APK'按钮" -ForegroundColor White
        Write-Host "  3. 启动应用测试新图标" -ForegroundColor White
    }
} else {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "  ✗ APK 构建失败" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "可能的解决方案:" -ForegroundColor Yellow
    Write-Host "  1. 检查 Java 版本是否为 17" -ForegroundColor White
    Write-Host "  2. 在 Android Studio 中打开项目并构建" -ForegroundColor White
    Write-Host "  3. 运行: gradlew clean 然后重试" -ForegroundColor White
}

Write-Host ""
Read-Host "按回车键退出"