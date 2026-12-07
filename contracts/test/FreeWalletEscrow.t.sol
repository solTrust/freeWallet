// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {FreeWalletEscrow} from "../src/FreeWalletEscrow.sol";
import {FreeWalletFactory} from "../src/FreeWalletFactory.sol";

/// @dev Minimal ERC20 for tests.
contract MockUSDC {
    mapping(address => uint256) public balanceOf;
    function mint(address to, uint256 amount) external { balanceOf[to] += amount; }
    function transfer(address to, uint256 amount) external returns (bool) {
        balanceOf[msg.sender] -= amount; balanceOf[to] += amount; return true;
    }
    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        balanceOf[from] -= amount; balanceOf[to] += amount; return true;
    }
    function approve(address, uint256) external returns (bool) { return true; }
}

contract FreeWalletEscrowTest is Test {
    MockUSDC usdc;
    FreeWalletFactory factory;
    address alice = address(0xA11CE);
    address bob = address(0xB0B);

    function setUp() public {
        usdc = new MockUSDC();
        factory = new FreeWalletFactory();
    }

    function _deploy() internal returns (FreeWalletEscrow) {
        bytes32 claimHash = keccak256(bytes("secret-code"));
        uint64 deadline = uint64(block.timestamp + 30 days);
        bytes32 salt = keccak256("order-1");
        address predicted = factory.computeAddress(
            address(usdc), alice, claimHash, deadline, keccak256("order"), salt
        );
        vm.prank(alice);
        address escrow = factory.createEscrow(
            address(usdc), alice, claimHash, deadline, keccak256("order"), salt
        );
        assertEq(escrow, predicted, "address deterministic");
        return FreeWalletEscrow(escrow);
    }

    function test_deposit_and_claim() public {
        FreeWalletEscrow e = _deploy();
        usdc.mint(alice, 50e6);
        vm.startPrank(alice);
        e.deposit(50e6);
        vm.stopPrank();
        assertEq(uint256(e.state()), uint256(FreeWalletEscrow.State.Funded));

        vm.prank(bob);
        e.claim(bytes("secret-code"), bob);
        assertEq(usdc.balanceOf(bob), 50e6);
    }

    function test_refund_after_deadline() public {
        FreeWalletEscrow e = _deploy();
        usdc.mint(alice, 50e6);
        vm.prank(alice);
        e.deposit(50e6);

        vm.warp(block.timestamp + 31 days);
        e.refund();
        assertEq(usdc.balanceOf(alice), 50e6);
    }

    function test_wrong_preimage_reverts() public {
        FreeWalletEscrow e = _deploy();
        usdc.mint(alice, 50e6);
        vm.prank(alice);
        e.deposit(50e6);

        vm.prank(bob);
        vm.expectRevert(FreeWalletEscrow.InvalidPreimage.selector);
        e.claim(bytes("wrong"), bob);
    }

    function test_only_depositor_can_deposit() public {
        FreeWalletEscrow e = _deploy();
        vm.prank(bob);
        vm.expectRevert(FreeWalletEscrow.NotDepositor.selector);
        e.deposit(50e6);
    }
}
