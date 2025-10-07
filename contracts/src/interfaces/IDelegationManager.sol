// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IDelegationManager
 * @notice MetaMask Delegation Framework interface
 * @dev Based on EIP-7702 and MetaMask delegation specifications
 */
interface IDelegationManager {
    struct Delegation {
        address delegate;
        bytes32[] caveats;
        uint256 salt;
        bytes signature;
    }

    struct Caveat {
        bytes4 enforcer;
        bytes data;
    }

    /**
     * @notice Validates a delegation signature
     * @param delegation The delegation to validate
     * @param delegator The address of the delegator
     * @param hash The hash of the action being delegated
     * @return isValid Whether the delegation is valid
     */
    function validateDelegation(
        Delegation calldata delegation,
        address delegator,
        bytes32 hash
    ) external view returns (bool isValid);

    /**
     * @notice Redeems a delegation
     * @param delegation The delegation to redeem
     * @param delegator The address of the delegator
     */
    function redeemDelegation(Delegation calldata delegation, address delegator) external;

    /**
     * @notice Checks if a delegation has been used
     * @param delegationHash The hash of the delegation
     * @return used Whether the delegation has been used
     */
    function isDelegationUsed(bytes32 delegationHash) external view returns (bool used);
}

