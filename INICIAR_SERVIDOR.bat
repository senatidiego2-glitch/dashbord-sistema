@echo off
REM Script para iniciar el servidor Node.js en background
cd /d "%~dp0"

echo.
echo ========================================
echo  INICIANDO SERVIDOR DASHBOARD - SOPORTE
echo ========================================
echo.

REM Verifica que Node.js esté instalado
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js no está instalado
    echo Descargalo desde https://nodejs.org/
    pause
    exit /b 1
)

REM Mata proceso anterior si existe
taskkill /F /IM node.exe >nul 2>&1

REM Inicia el servidor en background
start /B node server.js

REM Espera a que el servidor inicie
timeout /t 2 /nobreak

echo.
echo ✅ Servidor iniciado correctamente
echo.
echo 📱 Accede al dashboard en:
echo    http://localhost:3101
echo.
echo 🔗 O usa tu link de ngrok
echo.
echo Presiona Ctrl+C en la ventana del servidor para detenerlo
echo.
