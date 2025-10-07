# AutoMON - DeFi Automation Platform

A comprehensive non-custodial DeFi automation platform on Monad testnet, providing sophisticated tools for users to execute automated strategies without constant manual intervention.

## 🚀 Features

### The Sniper (Automated Pool Discovery)
- **High-risk, high-reward** engine for discovering new opportunities
- Automatically invests in brand-new Uniswap liquidity pools
- Configurable criteria: minimum liquidity, paired assets, investment amounts
- Safety brakes: maximum pools per day, isolated vault funds

### The Accumulator (DCA Strategy) - Coming Soon
- Steady, long-term asset accumulation through dollar-cost averaging
- Remove emotion and market-timing from your strategy
- Configurable frequency and amounts

### Wallets Hub (Smart Account Management)
- Central control panel for all automated activities
- Complete transparency with transaction history
- Revoke permissions instantly with single transactions
- Isolated vault fund management

## 🏗️ Architecture

### Smart Contracts (Solidity + Foundry)
- **AutoMON_Vault.sol**: Per-user isolated vault for speculation funds
- **AutoMON_Registry.sol**: On-chain database storing strategy configurations
- **AutoMON_Executor.sol**: Execution engine with delegation verification

### Backend Keeper (Node.js/TypeScript)
- Real-time pool monitoring via Envio indexer
- Automated trade execution with MetaMask delegation framework
- Cron-based DCA execution

### Envio Indexer (HyperIndex)
- Fast multichain indexing of Uniswap events and AutoMON transactions
- GraphQL API for frontend data queries

### Frontend (Next.js/React)
- Wagmi integration for wallet connections
- Apollo Client for GraphQL queries
- Responsive UI with strategy configuration and monitoring

## 🛠️ Technology Stack

- **Blockchain**: Monad testnet
- **DEX**: Uniswap V3
- **Smart Accounts**: MetaMask delegation framework (ERC-4337)
- **Indexing**: Envio HyperIndex
- **Frontend**: Next.js, React, TypeScript, Tailwind CSS
- **Backend**: Node.js, TypeScript
- **Smart Contracts**: Solidity, Foundry

## 📋 Prerequisites

- Node.js 18+
- Foundry (for smart contracts)
- Git
- MetaMask wallet

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd AutoMON

# Install frontend dependencies
cd frontend && npm install

# Install backend dependencies
cd ../backend && npm install

# Install contracts dependencies
cd ../contracts && npm install
```

### 2. Environment Setup

Copy environment files and configure:

```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env with your configuration

# Frontend
cp frontend/.env.example frontend/.env
# Edit frontend/.env with your configuration
```

### 3. Deploy Smart Contracts

```bash
cd contracts
forge install
forge build
forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL --private-key $PRIVATE_KEY --broadcast --verify
```

Update the deployed contract addresses in your environment files.

### 4. Start Services

```bash
# Terminal 1: Start Envio indexer
cd envio
npx envio dev

# Terminal 2: Start backend keeper
cd ../backend
npm run dev

# Terminal 3: Start frontend
cd ../frontend
npm run dev
```

### 5. Access the Application

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
MONAD_RPC_URL=https://testnet-rpc.monad.xyz
KEEPER_PRIVATE_KEY=your_private_key_here
REGISTRY_CONTRACT_ADDRESS=0x...
EXECUTOR_CONTRACT_ADDRESS=0x...
ENVIO_GRAPHQL_ENDPOINT=https://your-envio-endpoint.com/graphql
LOG_LEVEL=info
NODE_ENV=development
```

#### Frontend (.env)
```env
NEXT_PUBLIC_ENVIO_GRAPHQL_ENDPOINT=https://your-envio-endpoint.com/graphql
NEXT_PUBLIC_REGISTRY_ADDRESS=0x...
NEXT_PUBLIC_EXECUTOR_ADDRESS=0x...
NEXT_PUBLIC_WETH_ADDRESS=0x760AfE86e5de5fa0Ee542fc7B7B713e1c5425701
```

## 📁 Project Structure

```
AutoMON/
├── contracts/                 # Solidity smart contracts
│   ├── src/
│   │   ├── AutoMON_Vault.sol
│   │   ├── AutoMON_Registry.sol
│   │   └── AutoMON_Executor.sol
│   ├── test/
│   ├── script/Deploy.s.sol
│   └── foundry.toml
├── envio/                     # HyperIndex indexer
│   ├── config.yaml
│   ├── schema.graphql
│   └── src/EventHandlers.ts
├── backend/                   # Keeper service
│   ├── src/
│   │   ├── index.ts
│   │   ├── sniperListener.ts
│   │   ├── dcaExecutor.ts
│   │   ├── envioClient.ts
│   │   └── utils/logger.ts
│   └── package.json
├── frontend/                  # Next.js app
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── sniper/page.tsx
│   │   │   ├── accumulator/page.tsx
│   │   │   └── wallets/page.tsx
│   │   ├── components/
│   │   │   └── ConnectButton.tsx
│   │   └── lib/
│   │       ├── wagmi.ts
│   │       ├── chains.ts
│   │       └── envioClient.ts
│   └── package.json
└── README.md
```

## 🧪 Testing

### Smart Contracts
```bash
cd contracts
forge test
```

### Backend
```bash
cd backend
npm test
```

## 🔒 Security

- **Isolated Funds**: User funds are kept in separate vaults
- **Revocable Permissions**: All delegations can be revoked instantly
- **MetaMask Delegation**: Uses secure session keys for automation
- **Non-custodial**: Users maintain full control of their assets

## 📈 Roadmap

### Phase 1 (Current)
- ✅ Sniper feature with pool discovery
- ✅ Smart contract architecture
- ✅ Basic frontend and backend
- ✅ Envio indexer setup

### Phase 2 (Next)
- 🔄 DCA Accumulator feature
- 🔄 Advanced UI/UX improvements
- 🔄 Multi-chain support
- 🔄 Additional safety features

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## ⚠️ Disclaimer

This is experimental software. Use at your own risk. Always test thoroughly on testnets before mainnet deployment.

## 📞 Support

For questions and support, please open an issue on GitHub.
