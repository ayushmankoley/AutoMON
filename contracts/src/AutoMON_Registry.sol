// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AutoMON_Registry
 * @notice On-chain database for storing user strategy configurations
 * @dev Stores Sniper and Accumulator configurations for all users
 */
contract AutoMON_Registry is Ownable {
    // Sniper strategy configuration
    struct SniperConfig {
        uint256 minLiquidity;        // Minimum TVL required ($ value)
        address pairedAsset;         // Asset to pair against (e.g., wETH)
        uint256 investmentAmount;    // Amount to invest per pool (in wei)
        uint256 maxPoolsPerDay;      // Maximum pools to snipe per day
        uint256 poolsSnipedToday;    // Counter for today's executions
        uint256 lastExecutionDay;    // Timestamp of last execution (days since epoch)
        bool isActive;               // Whether strategy is active
    }

    // DCA strategy configuration
    struct DCAConfig {
        address sourceToken;         // Token to sell (e.g., USDC)
        address targetToken;         // Token to buy (e.g., wETH)
        uint256 amount;              // Amount to sell per execution
        uint256 frequency;           // Execution frequency in seconds
        uint256 lastExecuted;        // Timestamp of last execution
        bool isActive;               // Whether strategy is active
    }

    // State variables
    mapping(address => SniperConfig) public sniperConfigs;
    mapping(address => DCAConfig) public dcaConfigs;

    address public executor;         // Address allowed to execute trades

    // Events
    event SniperArmed(address indexed user, uint256 minLiquidity, address pairedAsset, uint256 investmentAmount, uint256 maxPoolsPerDay);
    event SniperRevoked(address indexed user);
    event SniperExecuted(address indexed user, address indexed pool, uint256 amount);
    event DCAArmed(address indexed user, address sourceToken, address targetToken, uint256 amount, uint256 frequency);
    event DCARevoked(address indexed user);
    event DCAExecuted(address indexed user, uint256 amount);

    // Errors
    error OnlyExecutor();
    error StrategyNotActive();
    error DailyLimitExceeded();

    modifier onlyExecutor() {
        if (msg.sender != executor) revert OnlyExecutor();
        _;
    }

    constructor(address _executor) Ownable(msg.sender) {
        executor = _executor;
    }

    /**
     * @notice Set sniper configuration for a user
     * @param user User address
     * @param minLiquidity Minimum liquidity required
     * @param pairedAsset Asset to pair against
     * @param investmentAmount Amount to invest per pool
     * @param maxPoolsPerDay Maximum pools per day
     */
    function setSniperConfig(
        address user,
        uint256 minLiquidity,
        address pairedAsset,
        uint256 investmentAmount,
        uint256 maxPoolsPerDay
    ) external onlyOwner {
        sniperConfigs[user] = SniperConfig({
            minLiquidity: minLiquidity,
            pairedAsset: pairedAsset,
            investmentAmount: investmentAmount,
            maxPoolsPerDay: maxPoolsPerDay,
            poolsSnipedToday: 0,
            lastExecutionDay: 0,
            isActive: true
        });

        emit SniperArmed(user, minLiquidity, pairedAsset, investmentAmount, maxPoolsPerDay);
    }

    /**
     * @notice Set DCA configuration for a user
     * @param user User address
     * @param sourceToken Token to sell
     * @param targetToken Token to buy
     * @param amount Amount to sell per execution
     * @param frequency Execution frequency in seconds
     */
    function setDCAConfig(
        address user,
        address sourceToken,
        address targetToken,
        uint256 amount,
        uint256 frequency
    ) external onlyOwner {
        dcaConfigs[user] = DCAConfig({
            sourceToken: sourceToken,
            targetToken: targetToken,
            amount: amount,
            frequency: frequency,
            lastExecuted: 0,
            isActive: true
        });

        emit DCAArmed(user, sourceToken, targetToken, amount, frequency);
    }

    /**
     * @notice Revoke sniper configuration
     * @param user User address
     */
    function revokeSniperConfig(address user) external {
        require(msg.sender == user || msg.sender == owner(), "Unauthorized");
        sniperConfigs[user].isActive = false;
        emit SniperRevoked(user);
    }

    /**
     * @notice Revoke DCA configuration
     * @param user User address
     */
    function revokeDCAConfig(address user) external {
        require(msg.sender == user || msg.sender == owner(), "Unauthorized");
        dcaConfigs[user].isActive = false;
        emit DCARevoked(user);
    }

    /**
     * @notice Record sniper execution (called by executor)
     * @param user User address
     * @param pool Pool address
     * @param amount Amount invested
     */
    function recordSniperExecution(address user, address pool, uint256 amount) external onlyExecutor {
        SniperConfig storage config = sniperConfigs[user];
        if (!config.isActive) revert StrategyNotActive();

        uint256 currentDay = block.timestamp / 1 days;
        if (config.lastExecutionDay != currentDay) {
            config.poolsSnipedToday = 1;
            config.lastExecutionDay = currentDay;
        } else {
            if (config.poolsSnipedToday >= config.maxPoolsPerDay) revert DailyLimitExceeded();
            config.poolsSnipedToday++;
        }

        emit SniperExecuted(user, pool, amount);
    }

    /**
     * @notice Record DCA execution (called by executor)
     * @param user User address
     * @param amount Amount sold
     */
    function recordDCAExecution(address user, uint256 amount) external onlyExecutor {
        DCAConfig storage config = dcaConfigs[user];
        if (!config.isActive) revert StrategyNotActive();

        config.lastExecuted = block.timestamp;
        emit DCAExecuted(user, amount);
    }

    /**
     * @notice Check if sniper execution is allowed
     * @param user User address
     * @return Whether execution is allowed
     */
    function canExecuteSniper(address user) external view returns (bool) {
        SniperConfig storage config = sniperConfigs[user];
        if (!config.isActive) return false;

        uint256 currentDay = block.timestamp / 1 days;
        if (config.lastExecutionDay != currentDay) {
            return true;
        }

        return config.poolsSnipedToday < config.maxPoolsPerDay;
    }

    /**
     * @notice Check if DCA execution is allowed
     * @param user User address
     * @return Whether execution is allowed
     */
    function canExecuteDCA(address user) external view returns (bool) {
        DCAConfig storage config = dcaConfigs[user];
        if (!config.isActive) return false;

        return block.timestamp >= config.lastExecuted + config.frequency;
    }

    /**
     * @notice Get sniper configuration for a user
     * @param user User address
     * @return Sniper configuration
     */
    function getSniperConfig(address user) external view returns (SniperConfig memory) {
        return sniperConfigs[user];
    }

    /**
     * @notice Get DCA configuration for a user
     * @param user User address
     * @return DCA configuration
     */
    function getDCAConfig(address user) external view returns (DCAConfig memory) {
        return dcaConfigs[user];
    }

    /**
     * @notice Update executor address
     * @param _executor New executor address
     */
    function setExecutor(address _executor) external onlyOwner {
        executor = _executor;
    }
}
