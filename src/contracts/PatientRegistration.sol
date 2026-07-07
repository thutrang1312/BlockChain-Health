// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract PatientRegistration {

    
    // Cấu trúc thông tin cơ bản của bệnh nhân
    struct Patient {
        address walletAddress;
        string name;
        string dateOfBirth;
        string gender;
        string bloodGroup;
        string homeAddress;
        string email;
        string hhNumber;
        string password;
    }

    event AccessRequested(
        string patientHH,
        string doctorHH,
        string doctorName,
        address requester
    );

    event AccessGranted(
        string patientHH,
        address doctorWallet,
        uint256 expiry
    );

    // Thêm vào sau struct AccessRequest

    struct TestRequest {
        uint256 id;
        string patientHH;
        string doctorHH;
        address doctorWallet;
        string doctorName;
        string testType;        // Loại xét nghiệm yêu cầu
        string notes;           // Ghi chú lâm sàng cho trung tâm
        string diagnosticHH;    // Mã trung tâm được chỉ định
        uint256 requestedAt;
        bool fulfilled;         // Đã có kết quả chưa
        string resultRecordId;  // Index của MedicalRecord kết quả (lưu dạng string)
    }

    // Thêm vào sau các mapping hiện có
    uint256 private testRequestCounter;
    mapping(uint256 => TestRequest) public testRequests;
    mapping(string => uint256[]) private patientTestRequests;   // patientHH => []id
    mapping(string => uint256[]) private diagnosticTestRequests; // diagnosticHH => []id
    mapping(string => uint256[]) private doctorTestRequests;    // doctorHH => []id

    event TestRequested(
        uint256 indexed requestId,
        string patientHH,
        string doctorHH,
        string diagnosticHH,
        string testType
    );
    event TestFulfilled(uint256 indexed requestId, string patientHH);


    // Cấu trúc hồ sơ bệnh án (Kết nối với IPFS)
    struct MedicalRecord {
        string testType;    // Loại xét nghiệm (X-Ray, MRI, Doctor Diagnosis...)
        string results;     // Kết luận của bác sĩ / Nội dung đơn thuốc dạng JSON
        string ipfsHash;    // Mã Hash từ IPFS (Địa chỉ tệp tin phi tập trung)
        uint256 timestamp;  // Thời gian lưu hồ sơ
        string diagnosticCenter; // 👈 THÊM MỚI
        string hospitalName; 
    }

    struct PatientList {
        string patient_number;
        string patient_name;
    }

     enum RequestStatus { Pending, Approved, Rejected }

    struct AccessRequest {
        string doctorHH;
        string doctorName;
        address doctorWallet;
        uint256 requestedAt;
        RequestStatus status;
    }


    mapping(string => bool) public isPatientRegistered;
    mapping(string => Patient) public patients;
    mapping(string => PatientList[]) private Dpermission;
    mapping(string => mapping(string => bool)) public doctorPermissions;

    // Mapping lưu trữ danh sách bệnh án cho từng bệnh nhân dựa trên HH Number
    mapping(string => MedicalRecord[]) private patientMedicalRecords;

    // --- BỔ SUNG: Hệ thống ánh xạ quản lý tự động giữa Bác sĩ và Bệnh nhân ---
    mapping(string => string[]) private doctorPatients; // doctorNumber => mảng các hhNumber bệnh nhân
    mapping(string => mapping(string => bool)) private isPatientLinkedToDoctor; // doctorNumber => hhNumber => trạng thái liên kết
    mapping(string => mapping(address => uint256)) public accessExpiry;


   // ─── MAPPINGS MỚI ─────────────────────────────────────────────────────
    mapping(string => AccessRequest[]) private accessRequests;

    // patientHH => doctorWallet => index+1 (0 = không có yêu cầu pending)
    mapping(string => mapping(address => uint256)) private requestIndex;


    event PatientRegistered(string hhNumber, string name, address walletAddress);
    event MedicalRecordAdded(string indexed hhNumber, string testType, string ipfsHash);
    event PatientLinkedToDoctor(string indexed doctorNumber, string indexed hhNumber);

    // --- CHỨC NĂNG ĐĂNG KÝ ---
    function registerPatient(
        address _walletAddress,
        string memory _name,
        string memory _dateOfBirth,
        string memory _gender,
        string memory _bloodGroup,
        string memory _homeAddress,
        string memory _email,
        string memory _hhNumber,
        string memory _password
    ) external {
        require(!isPatientRegistered[_hhNumber], "Patient already registered");

        Patient memory newPatient = Patient({
            walletAddress: _walletAddress,
            name: _name,
            dateOfBirth: _dateOfBirth,
            gender: _gender,
            bloodGroup: _bloodGroup,
            homeAddress: _homeAddress,
            email: _email,    
            hhNumber: _hhNumber,        
            password: _password
        });

        patients[_hhNumber] = newPatient;
        isPatientRegistered[_hhNumber] = true;
        emit PatientRegistered(_hhNumber, _name, _walletAddress);
    }

    // --- CHỨC NĂNG LƯU TRỮ HỒ SƠ Y TẾ + TỰ ĐỘNG CẬP NHẬT LUỒNG QUẢN LÝ ---
    function addMedicalRecord(
        string memory _hhNumber,
        string memory _doctorNumber, // Thêm tham số mã bác sĩ để kích hoạt luồng liên kết
        string memory _testType,
        string memory _results,
        string memory _ipfsHash,
        string memory _diagnosticCenter, // 👈 THÊM
        string memory _hospitalName 
    ) external {
        require(isPatientRegistered[_hhNumber], "Patient not registered");
        
        // 1. Tạo và đẩy bản ghi mới vào lịch sử của bệnh nhân
        MedicalRecord memory newRecord = MedicalRecord({
            testType: _testType,
            results: _results,
            ipfsHash: _ipfsHash,
            timestamp: block.timestamp,
            diagnosticCenter: _diagnosticCenter, 
            hospitalName: _hospitalName 
        });
        patientMedicalRecords[_hhNumber].push(newRecord);

        // 2. KÍCH HOẠT LUỒNG LUÔN LIÊN KẾT: Nếu bác sĩ chưa từng quản lý bệnh nhân này, tự động lưu vào danh sách
        if (!isPatientLinkedToDoctor[_doctorNumber][_hhNumber]) {
            doctorPatients[_doctorNumber].push(_hhNumber);
            isPatientLinkedToDoctor[_doctorNumber][_hhNumber] = true;
            
            // Đồng bộ sang cả mảng Dpermission cũ để Frontend không bị lỗi hiển thị nếu đang dùng hàm cũ
            Dpermission[_doctorNumber].push(PatientList(_hhNumber, patients[_hhNumber].name));
            doctorPermissions[_hhNumber][_doctorNumber] = true;

            emit PatientLinkedToDoctor(_doctorNumber, _hhNumber);
        }

        emit MedicalRecordAdded(_hhNumber, _testType, _ipfsHash);
    }

function approveAccess(
        string memory _patientHH,
        address _doctorWallet,
        uint256 _durationSeconds
    ) external {
        uint256 idx = requestIndex[_patientHH][_doctorWallet];
        require(idx > 0, "No pending request found");

        accessRequests[_patientHH][idx - 1].status = RequestStatus.Approved;

        uint256 expiry = block.timestamp + _durationSeconds;
        accessExpiry[_patientHH][_doctorWallet] = expiry;

        // Reset để bác sĩ có thể gửi lại sau khi hết hạn
        requestIndex[_patientHH][_doctorWallet] = 0;

        emit AccessGranted(_patientHH, _doctorWallet, expiry);
    }

    

    function hasPendingRequest(
        string memory _patientHH,
        address _doctorWallet
    ) external view returns (bool) {
        return requestIndex[_patientHH][_doctorWallet] > 0;
    }

    // ─── LẤY DANH SÁCH YÊU CẦU ĐANG CHỜ (MỚI) ────────────────────────────
    function getPendingRequests(string memory _patientHH)
        external view
        returns (
            string[] memory doctorHHs,
            string[] memory doctorNames,
            address[] memory wallets,
            uint256[] memory timestamps
        )
        {
        AccessRequest[] memory all = accessRequests[_patientHH];

        uint256 count = 0;
        for (uint i = 0; i < all.length; i++) {
            if (all[i].status == RequestStatus.Pending) count++;
        }

        doctorHHs   = new string[](count);
        doctorNames = new string[](count);
        wallets     = new address[](count);
        timestamps  = new uint256[](count);

        uint256 j = 0;
        for (uint i = 0; i < all.length; i++) {
            if (all[i].status == RequestStatus.Pending) {
                doctorHHs[j]   = all[i].doctorHH;
                doctorNames[j] = all[i].doctorName;
                wallets[j]     = all[i].doctorWallet;
                timestamps[j]  = all[i].requestedAt;
                j++;
            }
        }
    }


    // Hàm lấy danh sách toàn bộ bệnh án của một bệnh nhân (Sẽ dùng .reverse() ở FE)
    function getMedicalRecords(string memory _hhNumber) external view returns (MedicalRecord[] memory) {
        require(isPatientRegistered[_hhNumber], "Patient not registered");
        return patientMedicalRecords[_hhNumber];
    }

    // --- HÀM KIỂM TRA TRẠNG THÁI "ĐANG QUẢN LÝ" CHO FRONTEND ---
    function checkDoctorManagement(string memory _doctorNumber, string memory _hhNumber) external view returns (bool) {
        return isPatientLinkedToDoctor[_doctorNumber][_hhNumber];
    }

    // Lấy danh sách mã bệnh nhân (hhNumber) mà bác sĩ đang quản lý trực tiếp qua luồng lưu bệnh án
    function getPatientsByDoctor(string memory _doctorNumber) external view returns (string[] memory) {
        return doctorPatients[_doctorNumber];
    }

    // --- CÁC HÀM BỔ TRỢ ---
    function isRegisteredPatient(string memory _hhNumber) external view returns (bool) {
        return isPatientRegistered[_hhNumber];
    }
    
    function validatePassword(string memory _hhNumber, string memory _password) external view returns (bool) {
        require(isPatientRegistered[_hhNumber], "Patient not registered");
        return keccak256(abi.encodePacked(_password)) == keccak256(abi.encodePacked(patients[_hhNumber].password));
    }

    function getPatientDetails(string memory _hhNumber) external view returns (
        address walletAddress,
        string memory name,
        string memory dateOfBirth,
        string memory gender,
        string memory bloodGroup,
        string memory homeAddress,
        string memory email
    ) {
        require(isPatientRegistered[_hhNumber], "Patient not registered");
        Patient memory patient = patients[_hhNumber];
        return (patient.walletAddress, patient.name, patient.dateOfBirth, patient.gender, patient.bloodGroup, patient.homeAddress, patient.email);
    }

    // --- QUẢN LÝ PHÂN QUYỀN CHỦ ĐỘNG (GIỮ NGUYÊN ĐỂ DỰ PHÒNG) ---
    function grantPermission(
        string memory _patientNumber,
        string memory _doctorNumber,
        string memory _patientName
    ) external {
        require(!doctorPermissions[_patientNumber][_doctorNumber], "View Access already given to the Doctor!");
        
        bool exists = false;
        for (uint i = 0; i < Dpermission[_doctorNumber].length; i++) {
            if (keccak256(abi.encodePacked(Dpermission[_doctorNumber][i].patient_number)) == keccak256(abi.encodePacked(_patientNumber))) {
                exists = true;
                break;
            }
        }

        if (!exists) {
            Dpermission[_doctorNumber].push(PatientList(_patientNumber, _patientName));
        }
        doctorPermissions[_patientNumber][_doctorNumber] = true;
        isPatientLinkedToDoctor[_doctorNumber][_patientNumber] = true; // Đồng bộ ngược lại hệ thống link tự động
    }


    
    function requestAccess(
        string memory _patientHH,
        string memory _doctorHH,
        string memory _doctorName
    ) external {
        require(isPatientRegistered[_patientHH], "Patient not registered");
        require(requestIndex[_patientHH][msg.sender] == 0, "Request already pending");

        accessRequests[_patientHH].push(AccessRequest({
            doctorHH: _doctorHH,
            doctorName: _doctorName,
            doctorWallet: msg.sender,
            requestedAt: block.timestamp,
            status: RequestStatus.Pending
        }));

        requestIndex[_patientHH][msg.sender] = accessRequests[_patientHH].length;
        emit AccessRequested(_patientHH, _doctorHH, _doctorName, msg.sender);
    }
    
    // ─── BÁC SĨ TẠO YÊU CẦU XÉT NGHIỆM ──────────────────────────────────────
    function requestTest(
        string memory _patientHH,
        string memory _doctorHH,
        string memory _doctorName,
        string memory _testType,
        string memory _notes,
        string memory _diagnosticHH
    ) external returns (uint256) {
        require(isPatientRegistered[_patientHH], "Patient not registered");
        testRequestCounter++;
        uint256 id = testRequestCounter;

        testRequests[id] = TestRequest({
            id: id,
            patientHH: _patientHH,
            doctorHH: _doctorHH,
            doctorWallet: msg.sender,
            doctorName: _doctorName,
            testType: _testType,
            notes: _notes,
            diagnosticHH: _diagnosticHH,
            requestedAt: block.timestamp,
            fulfilled: false,
            resultRecordId: ""
        });

        patientTestRequests[_patientHH].push(id);
        diagnosticTestRequests[_diagnosticHH].push(id);
        doctorTestRequests[_doctorHH].push(id);

        emit TestRequested(id, _patientHH, _doctorHH, _diagnosticHH, _testType);
        return id;
    }

    // ─── TRUNG TÂM ĐÁNH DẤU ĐÃ HOÀN THÀNH ───────────────────────────────────
    function fulfillTestRequest(
        uint256 _requestId,
        string memory _resultRecordId
    ) external {
        TestRequest storage req = testRequests[_requestId];
        require(!req.fulfilled, "Already fulfilled");
        req.fulfilled = true;
        req.resultRecordId = _resultRecordId;
        emit TestFulfilled(_requestId, req.patientHH);
    }

    // ─── LẤY YÊU CẦU THEO TRUNG TÂM ─────────────────────────────────────────
    function getTestRequestsByDiagnostic(string memory _diagnosticHH)
        external view
        returns (uint256[] memory)
    {
        return diagnosticTestRequests[_diagnosticHH];
    }

    // ─── LẤY YÊU CẦU THEO BỆNH NHÂN ─────────────────────────────────────────
    function getTestRequestsByPatient(string memory _patientHH)
        external view
        returns (uint256[] memory)
    {
        return patientTestRequests[_patientHH];
    }

    // ─── LẤY YÊU CẦU THEO BÁC SĨ ────────────────────────────────────────────
    function getTestRequestsByDoctor(string memory _doctorHH)
        external view
        returns (uint256[] memory)
    {
        return doctorTestRequests[_doctorHH];
    }

    // ─── LẤY CHI TIẾT MỘT YÊU CẦU ───────────────────────────────────────────
    function getTestRequest(uint256 _id)
        external view
        returns (
            string memory patientHH,
            string memory doctorHH,
            string memory doctorName,
            string memory testType,
            string memory notes,
            string memory diagnosticHH,
            uint256 requestedAt,
            bool fulfilled,
            string memory resultRecordId
        )
    {
        TestRequest memory r = testRequests[_id];
        return (
            r.patientHH, r.doctorHH, r.doctorName,
            r.testType, r.notes, r.diagnosticHH,
            r.requestedAt, r.fulfilled, r.resultRecordId
        );
    }

    function isPermissionGranted(string memory _patientNumber, string memory _doctorNumber) external view returns (bool) {
        return doctorPermissions[_patientNumber][_doctorNumber];
    }

    function getPatientList(string memory _doctorNumber) public view returns (PatientList[] memory) {
        return Dpermission[_doctorNumber];
    }

    function grantTimedAccess(string memory _patientHH, address _doctor, uint256 _durationInSeconds) external {
        require(isPatientRegistered[_patientHH], "Patient not registered");
        accessExpiry[_patientHH][_doctor] = block.timestamp + _durationInSeconds;
    }

    // Hủy quyền ngay lập tức (đặt về quá khứ)
    function revokeTimedAccess(string memory _patientHH, address _doctor) external {
        accessExpiry[_patientHH][_doctor] = 0;
    }

    // Kiểm tra bác sĩ còn quyền xem không
    function checkTimedAccess(string memory _patientHH, address _doctor) external view returns (bool) {
        return (block.timestamp < accessExpiry[_patientHH][_doctor]);
    }

    // Lấy thời gian hết hạn (để frontend hiển thị đếm ngược)
    function getAccessExpiry(string memory _patientHH, address _doctor) external view returns (uint256) {
        return accessExpiry[_patientHH][_doctor];
    }

    
}