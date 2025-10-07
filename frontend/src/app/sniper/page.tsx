'use client'

import { useState } from 'react'
import { useAccount, useWriteContract, useReadContract } from 'wagmi'
import { ConnectButton } from '@/components/ConnectButton'
import Link from 'next/link'

// Contract ABIs (simplified - would be imported from generated files)
const REGISTRY_ABI = [
  {
    inputs: [
      { name: "user", type: "address" },
      { name: "minLiquidity", type: "uint256" },
      { name: "pairedAsset", type: "address" },
      { name: "investmentAmount", type: "uint256" },
      { name: "maxPoolsPerDay", type: "uint256" }
    ],
    name: "setSniperConfig",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ name: "user", type: "address" }],
    name: "getSniperConfig",
    outputs: [
      { name: "", type: "tuple", components: [
        { name: "minLiquidity", type: "uint256" },
        { name: "pairedAsset", type: "address" },
        { name: "investmentAmount", type: "uint256" },
        { name: "maxPoolsPerDay", type: "uint256" },
        { name: "poolsSnipedToday", type: "uint256" },
        { name: "lastExecutionDay", type: "uint256" },
        { name: "isActive", type: "bool" }
      ]}
    ],
    stateMutability: "view",
    type: "function"
  }
]

const VAULT_ABI = [
  {
    inputs: [{ name: "token", type: "address" }, { name: "amount", type: "uint256" }],
    name: "deposit",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ name: "token", type: "address" }],
    name: "getBalance",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  }
]

// Contract addresses (would be from environment/config)
const REGISTRY_ADDRESS = '0x0000000000000000000000000000000000000000' // Update after deployment
const WETH_ADDRESS = '0x760AfE86e5de5fa0Ee542fc7B7B713e1c5425701'

export default function SniperPage() {
  const { address, isConnected } = useAccount()
  const [minLiquidity, setMinLiquidity] = useState('10000')
  const [investmentAmount, setInvestmentAmount] = useState('0.05')
  const [maxPoolsPerDay, setMaxPoolsPerDay] = useState('3')
  const [depositAmount, setDepositAmount] = useState('0.5')

  // Contract interactions
  const { writeContract: setSniperConfig, isPending: isSettingConfig } = useWriteContract()
  const { writeContract: depositToVault, isPending: isDepositing } = useWriteContract()

  // Read current config
  const { data: sniperConfig } = useReadContract({
    address: REGISTRY_ADDRESS as `0x${string}`,
    abi: REGISTRY_ABI,
    functionName: 'getSniperConfig',
    args: [address],
    query: {
      enabled: !!address
    }
  })

  const handleArmSniper = () => {
    if (!address) return

    setSniperConfig({
      address: REGISTRY_ADDRESS as `0x${string}`,
      abi: REGISTRY_ABI,
      functionName: 'setSniperConfig',
      args: [
        address,
        BigInt(minLiquidity) * BigInt(10 ** 18), // Convert to wei (assuming $ value)
        WETH_ADDRESS as `0x${string}`, // Paired asset
        BigInt(investmentAmount) * BigInt(10 ** 18), // Convert ETH to wei
        BigInt(maxPoolsPerDay)
      ]
    })
  }

  const handleDeposit = () => {
    if (!address) return

    depositToVault({
      address: `0x${'0'.repeat(40)}` as `0x${string}`, // Vault address - would be calculated
      abi: VAULT_ABI,
      functionName: 'deposit',
      args: [
        WETH_ADDRESS as `0x${string}`,
        BigInt(depositAmount) * BigInt(10 ** 18)
      ]
    })
  }

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Connect Your Wallet</h1>
          <p className="text-gray-600 mb-8">Please connect your wallet to configure sniper strategies</p>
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
              <span className="ml-4 text-gray-500">/ Sniper</span>
            </div>
            <ConnectButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">The Sniper</h1>
          <p className="text-gray-600">Automatically invest in brand-new liquidity pools the moment they meet your criteria</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Vault Management */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Vault Management</h2>
            <p className="text-gray-600 mb-4">
              Deposit funds to your isolated vault for sniper investments. These funds are kept separate from your main wallet.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Deposit Amount (WETH)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0.5"
                />
              </div>

              <button
                onClick={handleDeposit}
                disabled={isDepositing}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {isDepositing ? 'Depositing...' : 'Deposit to Vault'}
              </button>
            </div>

            {/* Current vault balance would be displayed here */}
            <div className="mt-4 p-3 bg-gray-50 rounded-md">
              <p className="text-sm text-gray-600">Vault Balance: <span className="font-medium">0.0 WETH</span></p>
            </div>
          </div>

          {/* Sniper Configuration */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Sniper Configuration</h2>
            <p className="text-gray-600 mb-4">
              Define your investment criteria for automatic pool discovery and execution.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Minimum Liquidity ($)
                </label>
                <input
                  type="number"
                  value={minLiquidity}
                  onChange={(e) => setMinLiquidity(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="10000"
                />
                <p className="text-xs text-gray-500 mt-1">Only invest in pools with at least this much TVL</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Investment Amount (WETH)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={investmentAmount}
                  onChange={(e) => setInvestmentAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0.05"
                />
                <p className="text-xs text-gray-500 mt-1">Amount to invest in each qualifying pool</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Max Pools Per Day
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={maxPoolsPerDay}
                  onChange={(e) => setMaxPoolsPerDay(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="3"
                />
                <p className="text-xs text-gray-500 mt-1">Safety limit to prevent over-investment</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Paired Asset
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value={WETH_ADDRESS}>WETH</option>
                  <option value="" disabled>More assets coming soon</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Only invest in pools paired against this asset</p>
              </div>

              <button
                onClick={handleArmSniper}
                disabled={isSettingConfig}
                className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {isSettingConfig ? 'Arming Sniper...' : 'Arm the Sniper'}
              </button>
            </div>
          </div>
        </div>

        {/* Current Configuration Display */}
        {sniperConfig && sniperConfig[6] && ( // isActive
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Active Configuration</h2>
            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-600">Min Liquidity</p>
                <p className="font-medium">${Number(sniperConfig[0]) / 1e18}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Investment Amount</p>
                <p className="font-medium">{Number(sniperConfig[2]) / 1e18} WETH</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Max Per Day</p>
                <p className="font-medium">{Number(sniperConfig[3])}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Today's Executions</p>
                <p className="font-medium">{Number(sniperConfig[4])}</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
