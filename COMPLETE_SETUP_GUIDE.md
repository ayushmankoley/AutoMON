# 🚀 Complete AutoMON Setup Guide

This guide will walk you through setting up the entire AutoMON platform from scratch, including smart contract deployment, indexer setup, backend configuration, and frontend integration.

## 📋 Prerequisites

- **Node.js 18+** - [Download here](https://nodejs.org/)
- **Foundry** (for smart contracts) - Install with: `curl -L https://foundry.paradigm.xyz | bash`
- **Git** - [Download here](https://git-scm.com/)
- **MetaMask wallet** with MON tokens for Monad testnet
- **GitHub account** for repository hosting

---

## 🏗️ Phase 1: Project Setup & Dependencies

### 1.1 Clone and Setup Repository
```bash
git clone <your-repo-url>
cd AutoMON
```

### 1.2 Install Dependencies for Each Service

#### Smart Contracts (Foundry)
```bash
cd contracts
# Initialize Foundry (first time only)
foundryup
# Install dependencies
npm install
# Install OpenZeppelin contracts
forge install OpenZeppelin/openzeppelin-contracts
```

#### Envio Indexer
```bash
cd ../envio
# Install Envio CLI globally (if not already installed)
npm install -g envio@latest
# OR use npx
npx envio@latest --help

# Install project dependencies
npm install
```

#### Backend Keeper
```bash
cd ../backend
npm install
```

#### Frontend (Next.js)
```bash
cd ../frontend
npm install
```

### 1.3 Verify Installations
```bash
# Check versions
node --version      # Should be 18+
npm --version       # Should be 8+
forge --version     # Should show Foundry version
```

---

## 🪙 Phase 2: Smart Contract Deployment

### 2.1 Configure Environment
```bash
cd contracts

# Create .env file
cp .env.example .env

# Edit .env with your values:
# MONAD_RPC_URL=https://testnet-rpc.monad.xyz
# PRIVATE_KEY=your_private_key_without_0x_prefix
# MONAD_API_KEY=your_etherscan_api_key_if_needed
```

### 2.2 Build and Test Contracts
```bash
# Build contracts
forge build

# Run tests
forge test -v
```

### 2.3 Deploy to Monad Testnet
```bash
# Deploy contracts
forge script script/Deploy.s.sol --rpc-url https://testnet-rpc.monad.xyz --private-key YOUR_PRIVATE_KEY --broadcast --verify

# Note the deployed addresses from the output:
# AutoMON_Registry: 0x...
# AutoMON_Executor: 0x...
```

### 2.4 Update Contract Addresses

After deployment, update these addresses in multiple places:

**In `envio/config.yaml`:**
```yaml
contracts:
  - name: AutoMON_Registry
    address:
      - 0xYOUR_REGISTRY_ADDRESS_HERE  # ← Update this
  - name: AutoMON_Executor
    address:
      - 0xYOUR_EXECUTOR_ADDRESS_HERE  # ← Update this
```

**In `backend/.env`:**
```env
REGISTRY_CONTRACT_ADDRESS=0xYOUR_REGISTRY_ADDRESS
EXECUTOR_CONTRACT_ADDRESS=0xYOUR_EXECUTOR_ADDRESS
```

**In `frontend/.env`:**
```env
NEXT_PUBLIC_REGISTRY_ADDRESS=0xYOUR_REGISTRY_ADDRESS
NEXT_PUBLIC_EXECUTOR_ADDRESS=0xYOUR_EXECUTOR_ADDRESS
```

---

## 📊 Phase 3: Envio Indexer Setup

### 3.1 Configure Indexer
```bash
cd envio

# Update config.yaml with your deployed contract addresses
# (Already done in Phase 2.4)
```

### 3.2 Deploy Indexer
```bash
# Deploy to Envio
envio deploy

# OR if using npx
npx envio deploy

# This will give you a GraphQL endpoint like:
# https://your-indexer-name-here.hyperindex.xyz/graphql
```

### 3.3 Update GraphQL Endpoint

Update the GraphQL endpoint in:

**`backend/.env`:**
```env
ENVIO_GRAPHQL_ENDPOINT=https://your-indexer-name.hyperindex.xyz/graphql
```

**`frontend/.env`:**
```env
NEXT_PUBLIC_ENVIO_GRAPHQL_ENDPOINT=https://your-indexer-name.hyperindex.xyz/graphql
```

### 3.4 Verify Indexer
```bash
# Check if indexer is syncing
curl https://your-indexer-name.hyperindex.xyz/graphql \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"query": "{ _meta { block { number } } }"}'
```

---

## 🤖 Phase 4: Backend Keeper Setup

### 4.1 Configure Environment
```bash
cd backend

# Create .env file
cp .env.example .env

# Edit .env with your values:
# MONAD_RPC_URL=https://testnet-rpc.monad.xyz
# KEEPER_PRIVATE_KEY=your_keeper_private_key
# REGISTRY_CONTRACT_ADDRESS=0x... (from deployment)
# EXECUTOR_CONTRACT_ADDRESS=0x... (from deployment)
# ENVIO_GRAPHQL_ENDPOINT=https://... (from indexer)
# LOG_LEVEL=info
# NODE_ENV=production
```

### 4.2 Build and Test
```bash
# Build TypeScript
npm run build

# Test connection (optional)
npm run dev
```

### 4.3 Start Keeper Service

For **development** (local testing):
```bash
npm run dev
```

For **production** (recommended):
```bash
# Use PM2 or similar process manager
npm install -g pm2
pm2 start dist/index.js --name "automon-keeper"
pm2 startup
pm2 save
```

### 4.4 Verify Keeper
```bash
# Check logs
pm2 logs automon-keeper

# Should see:
# Starting AutoMON Keeper service...
# SniperListener started successfully
# DCAExecutor started successfully
```

---

## 🎨 Phase 5: Frontend Configuration

### 5.1 Configure Environment
```bash
cd frontend

# Create .env file
cp .env.example .env

# Edit .env with your values:
# NEXT_PUBLIC_ENVIO_GRAPHQL_ENDPOINT=https://your-indexer.hyperindex.xyz/graphql
# NEXT_PUBLIC_REGISTRY_ADDRESS=0x... (from deployment)
# NEXT_PUBLIC_EXECUTOR_ADDRESS=0x... (from deployment)
# NEXT_PUBLIC_WETH_ADDRESS=0x760AfE86e5de5fa0Ee542fc7B7B713e1c5425701
```

### 5.2 Build and Test Locally
```bash
# Install dependencies (if not done)
npm install

# Start development server
npm run dev

# Visit http://localhost:3000
# Connect MetaMask to Monad testnet
# Test Sniper and DCA configuration
```

### 5.3 Prepare for Production
```bash
# Build for production
npm run build

# Test production build
npm start
```

---

## 🔗 Phase 6: System Integration Testing

### 6.1 Test Smart Contract Interactions
```bash
# In frontend, try:
# 1. Connect MetaMask to Monad testnet
# 2. Deposit to vault (/sniper page)
# 3. Configure sniper strategy
# 4. Check transaction on Monad explorer
```

### 6.2 Test Indexer Data Flow
```bash
# Query indexer directly:
curl https://your-indexer.hyperindex.xyz/graphql \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "query": "{
      SniperStrategy(where: { isActive: { _eq: true } }) {
        id user minLiquidity investmentAmount
      }
    }"
  }'
```

### 6.3 Test Backend Automation
```bash
# Check keeper logs for activity:
pm2 logs automon-keeper

# Should see periodic DCA checks and any sniper executions
```

### 6.4 End-to-End Test
1. **Configure Sniper Strategy** in frontend
2. **Verify in Indexer** - should appear in GraphQL queries
3. **Check Wallets Page** - strategy should show in delegations
4. **Test DCA Setup** - configure DCA strategy
5. **Monitor Backend** - should execute trades automatically

---

## 🚀 Phase 7: Production Deployment

### 7.1 Backend Deployment (Server/Cloud)
```bash
# Option 1: VPS (DigitalOcean, AWS, etc.)
# - Install Node.js
# - Clone repo
# - Follow Phase 4 steps
# - Use PM2 for process management

# Option 2: Railway/Railway
# - Connect GitHub repo
# - Set build command: npm run build
# - Set start command: npm start
# - Add environment variables
```

### 7.2 Frontend Deployment (Vercel)
```bash
# You handle this part as mentioned
# Just ensure environment variables are set in Vercel dashboard
```

### 7.3 Monitoring Setup
```bash
# Install monitoring (optional)
npm install -g pm2
pm2 monit

# Or use services like:
# - DataDog
# - New Relic
# - Sentry for error tracking
```

---

## 🐛 Troubleshooting Guide

### Smart Contracts
```bash
# Test locally first
forge test

# Check deployment
forge script script/Deploy.s.sol --rpc-url https://testnet-rpc.monad.xyz --private-key $PRIVATE_KEY --broadcast
```

### Indexer Issues
```bash
# Check indexer status
envio status
# OR
npx envio status

# Redeploy if needed
envio deploy
# OR
npx envio deploy

# If you get package errors, install Envio CLI first:
npm install -g envio@latest
```

### Backend Issues
```bash
# Check logs
pm2 logs automon-keeper

# Restart service
pm2 restart automon-keeper

# Debug mode
npm run dev
```

### Frontend Issues
```bash
# Check environment variables
console.log(process.env.NEXT_PUBLIC_ENVIO_GRAPHQL_ENDPOINT)

# Test GraphQL queries
# Open browser dev tools → Network tab
```

### Common Issues

**"Contract deployment failed"**
- Check MON balance in your wallet
- Verify RPC URL is correct
- Ensure private key has no 0x prefix

**"Indexer not syncing"**
- Verify contract addresses in config.yaml
- Check if contracts are verified on explorer
- Wait 5-10 minutes for initial sync

**"GraphQL queries return empty"**
- Check indexer endpoint URL
- Verify contract events are being emitted
- Check indexer logs

**"Keeper not executing trades"**
- Verify private key has sufficient MON
- Check contract addresses in .env
- Ensure indexer is providing data

---

## 📊 Monitoring & Maintenance

### Daily Checks
- [ ] Backend logs: `pm2 logs automon-keeper`
- [ ] Indexer status: Envio dashboard
- [ ] Contract balances: Monad explorer
- [ ] Frontend functionality

### Weekly Maintenance
- [ ] Update dependencies: `npm audit fix`
- [ ] Check gas costs and optimize if needed
- [ ] Review error logs and fix issues

### Emergency Procedures
- [ ] Stop keeper: `pm2 stop automon-keeper`
- [ ] Emergency withdraw: Use contract emergency functions
- [ ] Rollback: Deploy previous contract versions

---

## 🎯 Success Checklist

- [ ] ✅ Smart contracts deployed to Monad testnet
- [ ] ✅ Envio indexer deployed and syncing
- [ ] ✅ Backend keeper running and monitoring
- [ ] ✅ Frontend configured with correct addresses
- [ ] ✅ Wallet connection working (MetaMask)
- [ ] ✅ Sniper strategy configuration working
- [ ] ✅ DCA strategy configuration working
- [ ] ✅ Transaction history displaying correctly
- [ ] ✅ Automated executions happening (check logs)

---

## 📞 Support & Next Steps

Once everything is set up:

1. **Test extensively** on testnet
2. **Audit smart contracts** before mainnet
3. **Set up monitoring** and alerts
4. **Plan mainnet deployment** strategy
5. **Consider UI/UX improvements**

**Your AutoMON platform is now ready! 🎉**

For any issues during setup, check the troubleshooting section or open a GitHub issue.
