@echo off
echo Creating Envio deployment zip file...

REM Create temp directory with necessary files
if exist temp rmdir /S /Q temp
mkdir temp

REM Copy files
copy config.yaml temp\
copy schema.graphql temp\
xcopy src temp\src\ /E /I /Y

REM Create zip using PowerShell
powershell -Command "Compress-Archive -Path 'temp\*' -DestinationPath 'automon-indexer.zip' -Force"

REM Clean up
rmdir /S /Q temp

echo.
echo Zip file created: automon-indexer.zip
echo Files included:
echo - config.yaml
echo - schema.graphql
echo - src/EventHandlers.ts
echo.
echo Upload this file to https://envio.dev/app
echo.
pause
