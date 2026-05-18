# Slither Pre-Deploy Report

- Date: 2026-05-19
- Command: `uvx --from slither-analyzer slither contracts/`
- Exit code: `255`
- Scope: `contracts/`

## Review Status

This report is committed before Base Sepolia deployment. Findings must be reviewed by the human deployer before `make deploy-base-sepolia` is run. No public testnet deployment has been executed by Codex.

## Agent Review Notes

- Actionable Slither findings from the first run were reduced before this report: `reentrancy-no-eth`, `reentrancy-benign`, and `uninitialized-local` no longer appear after moving distribution/staking state updates before external token calls and explicitly initializing reward-plan locals.
- Remaining `unused-return` findings are ignored tuple slots from `ECDSA.tryRecover` and `ModelRegistry.rounds`; the used return values are checked.
- Remaining `calls-loop` findings are expected for per-round participant iteration. Deployment approval should account for practical participant-count gas limits.
- Remaining `reentrancy-events` finding is an event emitted after a trusted `StakingPool.lockUntil` role call; no post-call state write depends on reentrancy.
- Remaining OpenZeppelin `assembly`, `pragma`, `solc-version`, `low-level-calls`, and `naming-convention` findings are dependency/tooling noise under the pinned Foundry Solidity 0.8.24 build.

## Raw Output

```text
'forge clean' running (wd: /Users/odinson/proj/contracts)
'forge config --json' running
'forge build --build-info --skip ./test/** ./script/** --force' running (wd: /Users/odinson/proj/contracts)
INFO:Detectors:
Detector: unused-return
ModelRegistry._requireValidSignature(bytes32,bytes,address) (src/ModelRegistry.sol#133-138) ignores return value by (recovered,recoverError,None) = ECDSA.tryRecover(digest,signature) (src/ModelRegistry.sol#134)
RewardDistributor.distribute(uint256,uint256) (src/RewardDistributor.sol#67-88) ignores return value by (None,participants,datasetSizes,timestamp,None) = modelRegistry.rounds(modelId,roundId) (src/RewardDistributor.sol#70-71)
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation#unused-return
INFO:Detectors:
Detector: calls-loop
RewardDistributor._isRewardEligible(uint256,uint256,address,uint256) (src/RewardDistributor.sol#132-138) has external calls inside a loop: datasetSize > 0 && verificationOracle.verified(modelId,roundId,participant) (src/RewardDistributor.sol#137)
	Calls stack containing the loop:
		RewardDistributor.distribute(uint256,uint256)
		RewardDistributor._verifiedStats(uint256,uint256,address[],uint256[])
RewardDistributor._finalizeDistribution(uint256,uint256,address[],uint256[]) (src/RewardDistributor.sol#140-150) has external calls inside a loop: flt.mint(exactRecipients[i],amounts[i]) (src/RewardDistributor.sol#147)
	Calls stack containing the loop:
		RewardDistributor.distribute(uint256,uint256)
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation/#calls-inside-a-loop
INFO:Detectors:
Detector: reentrancy-events
Reentrancy in VerificationOracle.commitPoT(uint256,uint256,bytes32) (src/VerificationOracle.sol#83-101):
	External calls:
	- stakingPool.lockUntil(msg.sender,block.number + participationLockBlocks) (src/VerificationOracle.sol#98)
	Event emitted after the call(s):
	- PoTCommitted(modelId,roundId,msg.sender,hash) (src/VerificationOracle.sol#100)
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation#reentrancy-vulnerabilities-4
INFO:Detectors:
Detector: assembly
Address._revert(bytes) (lib/openzeppelin-contracts/contracts/utils/Address.sol#146-158) uses assembly
	- INLINE ASM (lib/openzeppelin-contracts/contracts/utils/Address.sol#151-154)
ECDSA.tryRecover(bytes32,bytes) (lib/openzeppelin-contracts/contracts/utils/cryptography/ECDSA.sol#56-73) uses assembly
	- INLINE ASM (lib/openzeppelin-contracts/contracts/utils/cryptography/ECDSA.sol#64-68)
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation#assembly-usage
INFO:Detectors:
Detector: pragma
2 different versions of Solidity are used:
	- Version constraint ^0.8.20 is used by:
		-^0.8.20 (lib/openzeppelin-contracts/contracts/access/AccessControl.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/access/IAccessControl.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/interfaces/draft-IERC6093.sol#3)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/ERC20.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/IERC20.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/extensions/ERC20Burnable.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/extensions/IERC20Metadata.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/extensions/IERC20Permit.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/utils/SafeERC20.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/utils/Address.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/utils/Context.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/utils/ReentrancyGuard.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/utils/cryptography/ECDSA.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/utils/introspection/ERC165.sol#4)
		-^0.8.20 (lib/openzeppelin-contracts/contracts/utils/introspection/IERC165.sol#4)
	- Version constraint ^0.8.24 is used by:
		-^0.8.24 (src/ModelRegistry.sol#2)
		-^0.8.24 (src/RewardDistributor.sol#2)
		-^0.8.24 (src/StakingPool.sol#2)
		-^0.8.24 (src/VerificationOracle.sol#2)
		-^0.8.24 (src/tokens/FLT.sol#2)
		-^0.8.24 (src/tokens/GVT.sol#2)
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation#different-pragma-directives-are-used
INFO:Detectors:
Detector: solc-version
Version constraint ^0.8.20 contains known severe issues (https://solidity.readthedocs.io/en/latest/bugs.html)
	- VerbatimInvalidDeduplication
	- FullInlinerNonExpressionSplitArgumentEvaluationOrder
	- MissingSideEffectsOnSelectorAccess.
It is used by:
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/access/AccessControl.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/access/IAccessControl.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/interfaces/draft-IERC6093.sol#3)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/ERC20.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/IERC20.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/extensions/ERC20Burnable.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/extensions/IERC20Metadata.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/extensions/IERC20Permit.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/token/ERC20/utils/SafeERC20.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/utils/Address.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/utils/Context.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/utils/ReentrancyGuard.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/utils/cryptography/ECDSA.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/utils/introspection/ERC165.sol#4)
	- ^0.8.20 (lib/openzeppelin-contracts/contracts/utils/introspection/IERC165.sol#4)
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation#incorrect-versions-of-solidity
INFO:Detectors:
Detector: low-level-calls
Low level call in SafeERC20._callOptionalReturnBool(IERC20,bytes) (lib/openzeppelin-contracts/contracts/token/ERC20/utils/SafeERC20.sol#110-117):
	- (success,returndata) = address(token).call(data) (lib/openzeppelin-contracts/contracts/token/ERC20/utils/SafeERC20.sol#115)
Low level call in Address.sendValue(address,uint256) (lib/openzeppelin-contracts/contracts/utils/Address.sol#41-50):
	- (success,None) = recipient.call{value: amount}() (lib/openzeppelin-contracts/contracts/utils/Address.sol#46)
Low level call in Address.functionCallWithValue(address,bytes,uint256) (lib/openzeppelin-contracts/contracts/utils/Address.sol#83-89):
	- (success,returndata) = target.call{value: value}(data) (lib/openzeppelin-contracts/contracts/utils/Address.sol#87)
Low level call in Address.functionStaticCall(address,bytes) (lib/openzeppelin-contracts/contracts/utils/Address.sol#95-98):
	- (success,returndata) = target.staticcall(data) (lib/openzeppelin-contracts/contracts/utils/Address.sol#96)
Low level call in Address.functionDelegateCall(address,bytes) (lib/openzeppelin-contracts/contracts/utils/Address.sol#104-107):
	- (success,returndata) = target.delegatecall(data) (lib/openzeppelin-contracts/contracts/utils/Address.sol#105)
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation#low-level-calls
INFO:Detectors:
Detector: naming-convention
Function IERC20Permit.DOMAIN_SEPARATOR() (lib/openzeppelin-contracts/contracts/token/ERC20/extensions/IERC20Permit.sol#89) is not in mixedCase
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation#conformance-to-solidity-naming-conventions
INFO:Slither:contracts/ analyzed (23 contracts with 101 detectors), 15 result(s) found
```
