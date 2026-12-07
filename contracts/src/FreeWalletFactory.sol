// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FreeWalletEscrow} from "./FreeWalletEscrow.sol";

/**
 * @title FreeWalletFactory
 * @notice Déploie les escrows à adresse déterministe (CREATE2).
 *
 * - L'appelant (Alice) fournit `salt` et les paramètres ; elle paie le gas.
 * - L'adresse est calculable AVANT déploiement via {computeAddress}, ce qui
 *   permet à l'API et au front de la communiquer sans on-chain call.
 * - La factory ne garde aucun état de confiance : elle ne peut ni modifier ni
 *   détourner les escrows.
 */
contract FreeWalletFactory {
    event EscrowCreated(address indexed escrow, address indexed depositor, bytes32 indexed salt);

    /**
     * @notice Calcule l'adresse déterministe d'un escrow.
     */
    function computeAddress(
        address token,
        address depositor,
        bytes32 claimHash,
        uint64 deadline,
        bytes32 orderId,
        bytes32 salt
    ) public view returns (address) {
        bytes memory bytecode = _creationCode(token, depositor, claimHash, deadline, orderId);
        bytes32 hash = keccak256(
            abi.encodePacked(bytes1(0xff), address(this), salt, keccak256(bytecode))
        );
        return address(uint160(uint256(hash)));
    }

    /**
     * @notice Déploie l'escrow (appelé par Alice).
     * @dev `salt` doit être unique par commande (inclut le nonce).
     */
    function createEscrow(
        address token,
        address depositor,
        bytes32 claimHash,
        uint64 deadline,
        bytes32 orderId,
        bytes32 salt
    ) external returns (address escrow) {
        bytes memory bytecode = _creationCode(token, depositor, claimHash, deadline, orderId);
        address predicted = address(
            uint160(uint256(keccak256(
                abi.encodePacked(bytes1(0xff), address(this), salt, keccak256(bytecode))
            )))
        );
        require(predicted.code.length == 0, "already deployed");

        assembly {
            escrow := create2(0, add(bytecode, 0x20), mload(bytecode), salt)
        }
        require(escrow != address(0), "create2 failed");
        emit EscrowCreated(escrow, depositor, salt);
    }

    function _creationCode(
        address token,
        address depositor,
        bytes32 claimHash,
        uint64 deadline,
        bytes32 orderId
    ) internal pure returns (bytes memory) {
        return abi.encodePacked(
            type(FreeWalletEscrow).creationCode,
            abi.encode(token, depositor, claimHash, deadline, orderId)
        );
    }
}
