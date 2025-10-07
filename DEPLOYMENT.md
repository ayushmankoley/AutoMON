# AutoMON Deployment Guide

This guide walks you through deploying AutoMON to Monad testnet.

## Prerequisites

- Node.js 18+
- Foundry installed (`curl -L https://foundry.paradigm.xyz | bash`)
- MetaMask wallet with testnet MON
- Envio account for indexer deployment

## 1. Smart Contract Deployment

### Setup Foundry
```bash
cd contracts
forge install
forge build
```

### Configure Environment
Create `.env` file in `contracts/` directory:
```env
MONAD_RPC_URL=https://testnet-rpc.monad.xyz
PRIVATE_KEY=your_private_key_without_0x_prefix
MONAD_API_KEY=your_etherscan_api_key_if_needed
```

### Deploy Contracts
```bash
forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL --private-key $PRIVATE_KEY --broadcast --verify
```

Note the deployed addresses from the output:
- AutoMON_Registry: `0x...`
- AutoMON_Executor: `0x...`

## 2. Envio Indexer Setup

### Update Contract Addresses
Edit `envio/config.yaml` and replace the placeholder addresses:
```yaml
contracts:
  - name: AutoMON_Registry
    address:
      - 0xYOUR_REGISTRY_ADDRESS_HERE
  - name: AutoMON_Executor
    address:
      - 0xYOUR_EXECUTOR_ADDRESS_HERE
```

### Deploy Indexer
```bash
cd envio
npx envio deploy
```

Note the GraphQL endpoint URL for your indexer.

## 3. Backend Keeper Setup

### Configure Environment
Create `.env` file in `backend/` directory:
```env
MONAD_RPC_URL=https://testnet-rpc.monad.xyz
KEEPER_PRIVATE_KEY=your_keeper_private_key
REGISTRY_CONTRACT_ADDRESS=0xYOUR_REGISTRY_ADDRESS
EXECUTOR_CONTRACT_ADDRESS=0xYOUR_EXECUTOR_ADDRESS
ENVIO_GRAPHQL_ENDPOINT=https://your-envio-endpoint.com/graphql
LOG_LEVEL=info
NODE_ENV=production
```

### Build and Start
```bash
cd backend
npm run build
npm start
```

## 4. Frontend Deployment

### Configure Environment
Create `.env` file in `frontend/` directory:
```env
NEXT_PUBLIC_ENVIO_GRAPHQL_ENDPOINT=https://your-envio-endpoint.com/graphql
NEXT_PUBLIC_REGISTRY_ADDRESS=0xYOUR_REGISTRY_ADDRESS
NEXT_PUBLIC_EXECUTOR_ADDRESS=0xYOUR_EXECUTOR_ADDRESS
NEXT_PUBLIC_WETH_ADDRESS=0x760AfE86e5de5fa0Ee542fc7B7B713e1c5425701
```

### Build and Deploy
```bash
cd frontend
npm run build
npm start
# Or deploy to Vercel, Netlify, etc.
```

## 5. Post-Deployment Configuration

### Update Contract Addresses
After deployment, update all placeholder addresses in:
- `envio/config.yaml`
- `backend/.env`
- `frontend/.env`

### Fund Keeper Wallet
Ensure your keeper wallet has sufficient MON for gas fees.

### Test the System
1. Connect MetaMask to Monad testnet
2. Visit the frontend and connect wallet
3. Try depositing to vault and configuring sniper
4. Monitor logs for automated executions

## Troubleshooting

### Common Issues

1. **Contract Deployment Fails**
   - Check RPC URL and private key
   - Ensure sufficient MON balance
   - Verify network configuration

2. **Indexer Not Syncing**
   - Check contract addresses in config.yaml
   - Verify event signatures match contracts
   - Check Envio dashboard for errors

3. **Keeper Not Executing**
   - Verify environment variables
   - Check wallet balance and permissions
   - Review logs for error messages

4. **Frontend Not Loading**
   - Check GraphQL endpoint
   - Verify contract addresses
   - Check browser console for errors

### Monitoring

- **Smart Contracts**: Use Monad explorer to monitor transactions
- **Indexer**: Check Envio dashboard for sync status
- **Keeper**: Monitor logs in `backend/logs/`
- **Frontend**: Check browser network tab and console

## Security Checklist

- [ ] Private keys secured and not committed to git
- [ ] Contract ownership transferred to multi-sig
- [ ] Keeper wallet has minimal funds needed
- [ ] Environment variables properly configured
- [ ] Access controls implemented
- [ ] Emergency pause functions tested

## Support

For deployment issues, check:
1. Monad testnet documentation
2. Envio documentation
3. Foundry book
4. Project README and issues
