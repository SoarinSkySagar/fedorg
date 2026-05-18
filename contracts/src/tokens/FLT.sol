// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";

/// @title Federated Learning Token
/// @notice ERC-20 token used for staking and rewards in federated learning rounds.
contract FLT is ERC20, ERC20Burnable, AccessControl {
    /// @notice Role allowed to mint new FLT rewards.
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    /// @notice Declared for protocol-specific mint authorization failures; role checks use OpenZeppelin errors.
    /// @param caller Account that attempted to mint without authorization.
    error UnauthorizedMint(address caller);

    /// @notice Deploys FLT with zero initial supply and assigns the default admin role.
    /// @param admin Account that can administer roles.
    constructor(address admin) ERC20("Federated Learning Token", "FLT") {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @notice Mints FLT to an account.
    /// @param to Recipient of the minted tokens.
    /// @param amount Amount of FLT to mint.
    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        _mint(to, amount);
    }
}
