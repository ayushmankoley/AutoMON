// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {AutoMON_Registry} from "./AutoMON_Registry.sol";
import {AutoMON_Vault} from "./AutoMON_Vault.sol";
import {DelegationVerifier} from "./DelegationVerifier.sol";
import {ISwapRouter} from "./interfaces/ISwapRouter.sol";

/**
 * @title AutoMON_Executor
 * @notice Execution engine for automated trades
 * @dev Handles sniper and DCA executions with delegation verification
 */
contract AutoMON_Executor is ReentrancyGuard, DelegationVerifier {
    using SafeERC20 for IERC20;

    AutoMON_Registry public immutable REGISTRY;
    address public immutable WETH;
    ISwapRouter public immutable SWAP_ROUTER;

    // Uniswap V3 Router address (Monad will deploy Uniswap V3)
    // This address should be updated when Monad deploys their Uniswap V3 instance
    address public constant UNISWAP_V3_ROUTER = 0x3aE6D8A282D67893e17AA70ebFFb33EE5aa65893;

    // Events
    event SniperExecuted(address indexed user, address indexed pool, uint256 amountIn, uint256 amountOut);
    event DCAExecuted(address indexed user, uint256 amountIn, uint256 amountOut);

    // Errors
    error InsufficientLiquidity();
    error WrongPairAsset();
    error ExecutionFailed();
    error TransferFailed();
    error SwapFailed();
    error InvalidRouter();

    // Delegation parameters for execution
    struct DelegationParams {
        uint256 nonce;
        uint256 deadline;
        bytes signature;
    }

    constructor(address _registry, address _weth, address _swapRouter) {
        if (_swapRouter == address(0)) revert InvalidRouter();
        
        REGISTRY = AutoMON_Registry(_registry);
        WETH = _weth;
        SWAP_ROUTER = ISwapRouter(_swapRouter);
    }

    /**
     * @notice Execute sniper trade with MetaMask delegation
     * @param user User address (delegator)
     * @param pool Uniswap V3 pool address
     * @param token0 Token0 address
     * @param token1 Token1 address
     * @param fee Pool fee
     * @param currentLiquidity Current pool liquidity
     * @param delegationParams Delegation parameters (nonce, deadline, signature)
     */
    function executeSniper(
        address user,
        address pool,
        address token0,
        address token1,
        uint24 fee,
        uint128 currentLiquidity,
        DelegationParams calldata delegationParams
    ) external nonReentrant {
        // Create action hash for this specific sniper execution
        bytes32 actionHash = keccak256(
            abi.encodePacked(
                "SNIPER",
                user,
                pool,
                token0,
                token1,
                fee,
                currentLiquidity
            )
        );

        // Verify MetaMask delegation with EIP-712 signature
        _verifyDelegation(
            user, // delegator
            msg.sender, // delegate (executor)
            actionHash,
            delegationParams.nonce,
            delegationParams.deadline,
            delegationParams.signature
        );

        // Get user configuration and validate
        AutoMON_Registry.SniperConfig memory config = REGISTRY.getSniperConfig(user);
        require(config.isActive, "Strategy not active");
        require(REGISTRY.canExecuteSniper(user), "Cannot execute sniper");
        require(currentLiquidity >= config.minLiquidity, "Insufficient liquidity");

        // Validate paired asset and determine tokens
        require(
            token0 == config.pairedAsset || token1 == config.pairedAsset,
            "Wrong paired asset"
        );
        address investmentToken = token0 == config.pairedAsset ? token0 : token1;
        address outputToken = token0 == config.pairedAsset ? token1 : token0;

        // Vault operations
        {
            address vaultAddress = _getVaultAddress(user);
            AutoMON_Vault vault = AutoMON_Vault(vaultAddress);

            uint256 vaultBalance = vault.getBalance(investmentToken);
            require(vaultBalance >= config.investmentAmount, "Insufficient vault balance");

            vault.executeWithdrawal(investmentToken, config.investmentAmount, address(this));
        }

        // Execute swap via Uniswap V3
        uint256 amountOut = _swapExactInputSingle(
            investmentToken,
            outputToken,
            fee,
            config.investmentAmount,
            0, // minimum output amount (slippage protection recommended)
            user // recipient receives output tokens
        );

        // Record execution and emit event
        REGISTRY.recordSniperExecution(user, pool, config.investmentAmount);
        emit SniperExecuted(user, pool, config.investmentAmount, amountOut);
    }

    /**
     * @notice Execute DCA trade with MetaMask delegation
     * @param user User address (delegator)
     * @param delegationParams Delegation parameters (nonce, deadline, signature)
     */
    function executeDCA(address user, DelegationParams calldata delegationParams) external nonReentrant {
        // Get user configuration
        AutoMON_Registry.DCAConfig memory config = REGISTRY.getDCAConfig(user);

        // Create action hash for this specific DCA execution
        bytes32 actionHash = keccak256(
            abi.encodePacked(
                "DCA",
                user,
                config.sourceToken,
                config.targetToken,
                config.amount
            )
        );

        // Verify MetaMask delegation with EIP-712 signature
        _verifyDelegation(
            user, // delegator
            msg.sender, // delegate (executor)
            actionHash,
            delegationParams.nonce,
            delegationParams.deadline,
            delegationParams.signature
        );

        // Validate strategy is active
        require(config.isActive, "Strategy not active");

        // Check if execution is allowed
        require(REGISTRY.canExecuteDCA(user), "Cannot execute DCA");

        // Check user balance
        uint256 userBalance = IERC20(config.sourceToken).balanceOf(user);
        require(userBalance >= config.amount, "Insufficient balance");

        // Transfer tokens from user to this contract
        IERC20(config.sourceToken).safeTransferFrom(user, address(this), config.amount);

        // Execute swap via Uniswap V3 (using 0.3% fee pool by default)
        uint256 amountOut = _swapExactInputSingle(
            config.sourceToken,
            config.targetToken,
            3000, // 0.3% fee
            config.amount,
            0, // minimum output amount (slippage protection recommended)
            user // recipient receives output tokens
        );

        // Record execution
        REGISTRY.recordDCAExecution(user, config.amount);

        emit DCAExecuted(user, config.amount, amountOut);
    }

    /**
     * @notice Execute exact input swap via Uniswap V3 SwapRouter
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param fee Pool fee tier
     * @param amountIn Amount to swap
     * @param amountOutMin Minimum output amount (slippage protection)
     * @param recipient Address to receive output tokens
     * @return amountOut Actual output amount
     */
    function _swapExactInputSingle(
        address tokenIn,
        address tokenOut,
        uint24 fee,
        uint256 amountIn,
        uint256 amountOutMin,
        address recipient
    ) internal returns (uint256 amountOut) {
        // Approve the router to spend tokenIn using SafeERC20
        IERC20(tokenIn).forceApprove(address(SWAP_ROUTER), amountIn);

        // Prepare swap parameters
        ISwapRouter.ExactInputSingleParams memory params = ISwapRouter.ExactInputSingleParams({
            tokenIn: tokenIn,
            tokenOut: tokenOut,
            fee: fee,
            recipient: recipient,
            deadline: block.timestamp + 300, // 5 minute deadline
            amountIn: amountIn,
            amountOutMinimum: amountOutMin,
            sqrtPriceLimitX96: 0 // No price limit
        });

        // Execute the swap
        try SWAP_ROUTER.exactInputSingle(params) returns (uint256 _amountOut) {
            amountOut = _amountOut;
        } catch {
            revert SwapFailed();
        }

        // Reset approval to 0
        IERC20(tokenIn).forceApprove(address(SWAP_ROUTER), 0);
    }


    /**
     * @notice Get vault address for user (simplified)
     * @param user User address
     * @return Vault address
     */
    function _getVaultAddress(address user) internal pure returns (address) {
        // In production, this would be a factory pattern or registry lookup
        // For now, return a deterministic address based on user
        return address(uint160(uint256(keccak256(abi.encodePacked("vault", user)))));
    }

    /**
     * @notice Emergency withdraw any stuck tokens (only registry owner)
     * @param token Token address
     * @param amount Amount to withdraw
     */
    function emergencyWithdraw(address token, uint256 amount) external {
        require(msg.sender == REGISTRY.owner(), "Only owner");
        IERC20(token).safeTransfer(msg.sender, amount);
    }
    
    /**
     * @notice Receive ETH for WETH wrapping
     */
    receive() external payable {}
}
