/**
 * DelegationSigner - MetaMask Delegation Framework Integration
 * Implements EIP-712 signing for AutoMON delegations
 */

import { ethers } from 'ethers';

export interface DelegationParams {
  delegate: string;
  delegator: string;
  actionHash: string;
  nonce: number;
  deadline: number;
}

export interface SignedDelegation {
  nonce: number;
  deadline: number;
  signature: string;
}

export class DelegationSigner {
  private domain: {
    name: string;
    version: string;
    chainId: number;
    verifyingContract: string;
  };

  private types = {
    Delegation: [
      { name: 'delegate', type: 'address' },
      { name: 'delegator', type: 'address' },
      { name: 'actionHash', type: 'bytes32' },
      { name: 'nonce', type: 'uint256' },
      { name: 'deadline', type: 'uint256' },
    ],
  };

  constructor(
    chainId: number,
    executorAddress: string
  ) {
    this.domain = {
      name: 'AutoMON',
      version: '1',
      chainId,
      verifyingContract: executorAddress,
    };
  }

  /**
   * Sign a delegation using MetaMask/EIP-712
   * @param signer Ethers signer (wallet)
   * @param params Delegation parameters
   * @returns Signed delegation with signature
   */
  async signDelegation(
    signer: ethers.Signer,
    params: DelegationParams
  ): Promise<SignedDelegation> {
    const signature = await signer.signTypedData(
      this.domain,
      this.types,
      {
        delegate: params.delegate,
        delegator: params.delegator,
        actionHash: params.actionHash,
        nonce: params.nonce,
        deadline: params.deadline,
      }
    );

    return {
      nonce: params.nonce,
      deadline: params.deadline,
      signature,
    };
  }

  /**
   * Create action hash for sniper execution
   * @param user User address
   * @param pool Pool address
   * @param token0 Token0 address
   * @param token1 Token1 address
   * @param fee Pool fee
   * @param liquidity Current liquidity
   * @returns Action hash
   */
  createSniperActionHash(
    user: string,
    pool: string,
    token0: string,
    token1: string,
    fee: number,
    liquidity: string
  ): string {
    return ethers.solidityPackedKeccak256(
      ['string', 'address', 'address', 'address', 'address', 'uint24', 'uint128'],
      ['SNIPER', user, pool, token0, token1, fee, liquidity]
    );
  }

  /**
   * Create action hash for DCA execution
   * @param user User address
   * @param sourceToken Source token address
   * @param targetToken Target token address
   * @param amount Amount to swap
   * @returns Action hash
   */
  createDCAActionHash(
    user: string,
    sourceToken: string,
    targetToken: string,
    amount: string
  ): string {
    return ethers.solidityPackedKeccak256(
      ['string', 'address', 'address', 'address', 'uint256'],
      ['DCA', user, sourceToken, targetToken, amount]
    );
  }

  /**
   * Get current delegation nonce for a user
   * @param executorContract Executor contract instance
   * @param user User address
   * @returns Current nonce
   */
  async getNonce(
    executorContract: ethers.Contract,
    user: string
  ): Promise<number> {
    return await executorContract.getNonce(user);
  }

  /**
   * Validate delegation before submission
   * @param executorContract Executor contract instance
   * @param params Delegation parameters
   * @param signature Delegation signature
   * @returns Whether delegation is valid
   */
  async validateDelegation(
    executorContract: ethers.Contract,
    params: DelegationParams,
    signature: string
  ): Promise<boolean> {
    return await executorContract.validateDelegation(
      params.delegator,
      params.delegate,
      params.actionHash,
      params.nonce,
      params.deadline,
      signature
    );
  }
}

/**
 * Example usage:
 * 
 * ```typescript
 * const signer = await provider.getSigner();
 * const delegationSigner = new DelegationSigner(
 *   41454, // Monad testnet chain ID
 *   executorAddress
 * );
 * 
 * // For sniper execution
 * const actionHash = delegationSigner.createSniperActionHash(
 *   userAddress,
 *   poolAddress,
 *   token0,
 *   token1,
 *   3000, // 0.3% fee
 *   poolLiquidity
 * );
 * 
 * const nonce = await delegationSigner.getNonce(executorContract, userAddress);
 * const deadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
 * 
 * const signedDelegation = await delegationSigner.signDelegation(signer, {
 *   delegate: executorAddress,
 *   delegator: userAddress,
 *   actionHash,
 *   nonce,
 *   deadline
 * });
 * 
 * // Submit to executor
 * await executorContract.executeSniper(
 *   userAddress,
 *   poolAddress,
 *   token0,
 *   token1,
 *   fee,
 *   liquidity,
 *   signedDelegation
 * );
 * ```
 */

