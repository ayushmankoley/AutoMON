'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiConfig } from 'wagmi'
import { ApolloProvider } from '@apollo/client'
import { config } from '@/lib/wagmi'
import { envioClient } from '@/lib/envioClient'

const queryClient = new QueryClient()

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiConfig config={config}>
      <QueryClientProvider client={queryClient}>
        <ApolloProvider client={envioClient}>
          {children}
        </ApolloProvider>
      </QueryClientProvider>
    </WagmiConfig>
  )
}
