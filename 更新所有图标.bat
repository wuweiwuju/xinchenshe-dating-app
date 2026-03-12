@echo off
chcp 65001 >nul
echo ================================================
echo 正在更新所有Android图标文件...
echo ================================================
echo.

REM 更新mdpi (48x48)
echo [1/5] 更新 mipmap-mdpi...
copy /Y android\app\src\main\res\mipmap-mdpi\ic_launcher.png android\app\src\main\res\mipmap-mdpi\ic_launcher_round.png
copy /Y android\app\src\main\res\mipmap-mdpi\ic_launcher.png android\app\src\main\res\mipmap-mdpi\ic_launcher_foreground.png

REM 更新hdpi (72x72)
echo [2/5] 更新 mipmap-hdpi...
copy /Y android\app\src\main\res\mipmap-hdpi\ic_launcher.png android\app\src\main\res\mipmap-hdpi\ic_launcher_round.png
copy /Y android\app\src\main\res\mipmap-hdpi\ic_launcher.png android\app\src\main\res\mipmap-hdpi\ic_launcher_foreground.png

REM 更新xhdpi (96x96)
echo [3/5] 更新 mipmap-xhdpi...
copy /Y android\app\src\main\res\mipmap-xhdpi\ic_launcher.png android\app\src\main\res\mipmap-xhdpi\ic_launcher_round.png
copy /Y android\app\src\main\res\mipmap-xhdpi\ic_launcher.png android\app\src\main\res\mipmap-xhdpi\ic_launcher_foreground.png

REM 更新xxhdpi (144x144)
echo [4/5] 更新 mipmap-xxhdpi...
copy /Y android\app\src\main\res\mipmap-xxhdpi\ic_launcher.png android\app\src\main\res\mipmap-xxhdpi\ic_launcher_round.png
copy /Y android\app\src\main\res\mipmap-xxhdpi\ic_launcher.png android\app\src\main\res\mipmap-xxhdpi\ic_launcher_foreground.png

REM 更新xxxhdpi (192x192)
echo [5/5] 更新 mipmap-xxxhdpi...
copy /Y android\app\src\main\res\mipmap-xxxhdpi\ic_launcher.png android\app\src\main\res\mipmap-xxxhdpi\ic_launcher_round.png
copy /Y android\app\src\main\res\mipmap-xxxhdpi\ic_launcher.png android\app\src\main\res\mipmap-xxxhdpi\ic_launcher_foreground.png

echo.
echo ================================================
echo ✓ 所有图标文件更新完成！
echo ================================================
echo.
echo 接下来请：
echo 1. 打开Android Studio
echo 2. Build - Clean Project
echo 3. Build - Build APK(s)
echo 4. 卸载旧APK后重新安装
echo.
pause