# Vercel Deployment Guide for AutoMON

## 🚀 Deploying AutoMON Frontend to Vercel

### Prerequisites
- Vercel account (free tier available)
- GitHub repository with AutoMON code
- Deployed smart contracts on Monad testnet
- Envio indexer deployed and running

### Step 1: Connect Repository to Vercel

1. **Go to Vercel Dashboard**
   - Visit [vercel.com](https://vercel.com)
   - Sign in with your preferred method

2. **Import Project**
   - Click "New Project"
   - Import your GitHub repository
   - Select the `frontend` directory as the root directory

3. **Configure Build Settings**
   ```
   Framework Preset: Next.js
   Root Directory: frontend
   Build Command: npm run build
   Output Directory: .next
   Install Command: npm install
   ```

### Step 2: Configure Environment Variables

In Vercel dashboard, go to your project settings and add these environment variables:

```env
# GraphQL Endpoint (from your Envio deployment)
NEXT_PUBLIC_ENVIO_GRAPHQL_ENDPOINT=https://your-envio-endpoint.com/graphql

# Contract Addresses (from your smart contract deployment)
NEXT_PUBLIC_REGISTRY_ADDRESS=0xYOUR_REGISTRY_ADDRESS
NEXT_PUBLIC_EXECUTOR_ADDRESS=0xYOUR_EXECUTOR_ADDRESS
NEXT_PUBLIC_WETH_ADDRESS=0x760AfE86e5de5fa0Ee542fc7B7B713e1c5425701
```

### Step 3: Deploy

1. **Deploy the Application**
   - Click "Deploy"
   - Vercel will automatically build and deploy your application

2. **Monitor Deployment**
   - Check the build logs for any errors
   - Once deployed, you'll get a `.vercel.app` URL

### Step 4: Custom Domain (Optional)

1. **Add Custom Domain**
   - Go to Project Settings → Domains
   - Add your custom domain
   - Follow DNS configuration instructions

## 🔧 Vercel Features Used

### Automatic Deployments
- Every push to main branch triggers automatic deployment
- Preview deployments for pull requests

### Environment Variables
- Secure storage of sensitive configuration
- Different environments (production, preview, development)

### Build Optimization
- Next.js optimized builds
- Automatic static optimization
- Server-side rendering support

### Edge Functions
- Global CDN distribution
- Fast response times worldwide

## 🐛 Troubleshooting Vercel Deployment

### Build Failures

**Issue**: `Module not found` errors
```
Solution: Check that all dependencies are in package.json
```

**Issue**: TypeScript compilation errors
```
Solution: Run `npm run build` locally first to identify issues
```

### Runtime Errors

**Issue**: Environment variables not working
```
Solution: Ensure variable names match exactly (including NEXT_PUBLIC_ prefix)
```

**Issue**: GraphQL endpoint unreachable
```
Solution: Verify Envio indexer is deployed and accessible
```

**Issue**: Wallet connection issues
```
Solution: Check Monad testnet configuration in wagmi config
```

### Performance Issues

**Issue**: Slow loading times
```
Solution: Enable Vercel's analytics to identify bottlenecks
```

## 🔄 Continuous Deployment

### GitHub Integration
- Automatic deployments on every push
- Branch-specific deployments (main → production, others → preview)

### Environment Management
```bash
# Production environment
vercel --prod

# Preview environment
vercel
```

### Rollback
- Use Vercel dashboard to rollback to previous deployments
- Or use CLI: `vercel rollback`

## 📊 Monitoring & Analytics

### Vercel Analytics
- Real user monitoring
- Performance metrics
- Error tracking

### Custom Monitoring
```javascript
// Add to your app for custom analytics
import { Analytics } from '@vercel/analytics/react'

export default function App({ Component, pageProps }) {
  return (
    <>
      <Component {...pageProps} />
      <Analytics />
    </>
  )
}
```

## 🔒 Security Considerations

### Environment Variables
- Never commit secrets to Git
- Use Vercel's encrypted environment variables
- Rotate sensitive keys regularly

### CORS Configuration
- Ensure your Envio indexer allows requests from your Vercel domain
- Configure proper CORS headers in your GraphQL endpoint

## 🎯 Vercel Pro Tips

### Build Caching
- Vercel automatically caches dependencies
- Use `vercel --force` to bypass cache if needed

### Custom Build Scripts
```json
{
  "scripts": {
    "build": "next build",
    "vercel-build": "npm run build"
  }
}
```

### Redirects & Rewrites
Add to `vercel.json`:
```json
{
  "redirects": [
    { "source": "/home", "destination": "/" }
  ]
}
```

## 🌐 Multi-Environment Setup

### Development
```bash
vercel dev
```

### Staging
```bash
vercel --staging
```

### Production
```bash
vercel --prod
```

## 📞 Support

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment Guide](https://nextjs.org/docs/deployment)
- [Vercel Community](https://vercel.community)

---

**Your AutoMON frontend will be live at:** `https://your-project-name.vercel.app`
