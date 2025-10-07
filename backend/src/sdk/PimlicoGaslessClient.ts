/**
 * PimlicoGaslessClient - Pimlico ERC-4337 Integration for Gasless Transactions
 * Enables users to execute trades without holding native tokens for gas
 */

import { ethers } from 'ethers';

export interface UserOperation {
  sender: string;
  nonce: string;
  initCode: string;
  callData: string;
  callGasLimit: string;
  verificationGasLimit: string;
  preVerificationGas: string;
  maxFeePerGas: string;
  maxPriorityFeePerGas: string;
  paymasterAndData: string;
  signature: string;
}

export interface PimlicoConfig {
  apiKey: string;
  chainId: number;
  bundlerUrl: string;
  paymasterUrl: string;
}

export class PimlicoGaslessClient {
  private config: PimlicoConfig;
  private provider: ethers.JsonRpcProvider;

  constructor(config: PimlicoConfig) {
    this.config = config;
    this.provider = new ethers.JsonRpcProvider(config.bundlerUrl);
  }

  /**
   * Sponsor a UserOperation via Pimlico Paymaster
   * @param userOp Unsigned user operation
   * @returns Sponsored user operation with paymaster data
   */
  async sponsorUserOperation(userOp: Partial<UserOperation>): Promise<UserOperation> {
    const response = await fetch(this.config.paymasterUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'pm_sponsorUserOperation',
        params: [userOp, {
          entryPoint: '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789', // EntryPoint v0.6
        }],
      }),
    });

    const data = await response.json();
    
    if (data.error) {
      throw new Error(`Pimlico error: ${data.error.message}`);
    }

    return {
      ...userOp,
      paymasterAndData: data.result.paymasterAndData,
      callGasLimit: data.result.callGasLimit,
      verificationGasLimit: data.result.verificationGasLimit,
      preVerificationGas: data.result.preVerificationGas,
    } as UserOperation;
  }

  /**
   * Submit UserOperation to bundler
   * @param userOp Signed user operation
   * @returns UserOperation hash
   */
  async sendUserOperation(userOp: UserOperation): Promise<string> {
    const response = await fetch(this.config.bundlerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_sendUserOperation',
        params: [userOp, '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789'],
      }),
    });

    const data = await response.json();
    
    if (data.error) {
      throw new Error(`Bundler error: ${data.error.message}`);
    }

    return data.result;
  }

  /**
   * Wait for UserOperation to be mined
   * @param userOpHash UserOperation hash
   * @returns Transaction receipt
   */
  async waitForUserOperation(userOpHash: string): Promise<any> {
    const maxAttempts = 60;
    let attempts = 0;

    while (attempts < maxAttempts) {
      const response = await fetch(this.config.bundlerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getUserOperationReceipt',
          params: [userOpHash],
        }),
      });

      const data = await response.json();

      if (data.result) {
        return data.result;
      }

      // Wait 2 seconds before next attempt
      await new Promise(resolve => setTimeout(resolve, 2000));
      attempts++;
    }

    throw new Error('UserOperation not mined after 2 minutes');
  }

  /**
   * Estimate gas for UserOperation
   * @param userOp User operation
   * @returns Gas estimates
   */
  async estimateUserOperationGas(userOp: Partial<UserOperation>): Promise<{
    callGasLimit: string;
    verificationGasLimit: string;
    preVerificationGas: string;
  }> {
    const response = await fetch(this.config.bundlerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_estimateUserOperationGas',
        params: [userOp, '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789'],
      }),
    });

    const data = await response.json();
    
    if (data.error) {
      throw new Error(`Gas estimation error: ${data.error.message}`);
    }

    return data.result;
  }

  /**
   * Check if an address can be sponsored (paymaster eligibility)
   * @param address User address
   * @returns Whether address is eligible for sponsorship
   */
  async canSponsor(address: string): Promise<boolean> {
    try {
      const response = await fetch(this.config.paymasterUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'pm_getPaymasterStubData',
          params: [{
            sender: address,
          }],
        }),
      });

      const data = await response.json();
      return !data.error;
    } catch {
      return false;
    }
  }
}

/**
 * Example usage with AutoMON:
 * 
 * ```typescript
 * const pimlicoClient = new PimlicoGaslessClient({
 *   apiKey: process.env.PIMLICO_API_KEY!,
 *   chainId: 41454, // Monad testnet
 *   bundlerUrl: 'https://api.pimlico.io/v2/monad-testnet/rpc?apikey=' + process.env.PIMLICO_API_KEY,
 *   paymasterUrl: 'https://api.pimlico.io/v2/monad-testnet/rpc?apikey=' + process.env.PIMLICO_API_KEY,
 * });
 * 
 * // Check if user can use gasless transactions
 * const canUseGasless = await pimlicoClient.canSponsor(userAddress);
 * 
 * if (canUseGasless) {
 *   // Build UserOperation for sniper execution
 *   const userOp = {
 *     sender: userAddress,
 *     nonce: await getNonce(userAddress),
 *     callData: executorInterface.encodeFunctionData('executeSniper', [...]),
 *     // ... other fields
 *   };
 *   
 *   // Sponsor it
 *   const sponsoredOp = await pimlicoClient.sponsorUserOperation(userOp);
 *   
 *   // Sign and submit
 *   const signedOp = await signUserOperation(sponsoredOp);
 *   const userOpHash = await pimlicoClient.sendUserOperation(signedOp);
 *   
 *   // Wait for confirmation
 *   const receipt = await pimlicoClient.waitForUserOperation(userOpHash);
 *   console.log('Gasless transaction mined:', receipt);
 * }
 * ```
 */

