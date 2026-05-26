// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract KryptoSafe {
    struct Deposit { address owner; uint256 amount; uint256 unlockAt; string label; bool withdrawn; }
    Deposit[] public deposits;
    mapping(address => uint256[]) private myDeposits;
    event Deposited(uint256 indexed id, address indexed owner, uint256 amount);
    event Withdrawn(uint256 indexed id);
    function deposit(string calldata label, uint256 unlockAt) external payable returns (uint256 id) {
        require(msg.value > 0, "Need ETH");
        require(unlockAt > block.timestamp, "Future only");
        id = deposits.length;
        deposits.push(Deposit(msg.sender, msg.value, unlockAt, label, false));
        myDeposits[msg.sender].push(id);
        emit Deposited(id, msg.sender, msg.value);
    }
    function withdraw(uint256 id) external {
        Deposit storage d = deposits[id];
        require(d.owner == msg.sender && !d.withdrawn && block.timestamp >= d.unlockAt, "Cannot withdraw");
        d.withdrawn = true;
        payable(msg.sender).transfer(d.amount);
        emit Withdrawn(id);
    }
    function getDeposit(uint256 id) external view returns (address owner, uint256 amount, uint256 unlockAt, string memory label, bool withdrawn) {
        Deposit storage d = deposits[id];
        return (d.owner, d.amount, d.unlockAt, d.label, d.withdrawn);
    }
    function getMyDeposits() external view returns (uint256[] memory) { return myDeposits[msg.sender]; }
    function totalDeposits() external view returns (uint256) { return deposits.length; }
}
