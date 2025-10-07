'use client'

import { useQuery } from '@apollo/client'
import { gql } from '@apollo/client'
import { useAccount } from 'wagmi'
import { ConnectButton } from '@/components/ConnectButton'
import Link from 'next/link'

// GraphQL queries
const GET_USER_STRATEGIES = gql`
  query GetUserStrategies($user: String!) {
    SniperStrategy(where: { user: { _eq: $user } }) {
      id
      minLiquidity
      pairedAsset
      investmentAmount
      maxPoolsPerDay
      isActive
      armedAt
    }
    DCAStrategy(where: { user: { _eq: $user } }) {
      id
      sourceToken
      targetToken
      amount
      frequency
      isActive
      armedAt
    }
  }
`

const GET_USER_EXECUTIONS = gql`
  query GetUserExecutions($user: String!) {
    SniperExecution(where: { user: { _eq: $user } }, order_by: { executedAt: desc }, limit: 10) {
      id
      pool
      amountIn
      amountOut
      executedAt
      txHash
    }
    DCAExecution(where: { user: { _eq: $user } }, order_by: { executedAt: desc }, limit: 10) {
      id
      amountIn
      amountOut
      executedAt
      txHash
    }
  }
`

export default function WalletsPage() {
  const { address, isConnected } = useAccount()

  const { data: strategiesData, loading: strategiesLoading } = useQuery(GET_USER_STRATEGIES, {
    variables: { user: address?.toLowerCase() },
    skip: !address,
  })

  const { data: executionsData, loading: executionsLoading } = useQuery(GET_USER_EXECUTIONS, {
    variables: { user: address?.toLowerCase() },
    skip: !address,
  })

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Connect Your Wallet</h1>
          <p className="text-gray-600 mb-8">Please connect your wallet to view your AutoMON dashboard</p>
          <ConnectButton />
        </div>
      </div>
    )
  }

  const sniperStrategies = strategiesData?.SniperStrategy || []
  const dcaStrategies = strategiesData?.DCAStrategy || []
  const sniperExecutions = executionsData?.SniperExecution || []
  const dcaExecutions = executionsData?.DCAExecution || []

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Link href="/" className="text-2xl font-bold text-gray-900">AutoMON</Link>
              <span className="ml-4 text-gray-500">/ Wallets</span>
            </div>
            <ConnectButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Wallets Hub</h1>
          <p className="text-gray-600">Central control panel for all automated activities, permissions, and fund management</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Strategies & Vault */}
          <div className="lg:col-span-2 space-y-8">
            {/* Smart Account Status */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Smart Account Status</h2>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600">MetaMask Smart Account</p>
                  <p className="text-sm text-gray-500">Required for delegation-based automation</p>
                </div>
                <div className="flex items-center">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    Not Enabled
                  </span>
                  <button className="ml-3 px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700">
                    Enable Smart Account
                  </button>
                </div>
              </div>
            </div>

            {/* Active Delegations */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Active Delegations</h2>

              {strategiesLoading ? (
                <p className="text-gray-600">Loading strategies...</p>
              ) : (
                <div className="space-y-4">
                  {/* Sniper Strategies */}
                  {sniperStrategies.map((strategy: any) => (
                    <div key={strategy.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-medium text-gray-900">Sniper Strategy</h3>
                          <p className="text-sm text-gray-600">
                            Min: ${(Number(strategy.minLiquidity) / 1e18).toLocaleString()} |
                            Amount: {Number(strategy.investmentAmount) / 1e18} WETH |
                            Max/Day: {strategy.maxPoolsPerDay}
                          </p>
                        </div>
                        <button className="px-3 py-1 bg-red-600 text-white text-sm rounded-md hover:bg-red-700">
                          Revoke
                        </button>
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <span>Armed: {new Date(Number(strategy.armedAt) * 1000).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}

                  {/* DCA Strategies */}
                  {dcaStrategies.map((strategy: any) => (
                    <div key={strategy.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-medium text-gray-900">DCA Strategy</h3>
                          <p className="text-sm text-gray-600">
                            {Number(strategy.amount) / 1e18} tokens every {Number(strategy.frequency) / 86400} days
                          </p>
                        </div>
                        <button className="px-3 py-1 bg-red-600 text-white text-sm rounded-md hover:bg-red-700">
                          Revoke
                        </button>
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <span>Started: {new Date(Number(strategy.armedAt) * 1000).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}

                  {sniperStrategies.length === 0 && dcaStrategies.length === 0 && (
                    <p className="text-gray-600 text-center py-8">
                      No active strategies. <Link href="/sniper" className="text-blue-600 hover:underline">Create your first sniper</Link> or <Link href="/accumulator" className="text-blue-600 hover:underline">set up DCA</Link>.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Vault Management */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Vault Management</h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-md">
                  <span className="text-gray-600">Vault Balance</span>
                  <span className="font-medium">0.0 WETH</span>
                </div>
                <div className="flex gap-3">
                  <button className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700">
                    Deposit
                  </button>
                  <button className="flex-1 bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700">
                    Withdraw
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Transaction History */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Transactions</h2>

            {executionsLoading ? (
              <p className="text-gray-600">Loading transactions...</p>
            ) : (
              <div className="space-y-3">
                {/* Sniper Executions */}
                {sniperExecutions.map((execution: any) => (
                  <div key={execution.id} className="border-l-4 border-blue-500 pl-3 py-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-gray-900">Sniper Execution</p>
                        <p className="text-xs text-gray-600">
                          Pool: {execution.pool.slice(0, 6)}...{execution.pool.slice(-4)}
                        </p>
                        <p className="text-xs text-gray-600">
                          {new Date(Number(execution.executedAt) * 1000).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-green-600">
                          +{Number(execution.amountOut) / 1e18} tokens
                        </p>
                        <p className="text-xs text-gray-600">
                          {Number(execution.amountIn) / 1e18} WETH
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {/* DCA Executions */}
                {dcaExecutions.map((execution: any) => (
                  <div key={execution.id} className="border-l-4 border-green-500 pl-3 py-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-gray-900">DCA Execution</p>
                        <p className="text-xs text-gray-600">
                          {new Date(Number(execution.executedAt) * 1000).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-green-600">
                          +{Number(execution.amountOut) / 1e18} tokens
                        </p>
                        <p className="text-xs text-gray-600">
                          {Number(execution.amountIn) / 1e18} spent
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {sniperExecutions.length === 0 && dcaExecutions.length === 0 && (
                  <p className="text-gray-600 text-center py-8 text-sm">
                    No transactions yet. Your automated strategies will appear here once they execute.
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-gray-200">
              <Link href="#" className="text-blue-600 hover:underline text-sm">
                View all transactions →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
