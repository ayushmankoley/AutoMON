'use client'

import { useState } from 'react'
import { useAccount, usePrepareContractWrite, useContractWrite, useContractRead } from 'wagmi'
import { ConnectButton } from '@/components/ConnectButton'
import Link from 'next/link'

// Contract ABIs (simplified)
const REGISTRY_ABI = [
  {
    inputs: [
      { name: "user", type: "address" },
      { name: "sourceToken", type: "address" },
      { name: "targetToken", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "frequency", type: "uint256" }
    ],
    name: "setDCAConfig",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ name: "user", type: "address" }],
    name: "getDCAConfig",
    outputs: [
      { name: "", type: "tuple", components: [
        { name: "sourceToken", type: "address" },
        { name: "targetToken", type: "address" },
        { name: "amount", type: "uint256" },
        { name: "frequency", type: "uint256" },
        { name: "lastExecuted", type: "uint256" },
        { name: "isActive", type: "bool" }
      ]}
    ],
    stateMutability: "view",
    type: "function"
  }
]

// Contract addresses (would be from environment/config)
const REGISTRY_ADDRESS = process.env.NEXT_PUBLIC_REGISTRY_ADDRESS || '0x0000000000000000000000000000000000000000'
const WETH_ADDRESS = '0x760AfE86e5de5fa0Ee542fc7B7B713e1c5425701'
const USDC_ADDRESS = '0xf817257fed379853cDe0fa4F97AB987A3F823Fc0' // Example - replace with actual Monad USDC

export default function AccumulatorPage() {
  const { address, isConnected } = useAccount()
  const [sourceToken, setSourceToken] = useState(USDC_ADDRESS)
  const [targetToken, setTargetToken] = useState(WETH_ADDRESS)
  const [amount, setAmount] = useState('50')
  const [frequency, setFrequency] = useState('86400') // 1 day in seconds

  // Prepare the contract write
  const { config: dcaConfigWrite } = usePrepareContractWrite({
    address: REGISTRY_ADDRESS as `0x${string}`,
    abi: REGISTRY_ABI,
    functionName: 'setDCAConfig',
    args: address ? [
      address,
      sourceToken as `0x${string}`,
      targetToken as `0x${string}`,
      BigInt(amount) * BigInt(10 ** 6), // USDC has 6 decimals
      BigInt(frequency)
    ] : undefined,
    enabled: !!address,
  })

  const { write: setDCAConfig, isLoading: isSettingConfig } = useContractWrite(dcaConfigWrite)

  // Read current DCA config
  const { data: dcaConfig } = useContractRead({
    address: REGISTRY_ADDRESS as `0x${string}`,
    abi: REGISTRY_ABI,
    functionName: 'getDCAConfig',
    args: address ? [address] : undefined,
    enabled: !!address
  })

  const handleArmAccumulator = () => {
    if (!address || !setDCAConfig) return
    setDCAConfig()
  }

  const formatFrequency = (seconds: string) => {
    const secs = parseInt(seconds)
    if (secs >= 86400) return `${(secs / 86400).toFixed(0)} days`
    if (secs >= 3600) return `${(secs / 3600).toFixed(0)} hours`
    if (secs >= 60) return `${(secs / 60).toFixed(0)} minutes`
    return `${secs} seconds`
  }

  const tokenOptions = [
    { value: USDC_ADDRESS, label: 'USDC', symbol: 'USDC' },
    { value: WETH_ADDRESS, label: 'Wrapped Monad', symbol: 'WMON' },
  ]

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Connect Your Wallet</h1>
          <p className="text-gray-600 mb-8">Please connect your wallet to configure DCA strategies</p>
          <ConnectButton />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Link href="/" className="text-2xl font-bold text-gray-900">AutoMON</Link>
              <span className="ml-4 text-gray-500">/ Accumulator</span>
            </div>
            <ConnectButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">The Accumulator</h1>
          <p className="text-gray-600">Consistent, long-term asset accumulation through dollar-cost averaging</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* DCA Configuration */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">DCA Configuration</h2>
            <p className="text-gray-600 mb-4">
              Set up automated recurring swaps to steadily accumulate your target asset over time.
            </p>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Source Token
                  </label>
                  <select
                    value={sourceToken}
                    onChange={(e) => setSourceToken(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {tokenOptions.map((token) => (
                      <option key={token.value} value={token.value}>
                        {token.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Target Token
                  </label>
                  <select
                    value={targetToken}
                    onChange={(e) => setTargetToken(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {tokenOptions.map((token) => (
                      <option key={token.value} value={token.value}>
                        {token.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount per Trade (USDC)
                </label>
                <input
                  type="number"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="50"
                />
                <p className="text-xs text-gray-500 mt-1">Amount to swap each execution</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Frequency
                </label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="3600">Every hour</option>
                  <option value="21600">Every 6 hours</option>
                  <option value="43200">Every 12 hours</option>
                  <option value="86400">Daily</option>
                  <option value="259200">Every 3 days</option>
                  <option value="604800">Weekly</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  How often to execute: {formatFrequency(frequency)}
                </p>
              </div>

              <button
                onClick={handleArmAccumulator}
                disabled={isSettingConfig}
                className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {isSettingConfig ? 'Setting Up DCA...' : 'Start Accumulating'}
              </button>
            </div>
          </div>

          {/* DCA Benefits & Info */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Why Dollar-Cost Averaging?</h2>

            <div className="space-y-4">
              <div className="flex items-start">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Remove Emotion</h3>
                  <p className="text-sm text-gray-600">Automated execution prevents panic selling or FOMO buying</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Average Out Volatility</h3>
                  <p className="text-sm text-gray-600">Spread purchases over time to reduce market timing risk</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Set & Forget</h3>
                  <p className="text-sm text-gray-600">Automated execution means you can focus on other things</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Track Performance</h3>
                  <p className="text-sm text-gray-600">Complete history and analytics in your Wallets dashboard</p>
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 bg-green-50 rounded-lg">
              <h3 className="font-medium text-green-900 mb-2">Example Strategy</h3>
              <p className="text-sm text-green-800">
                Invest $50 daily in WETH over 6 months = $9,000 total investment
                <br />
                Reduces market timing risk and builds consistent positions
              </p>
            </div>
          </div>
        </div>

        {/* Current Configuration Display */}
        {dcaConfig && dcaConfig[5] && ( // isActive
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Active DCA Strategy</h2>
            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-600">Source</p>
                <p className="font-medium">
                  {tokenOptions.find(t => t.value === dcaConfig[0])?.symbol || 'Unknown'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Target</p>
                <p className="font-medium">
                  {tokenOptions.find(t => t.value === dcaConfig[1])?.symbol || 'Unknown'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Amount</p>
                <p className="font-medium">{Number(dcaConfig[2]) / 1e6} USDC</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Frequency</p>
                <p className="font-medium">{formatFrequency(dcaConfig[3].toString())}</p>
              </div>
            </div>
            <div className="mt-4">
              <p className="text-sm text-gray-600">
                Last executed: {dcaConfig[4] > 0 ? new Date(Number(dcaConfig[4]) * 1000).toLocaleDateString() : 'Never'}
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-8 text-center">
          <Link
            href="/wallets"
            className="inline-flex items-center px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Manage in Wallets Hub
          </Link>
        </div>
      </main>
    </div>
  )
}
