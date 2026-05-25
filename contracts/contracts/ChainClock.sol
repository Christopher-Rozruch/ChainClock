// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ChainClock {
    struct Alarm {
        address owner;
        string label;
        uint256 triggerAt;
        bool triggered;
        bool cancelled;
        uint256 createdAt;
    }

    Alarm[] public alarms;
    mapping(address => uint256[]) private myAlarms;

    function setAlarm(string calldata label, uint256 triggerAt) external returns (uint256) {
        require(triggerAt > block.timestamp, "Must be future");
        uint256 id = alarms.length;
        alarms.push(Alarm(msg.sender, label, triggerAt, false, false, block.timestamp));
        myAlarms[msg.sender].push(id);
        return id;
    }

    function trigger(uint256 id) external {
        Alarm storage a = alarms[id];
        require(block.timestamp >= a.triggerAt, "Not time yet");
        require(!a.triggered, "Already triggered");
        require(!a.cancelled, "Cancelled");
        a.triggered = true;
    }

    function cancel(uint256 id) external {
        Alarm storage a = alarms[id];
        require(a.owner == msg.sender, "Not owner");
        require(!a.triggered, "Already triggered");
        a.cancelled = true;
    }

    function getAlarm(uint256 id) external view returns (Alarm memory) { return alarms[id]; }
    function getMyAlarms() external view returns (uint256[] memory) { return myAlarms[msg.sender]; }
    function getPending() external view returns (Alarm[] memory) {
        uint256 total = alarms.length;
        uint256 count = 0;
        for (uint256 i = 0; i < total; i++) {
            if (!alarms[i].triggered && !alarms[i].cancelled && block.timestamp >= alarms[i].triggerAt) count++;
        }
        Alarm[] memory result = new Alarm[](count);
        uint256 idx = 0;
        for (uint256 i = 0; i < total; i++) {
            if (!alarms[i].triggered && !alarms[i].cancelled && block.timestamp >= alarms[i].triggerAt) {
                result[idx++] = alarms[i];
            }
        }
        return result;
    }
    function totalAlarms() external view returns (uint256) { return alarms.length; }
}
