@echo off
echo Creating Envio deployment zip file...

REM Create temp directory with only necessary files
mkdir envio-deploy-temp
copy config.yaml envio-deploy-temp\
copy schema.graphql envio-deploy-temp\
xcopy src envio-deploy-temp\src\ /E /I

REM Create zip file
powershell "Compress-Archive -Path 'envio-deploy-temp\*' -DestinationPath 'automon-indexer.zip'"

REM Clean up temp directory
rmdir /S /Q envio-deploy-temp

echo Zip file created: automon-indexer.zip
echo.
echo Files included:
echo - config.yaml
echo - schema.graphql
echo - src/EventHandlers.ts
echo.
echo Upload this zip file to https://envio.dev/app
