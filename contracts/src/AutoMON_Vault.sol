// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AutoMON_Vault
 * @notice Per-user isolated vault for Sniper funds
 * @dev Each user deploys their own vault to hold speculation funds
 */
contract AutoMON_Vault is Ownable, ReentrancyGuard {
    // Executor contract address that can execute trades
    address public executor;

    // Events
    event Deposited(address indexed user, address indexed token, uint256 amount);
    event Withdrawn(address indexed user, address indexed token, uint256 amount);
    event ExecutorUpdated(address indexed oldExecutor, address indexed newExecutor);

    // Errors
    error OnlyExecutor();
    error InsufficientBalance();
    error TransferFailed();

    modifier onlyExecutor() {
        if (msg.sender != executor) revert OnlyExecutor();
        _;
    }

    constructor(address _executor) Ownable(msg.sender) {
        executor = _executor;
    }

    /**
     * @notice Deposit tokens into the vault
     * @param token Token address to deposit
     * @param amount Amount to deposit
     */
    function deposit(address token, uint256 amount) external nonReentrant {
        if (amount == 0) revert();

        bool success = IERC20(token).transferFrom(msg.sender, address(this), amount);
        if (!success) revert TransferFailed();

        emit Deposited(msg.sender, token, amount);
    }

    /**
     * @notice Withdraw tokens from the vault (only owner)
     * @param token Token address to withdraw
     * @param amount Amount to withdraw
     */
    function withdraw(address token, uint256 amount) external onlyOwner nonReentrant {
        uint256 balance = IERC20(token).balanceOf(address(this));
        if (balance < amount) revert InsufficientBalance();

        bool success = IERC20(token).transfer(msg.sender, amount);
        if (!success) revert TransferFailed();

        emit Withdrawn(msg.sender, token, amount);
    }

    /**
     * @notice Execute withdrawal (only callable by executor with valid delegation)
     * @param token Token address to withdraw
     * @param amount Amount to withdraw
     * @param to Recipient address
     */
    function executeWithdrawal(
        address token,
        uint256 amount,
        address to
    ) external onlyExecutor nonReentrant {
        uint256 balance = IERC20(token).balanceOf(address(this));
        if (balance < amount) revert InsufficientBalance();

        bool success = IERC20(token).transfer(to, amount);
        if (!success) revert TransferFailed();

        emit Withdrawn(owner(), token, amount);
    }

    /**
     * @notice Update executor address (only owner)
     * @param _executor New executor address
     */
    function setExecutor(address _executor) external onlyOwner {
        address oldExecutor = executor;
        executor = _executor;
        emit ExecutorUpdated(oldExecutor, _executor);
    }

    /**
     * @notice Get balance of a token in the vault
     * @param token Token address
     * @return Balance of the token
     */
    function getBalance(address token) external view returns (uint256) {
        return IERC20(token).balanceOf(address(this));
    }
}
