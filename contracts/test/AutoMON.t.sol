// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/mocks/token/ERC20Mock.sol";
import {AutoMON_Registry} from "../src/AutoMON_Registry.sol";
import {AutoMON_Executor} from "../src/AutoMON_Executor.sol";
import {AutoMON_Vault} from "../src/AutoMON_Vault.sol";

contract MockSwapRouter {
    // Mock Uniswap V3 Router for testing
    function exactInputSingle(
        ISwapRouter.ExactInputSingleParams calldata params
    ) external returns (uint256) {
        // Transfer input tokens from sender
        IERC20(params.tokenIn).transferFrom(msg.sender, address(this), params.amountIn);
        
        // Mock: return 95% of input (simulate 5% slippage)
        uint256 amountOut = params.amountIn * 95 / 100;
        
        // Mint output tokens to recipient (in real scenario, Uniswap would provide these)
        ERC20Mock(params.tokenOut).mint(params.recipient, amountOut);
        
        return amountOut;
    }
}

interface ISwapRouter {
    struct ExactInputSingleParams {
        address tokenIn;
        address tokenOut;
        uint24 fee;
        address recipient;
        uint256 deadline;
        uint256 amountIn;
        uint256 amountOutMinimum;
        uint160 sqrtPriceLimitX96;
    }
}

contract AutoMONTest is Test {
    AutoMON_Registry registry;
    AutoMON_Executor executor;
    AutoMON_Vault vault;
    ERC20Mock wethToken;
    ERC20Mock usdcToken;
    MockSwapRouter mockRouter;

    address owner = address(1);
    address user = address(2);
    address delegate = address(3);

    function setUp() public {
        vm.startPrank(owner);

        // Deploy mock tokens
        wethToken = new ERC20Mock();
        usdcToken = new ERC20Mock();
        
        // Mint tokens to owner
        wethToken.mint(owner, 1000000 ether);
        usdcToken.mint(owner, 1000000 ether);

        // Deploy mock swap router
        mockRouter = new MockSwapRouter();

        // Deploy contracts
        registry = new AutoMON_Registry(address(0));
        executor = new AutoMON_Executor(
            address(registry),
            address(wethToken),
            address(mockRouter)
        );
        registry.setExecutor(address(executor));

        vault = new AutoMON_Vault(address(executor));

        vm.stopPrank();
    }

    function testRegistrySetup() public view {
        assertEq(address(registry.executor()), address(executor));
        assertEq(registry.owner(), owner);
    }

    function testVaultDeposit() public {
        vm.startPrank(user);

        // Transfer tokens from owner to user
        vm.stopPrank();
        vm.prank(owner);
        wethToken.transfer(user, 100 ether);
        vm.startPrank(user);

        // Approve vault to spend tokens
        wethToken.approve(address(vault), 10 ether);

        // Deposit to vault
        vault.deposit(address(wethToken), 10 ether);

        assertEq(vault.getBalance(address(wethToken)), 10 ether);

        vm.stopPrank();
    }

    function testSniperConfig() public {
        vm.prank(owner);

        registry.setSniperConfig(
            user,
            10000 ether, // minLiquidity
            address(wethToken), // pairedAsset
            0.05 ether, // investmentAmount
            3 // maxPoolsPerDay
        );

        AutoMON_Registry.SniperConfig memory config = registry.getSniperConfig(user);
        assertEq(config.minLiquidity, 10000 ether);
        assertEq(config.pairedAsset, address(wethToken));
        assertEq(config.investmentAmount, 0.05 ether);
        assertEq(config.maxPoolsPerDay, 3);
        assertTrue(config.isActive);
    }

    function testDelegationNonce() public view {
        uint256 nonce = executor.getNonce(user);
        assertEq(nonce, 0);
    }

    function testDelegationDomainSeparator() public view {
        bytes32 separator = executor.getDomainSeparator();
        assertTrue(separator != bytes32(0));
    }

    function testDCAConfig() public {
        vm.prank(owner);

        registry.setDCAConfig(
            user,
            address(usdcToken), // source
            address(wethToken), // target
            100 ether, // amount
            86400 // frequency (1 day)
        );

        AutoMON_Registry.DCAConfig memory config = registry.getDCAConfig(user);
        assertEq(config.sourceToken, address(usdcToken));
        assertEq(config.targetToken, address(wethToken));
        assertEq(config.amount, 100 ether);
        assertEq(config.frequency, 86400);
        assertTrue(config.isActive);
    }

    function testCanExecuteDCA() public {
        vm.prank(owner);

        registry.setDCAConfig(
            user,
            address(usdcToken),
            address(wethToken),
            100 ether,
            86400
        );

        // Initially should not be able to execute since lastExecuted is 0 and block.timestamp is 1
        // Need to warp time forward
        vm.warp(block.timestamp + 86400); // Warp 1 day forward
        
        bool canExecute = registry.canExecuteDCA(user);
        assertTrue(canExecute); // Should be able to execute after time has passed
    }
}
