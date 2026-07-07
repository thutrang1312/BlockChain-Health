// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract DiagnosticRegistration {
    struct Diagnostic {
        address walletAddress;
        string diagnosticName;
        string hospitalName;
        string diagnosticLocation;
        string email;
        string hhNumber;
        string password;
    }

    struct LabTestRequest {
        uint256 requestId;
        string hospitalName;
        string doctorHH;
        string doctorName;
        string patientHH;
        string patientName;
        string testType;
        string note;
        address requester;
        uint256 requestedAt;
        bool fulfilled;
    }

    mapping(string => address) private diagnosticAddresses;
    mapping(string => Diagnostic) private diagnostics;
    string[] private diagnosticHHNumbers;
    mapping(string => string[]) private hospitalDiagnosticHHNumbers;
    mapping(string => LabTestRequest[]) private labTestRequestsByHospital;
    LabTestRequest[] private allLabTestRequests;
    uint256 private nextLabTestRequestId = 1;

    event DiagnosticRegistered(string hhNumber, string diagnosticName, address walletAddress);
    event LabTestRequested(
        uint256 indexed requestId,
        string hospitalName,
        string doctorHH,
        string patientHH,
        string testType,
        address requester
    );
    event LabTestRequestFulfilled(uint256 indexed requestId, string hospitalName);

    function registerDiagnostic(
        string memory _diagnosticName,
        string memory _hospitalName,
        string memory _diagnosticLocation,
        string memory _email,
        string memory _hhNumber,
        string memory _password
    ) external {
        require(diagnosticAddresses[_hhNumber] == address(0), "Diagnostic already registered");

        Diagnostic memory newDiagnostic = Diagnostic({
            walletAddress: msg.sender,
            diagnosticName: _diagnosticName,
            hospitalName: _hospitalName,
            diagnosticLocation: _diagnosticLocation,
            email: _email,
            hhNumber: _hhNumber,
            password: _password
        });

        diagnostics[_hhNumber] = newDiagnostic;
        diagnosticAddresses[_hhNumber] = msg.sender;
        diagnosticHHNumbers.push(_hhNumber);
        hospitalDiagnosticHHNumbers[_hospitalName].push(_hhNumber);
        emit DiagnosticRegistered(_hhNumber, _diagnosticName, msg.sender);
    }

    function isRegisteredDiagnostic(string memory _hhNumber) external view returns (bool) {
        return diagnosticAddresses[_hhNumber] != address(0);
    }

    function getDiagnosticDetails(string memory _hhNumber) external view returns (
        address _walletAddress,
        string memory _diagnosticName,
        string memory _hospitalName,
        string memory _diagnosticLocation,
        string memory _email
    ) {
        require(diagnosticAddresses[_hhNumber] != address(0), "Diagnostic not registered");
        require(msg.sender == diagnosticAddresses[_hhNumber], "Only registered diagnostic can view details");
        Diagnostic memory diagnostic = diagnostics[_hhNumber];
        return (
            diagnostic.walletAddress,
            diagnostic.diagnosticName,
            diagnostic.hospitalName,
            diagnostic.diagnosticLocation,
            diagnostic.email
        );
    }

    function validatePassword(string memory _hhNumber, string memory _password) external view returns (bool) {
        require(diagnosticAddresses[_hhNumber] != address(0), "Diagnostic not registered");
        require(msg.sender == diagnosticAddresses[_hhNumber], "Only registered diagnostic can validate password");
        return keccak256(abi.encodePacked(_password)) == keccak256(abi.encodePacked(diagnostics[_hhNumber].password));
    }

    function getDiagnosticsByHospital(string memory _hospitalName)
        external
        view
        returns (
            string[] memory hhNumbers,
            string[] memory diagnosticNames,
            string[] memory locations,
            string[] memory emails
        )
    {
        string[] memory ids = hospitalDiagnosticHHNumbers[_hospitalName];

        hhNumbers = new string[](ids.length);
        diagnosticNames = new string[](ids.length);
        locations = new string[](ids.length);
        emails = new string[](ids.length);

        for (uint256 i = 0; i < ids.length; i++) {
            Diagnostic memory diagnostic = diagnostics[ids[i]];
            hhNumbers[i] = diagnostic.hhNumber;
            diagnosticNames[i] = diagnostic.diagnosticName;
            locations[i] = diagnostic.diagnosticLocation;
            emails[i] = diagnostic.email;
        }
    }

    function getAllDiagnostics()
        external
        view
        returns (
            string[] memory hhNumbers,
            string[] memory diagnosticNames,
            string[] memory hospitalNames,
            string[] memory locations,
            string[] memory emails
        )
    {
        hhNumbers = new string[](diagnosticHHNumbers.length);
        diagnosticNames = new string[](diagnosticHHNumbers.length);
        hospitalNames = new string[](diagnosticHHNumbers.length);
        locations = new string[](diagnosticHHNumbers.length);
        emails = new string[](diagnosticHHNumbers.length);

        for (uint256 i = 0; i < diagnosticHHNumbers.length; i++) {
            Diagnostic memory diagnostic = diagnostics[diagnosticHHNumbers[i]];
            hhNumbers[i] = diagnostic.hhNumber;
            diagnosticNames[i] = diagnostic.diagnosticName;
            hospitalNames[i] = diagnostic.hospitalName;
            locations[i] = diagnostic.diagnosticLocation;
            emails[i] = diagnostic.email;
        }
    }

    function requestLabTest(
        string memory _hospitalName,
        string memory _doctorHH,
        string memory _doctorName,
        string memory _patientHH,
        string memory _patientName,
        string memory _testType,
        string memory _note
    ) external {
        require(bytes(_hospitalName).length > 0, "Hospital is required");
        require(bytes(_doctorHH).length > 0, "Doctor is required");
        require(bytes(_patientHH).length > 0, "Patient is required");
        require(bytes(_testType).length > 0, "Test type is required");

        uint256 requestId = nextLabTestRequestId;
        nextLabTestRequestId += 1;

        LabTestRequest memory newRequest = LabTestRequest({
            requestId: requestId,
            hospitalName: _hospitalName,
            doctorHH: _doctorHH,
            doctorName: _doctorName,
            patientHH: _patientHH,
            patientName: _patientName,
            testType: _testType,
            note: _note,
            requester: msg.sender,
            requestedAt: block.timestamp,
            fulfilled: false
        });

        labTestRequestsByHospital[_hospitalName].push(newRequest);
        allLabTestRequests.push(newRequest);

        emit LabTestRequested(requestId, _hospitalName, _doctorHH, _patientHH, _testType, msg.sender);
    }

    function getLabTestRequestsByHospital(string memory _hospitalName)
        external
        view
        returns (LabTestRequest[] memory)
    {
        return labTestRequestsByHospital[_hospitalName];
    }

    function getAllLabTestRequests()
        external
        view
        returns (LabTestRequest[] memory)
    {
        return allLabTestRequests;
    }

    function markLabTestRequestFulfilled(string memory _hospitalName, uint256 _requestId) external {
        require(bytes(_hospitalName).length > 0, "Hospital is required");
        bool found = false;

        LabTestRequest[] storage requests = labTestRequestsByHospital[_hospitalName];
        for (uint256 i = 0; i < requests.length; i++) {
            if (requests[i].requestId == _requestId) {
                requests[i].fulfilled = true;
                found = true;
                break;
            }
        }

        for (uint256 i = 0; i < allLabTestRequests.length; i++) {
            if (allLabTestRequests[i].requestId == _requestId) {
                allLabTestRequests[i].fulfilled = true;
                found = true;
                break;
            }
        }

        require(found, "Request not found");
        emit LabTestRequestFulfilled(_requestId, _hospitalName);
    }
}
