@echo off
title AquaLavado - Servidor (NO CERRAR esta ventana)
cd /d "%~dp0"

echo ================================================
echo            A Q U A L A V A D O
echo ================================================
echo.

REM --- Primera vez: instala los componentes si faltan ---
if not exist "node_modules\" (
  echo Primera vez detectada. Instalando componentes...
  echo Esto puede tardar 1-2 minutos. Espera por favor.
  echo.
  call npm install
  echo.
)

REM --- Abre el navegador en la pagina (tras 3 segundos) ---
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000"

echo Servidor encendido.
echo NO CIERRES esta ventana mientras uses la aplicacion.
echo Para apagar la app: cierra esta ventana o presiona Ctrl + C.
echo.

REM --- Enciende el servidor ---
node server.js

echo.
echo El servidor se detuvo. Puedes cerrar esta ventana.
pause
