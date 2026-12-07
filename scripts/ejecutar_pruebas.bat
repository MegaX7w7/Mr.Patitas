@echo off
setlocal
chcp 65001 >nul

echo ========================================================
echo   Mr. Patitas - Ejecucion de pruebas y validacion local
echo ========================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js no esta instalado o no figura en el PATH.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm no esta instalado o no figura en el PATH.
    pause
    exit /b 1
)

set "FRONTEND_DIR=%~dp0..\frontend"

if not exist "%FRONTEND_DIR%\node_modules" (
    echo Instalando dependencias en frontend...
    call npm --prefix "%FRONTEND_DIR%" ci
    if errorlevel 1 (
        echo [ERROR] Fallo npm ci.
        pause
        exit /b 1
    )
)

echo [1/4] TypeScript check...
call npm --prefix "%FRONTEND_DIR%" run typecheck
if errorlevel 1 exit /b 1

echo [2/4] ESLint...
call npm --prefix "%FRONTEND_DIR%" run lint
if errorlevel 1 exit /b 1

echo [3/4] Pruebas unitarias (Vitest)...
call npm --prefix "%FRONTEND_DIR%" run test
if errorlevel 1 exit /b 1

echo [4/4] Compilacion web online (Render)...
call npm --prefix "%FRONTEND_DIR%" run build
if errorlevel 1 exit /b 1

echo.
echo Todas las verificaciones locales finalizaron correctamente.
endlocal
exit /b 0
