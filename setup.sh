#!/bin/bash

# AutoMON Complete Setup Script
# This script helps set up the entire AutoMON platform

set -e

echo "🚀 AutoMON Complete Setup Script"
echo "================================="

# Check prerequisites
echo "📋 Checking prerequisites..."

if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Setup each service
echo ""
echo "📦 Installing dependencies..."

# Contracts
echo "Installing contracts dependencies..."
cd contracts
npm install
cd ..

# Envio
echo "Installing Envio CLI..."
npm install -g envio@latest

echo "Installing envio project dependencies..."
cd envio
npm install
cd ..

# Backend
echo "Installing backend dependencies..."
cd backend
npm install
cd ..

# Frontend
echo "Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo "✅ All dependencies installed"

# Build contracts
echo ""
echo "🔨 Building smart contracts..."
cd contracts
forge build
echo "✅ Smart contracts built"

# Build backend
echo "🔨 Building backend..."
cd ../backend
npm run build
echo "✅ Backend built"

# Build frontend
echo "🔨 Building frontend..."
cd ../frontend
npm run build
echo "✅ Frontend built"

cd ..

echo ""
echo "🎉 Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Configure your environment variables (.env files)"
echo "2. Deploy smart contracts: cd contracts && forge script script/Deploy.s.sol --rpc-url YOUR_RPC --private-key YOUR_KEY --broadcast"
echo "3. Update contract addresses in config files"
echo "4. Deploy Envio indexer: cd envio && npx envio deploy"
echo "5. Start backend keeper: cd backend && npm start"
echo "6. Deploy frontend to Vercel"
echo ""
echo "📖 See COMPLETE_SETUP_GUIDE.md for detailed instructions"
