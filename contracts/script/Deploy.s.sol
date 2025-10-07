// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {AutoMON_Registry} from "../src/AutoMON_Registry.sol";
import {AutoMON_Executor} from "../src/AutoMON_Executor.sol";

contract Deploy is Script {
    function run() external {
        vm.startBroadcast();

        // Monad testnet addresses (update these when Monad deploys infrastructure)
        address weth = vm.envOr("WETH_ADDRESS", address(0x760AfE86e5de5fa0Ee542fc7B7B713e1c5425701));
        address uniswapV3Router = vm.envOr("UNISWAP_V3_ROUTER", address(0x3aE6D8A282D67893e17AA70ebFFb33EE5aa65893));
        address pimlicoPaymaster = vm.envOr("PIMLICO_PAYMASTER", address(0));

        console.log("Deploying AutoMON to Monad...");
        console.log("WETH Address:", weth);
        console.log("Uniswap V3 Router:", uniswapV3Router);

        // Deploy Registry
        AutoMON_Registry registry = new AutoMON_Registry(address(0));
        console.log("AutoMON_Registry deployed at:", address(registry));

        // Deploy Executor with Uniswap V3 Router integration
        AutoMON_Executor executor = new AutoMON_Executor(
            address(registry),
            weth,
            uniswapV3Router
        );
        console.log("AutoMON_Executor deployed at:", address(executor));

        // Set executor in registry
        registry.setExecutor(address(executor));
        console.log("Executor registered in Registry");

        // Transfer ownership to deployer
        registry.transferOwnership(msg.sender);
        console.log("Ownership transferred to:", msg.sender);

        vm.stopBroadcast();

        // Log configuration summary
        console.log("\n=== Deployment Summary ===");
        console.log("Network: Monad Testnet");
        console.log("Registry:", address(registry));
        console.log("Executor:", address(executor));
        console.log("WETH:", weth);
        console.log("Uniswap V3 Router:", uniswapV3Router);
        if (pimlicoPaymaster != address(0)) {
            console.log("Pimlico Paymaster:", pimlicoPaymaster);
        }
        console.log("========================\n");
    }
}
