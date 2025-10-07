@echo off
REM AutoMON Complete Setup Script for Windows
REM This script helps set up the entire AutoMON platform

echo 🚀 AutoMON Complete Setup Script
echo ================================

REM Check prerequisites
echo 📋 Checking prerequisites...

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ first.
    pause
    exit /b 1
)

where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo ✅ Prerequisites check passed

REM Setup each service
echo.
echo 📦 Installing dependencies...

REM Contracts
echo Installing contracts dependencies...
cd contracts
call npm install
cd ..
if %errorlevel% neq 0 exit /b 1

REM Envio
echo Installing Envio CLI...
call npm install -g envio@latest
if %errorlevel% neq 0 exit /b 1

echo Installing envio project dependencies...
cd envio
call npm install
cd ..
if %errorlevel% neq 0 exit /b 1

REM Backend
echo Installing backend dependencies...
cd backend
call npm install
cd ..
if %errorlevel% neq 0 exit /b 1

REM Frontend
echo Installing frontend dependencies...
cd frontend
call npm install
cd ..
if %errorlevel% neq 0 exit /b 1

echo ✅ All dependencies installed

REM Build contracts
echo.
echo 🔨 Building smart contracts...
cd contracts
forge build
if %errorlevel% neq 0 (
    echo ❌ Failed to build contracts. Make sure Foundry is installed.
    cd ..
    pause
    exit /b 1
)
cd ..
echo ✅ Smart contracts built

REM Build backend
echo 🔨 Building backend...
cd backend
call npm run build
if %errorlevel% neq 0 exit /b 1
cd ..
echo ✅ Backend built

REM Build frontend
echo 🔨 Building frontend...
cd frontend
call npm run build
if %errorlevel% neq 0 exit /b 1
cd ..
echo ✅ Frontend built

echo.
echo 🎉 Setup complete!
echo.
echo 📋 Next steps:
echo 1. Configure your environment variables (.env files)
echo 2. Deploy smart contracts: cd contracts ^&^& forge script script/Deploy.s.sol --rpc-url YOUR_RPC --private-key YOUR_KEY --broadcast
echo 3. Update contract addresses in config files
echo 4. Deploy Envio indexer: cd envio ^&^& npx envio deploy
echo 5. Start backend keeper: cd backend ^&^& npm start
echo 6. Deploy frontend to Vercel
echo.
echo 📖 See COMPLETE_SETUP_GUIDE.md for detailed instructions

pause
