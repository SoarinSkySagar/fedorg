// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";
import {Test} from "forge-std/Test.sol";

import {FLT} from "../src/tokens/FLT.sol";

contract FLTTest is Test {
    FLT private token;

    address private admin = address(0xA11CE);
    address private minter = address(0xB0B);
    address private holder = address(0xCAFE);
    address private recipient = address(0xD00D);
    address private spender = address(0xF00D);

    event Transfer(address indexed from, address indexed to, uint256 value);

    function setUp() public {
        token = new FLT(admin);
        bytes32 minterRole = token.MINTER_ROLE();
        vm.prank(admin);
        token.grantRole(minterRole, minter);
    }

    function test_constructor_withKnownAdmin_grantsDefaultAdminRole() public view {
        assertTrue(token.hasRole(token.DEFAULT_ADMIN_ROLE(), admin));
        assertEq(token.name(), "Federated Learning Token");
        assertEq(token.symbol(), "FLT");
        assertEq(token.decimals(), 18);
        assertEq(token.totalSupply(), 0);
    }

    function test_mint_byMinter_succeedsAndEmitsTransfer() public {
        uint256 amount = 42 ether;

        vm.expectEmit(true, true, false, true, address(token));
        emit Transfer(address(0), holder, amount);

        vm.prank(minter);
        token.mint(holder, amount);

        assertEq(token.balanceOf(holder), amount);
        assertEq(token.totalSupply(), amount);
    }

    function test_mint_byNonMinter_revertsWithAccessControlUnauthorizedAccount() public {
        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector, holder, token.MINTER_ROLE()
            )
        );

        vm.prank(holder);
        token.mint(holder, 1 ether);
    }

    function test_burn_byHolder_succeedsAndEmitsTransferToZeroAddress() public {
        uint256 amount = 10 ether;
        vm.prank(minter);
        token.mint(holder, amount);

        vm.expectEmit(true, true, false, true, address(token));
        emit Transfer(holder, address(0), amount);

        vm.prank(holder);
        token.burn(amount);

        assertEq(token.balanceOf(holder), 0);
        assertEq(token.totalSupply(), 0);
    }

    function test_transfer_betweenAccounts_updatesBalances() public {
        uint256 amount = 10 ether;
        uint256 transferAmount = 4 ether;
        vm.prank(minter);
        token.mint(holder, amount);

        vm.prank(holder);
        assertTrue(token.transfer(recipient, transferAmount));

        assertEq(token.balanceOf(holder), amount - transferAmount);
        assertEq(token.balanceOf(recipient), transferAmount);
    }

    function test_approveAndTransferFrom_updatesAllowanceAndBalances() public {
        uint256 amount = 10 ether;
        uint256 allowance = 6 ether;
        uint256 transferAmount = 4 ether;
        vm.prank(minter);
        token.mint(holder, amount);

        vm.prank(holder);
        assertTrue(token.approve(spender, allowance));

        vm.prank(spender);
        assertTrue(token.transferFrom(holder, recipient, transferAmount));

        assertEq(token.allowance(holder, spender), allowance - transferAmount);
        assertEq(token.balanceOf(holder), amount - transferAmount);
        assertEq(token.balanceOf(recipient), transferAmount);
    }

    /// forge-config: default.fuzz.runs = 1000
    function testFuzz_mint_toAnyAddressWithinSupplyBounds_setsBalanceToAmount(address to, uint256 amount) public {
        vm.assume(to != address(0));
        FLT freshToken = new FLT(admin);
        bytes32 minterRole = freshToken.MINTER_ROLE();
        vm.prank(admin);
        freshToken.grantRole(minterRole, minter);

        vm.prank(minter);
        freshToken.mint(to, amount);

        assertEq(freshToken.balanceOf(to), amount);
        assertEq(freshToken.totalSupply(), amount);
    }
}
