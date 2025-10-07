// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title DelegationVerifier
 * @notice Verifies MetaMask delegations with EIP-712 signatures
 * @dev Implements MetaMask delegation framework for gasless transactions
 */
contract DelegationVerifier {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    // EIP-712 Domain
    bytes32 private constant DOMAIN_TYPEHASH = 
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");
    
    bytes32 private constant DELEGATION_TYPEHASH = 
        keccak256("Delegation(address delegate,address delegator,bytes32 actionHash,uint256 nonce,uint256 deadline)");

    string public constant NAME = "AutoMON";
    string public constant VERSION = "1";

    // Nonces for replay protection
    mapping(address => uint256) public nonces;
    
    // Used delegation hashes
    mapping(bytes32 => bool) public usedDelegations;

    // Events
    event DelegationExecuted(address indexed delegator, address indexed delegate, bytes32 actionHash, uint256 nonce);

    // Errors
    error InvalidSignature();
    error DelegationExpired();
    error DelegationAlreadyUsed();
    error InvalidNonce();

    /**
     * @notice Get current nonce for a delegator
     * @param delegator Address of the delegator
     * @return Current nonce
     */
    function getNonce(address delegator) external view returns (uint256) {
        return nonces[delegator];
    }

    /**
     * @notice Get EIP-712 domain separator
     * @return Domain separator hash
     */
    function getDomainSeparator() public view returns (bytes32) {
        return keccak256(
            abi.encode(
                DOMAIN_TYPEHASH,
                keccak256(bytes(NAME)),
                keccak256(bytes(VERSION)),
                block.chainid,
                address(this)
            )
        );
    }

    /**
     * @notice Verify and consume a delegation
     * @param delegator Address that created the delegation
     * @param delegate Address that can execute the delegation
     * @param actionHash Hash of the action to perform
     * @param nonce Nonce for replay protection
     * @param deadline Expiration timestamp
     * @param signature EIP-712 signature
     */
    function _verifyDelegation(
        address delegator,
        address delegate,
        bytes32 actionHash,
        uint256 nonce,
        uint256 deadline,
        bytes memory signature
    ) internal {
        // Check deadline
        if (block.timestamp > deadline) revert DelegationExpired();

        // Check nonce
        if (nonce != nonces[delegator]) revert InvalidNonce();

        // Build EIP-712 hash
        bytes32 structHash = keccak256(
            abi.encode(
                DELEGATION_TYPEHASH,
                delegate,
                delegator,
                actionHash,
                nonce,
                deadline
            )
        );

        bytes32 digest = keccak256(
            abi.encodePacked(
                "\x19\x01",
                getDomainSeparator(),
                structHash
            )
        );

        // Verify signature
        address recoveredSigner = digest.recover(signature);
        if (recoveredSigner != delegator) revert InvalidSignature();

        // Check if already used
        bytes32 delegationHash = keccak256(
            abi.encodePacked(delegator, delegate, actionHash, nonce)
        );
        if (usedDelegations[delegationHash]) revert DelegationAlreadyUsed();

        // Mark as used and increment nonce
        usedDelegations[delegationHash] = true;
        nonces[delegator]++;

        emit DelegationExecuted(delegator, delegate, actionHash, nonce);
    }

    /**
     * @notice Check if a delegation is valid without consuming it
     * @param delegator Address that created the delegation
     * @param delegate Address that can execute the delegation
     * @param actionHash Hash of the action to perform
     * @param nonce Nonce for replay protection
     * @param deadline Expiration timestamp
     * @param signature EIP-712 signature
     * @return isValid Whether the delegation is valid
     */
    function validateDelegation(
        address delegator,
        address delegate,
        bytes32 actionHash,
        uint256 nonce,
        uint256 deadline,
        bytes memory signature
    ) external view returns (bool isValid) {
        // Check deadline
        if (block.timestamp > deadline) return false;

        // Check nonce
        if (nonce != nonces[delegator]) return false;

        // Build EIP-712 hash
        bytes32 structHash = keccak256(
            abi.encode(
                DELEGATION_TYPEHASH,
                delegate,
                delegator,
                actionHash,
                nonce,
                deadline
            )
        );

        bytes32 digest = keccak256(
            abi.encodePacked(
                "\x19\x01",
                getDomainSeparator(),
                structHash
            )
        );

        // Verify signature
        address recoveredSigner = digest.recover(signature);
        if (recoveredSigner != delegator) return false;

        // Check if already used
        bytes32 delegationHash = keccak256(
            abi.encodePacked(delegator, delegate, actionHash, nonce)
        );
        if (usedDelegations[delegationHash]) return false;

        return true;
    }
}

