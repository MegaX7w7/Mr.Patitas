@echo off
setlocal
chcp 65001 >nul

echo ========================================================
echo   Mr. Patitas - Generar paquete offline (entrega/)
echo ========================================================
echo.

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm no esta instalado o no figura en el PATH.
    pause
    exit /b 1
)

set "FRONTEND_DIR=%~dp0..\frontend"

call npm --prefix "%FRONTEND_DIR%" run build:offline
if errorlevel 1 (
    echo [ERROR] Fallo la compilacion del paquete offline.
    pause
    exit /b 1
)

echo.
echo Paquete offline actualizado en entrega\MrPatitas.html.
echo Puede abrirlo con entrega\iniciar_mr_patitas.bat (sin Node.js ni Internet).
endlocal
exit /b 0
