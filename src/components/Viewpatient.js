import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Web3 from "web3";
import NavBar_Logout from "./NavBar_Logout";
import PatientRegistration from "../build/contracts/PatientRegistration.json";
import DiagnosticRegistration from "../build/contracts/DiagnosticRegistration.json";
import DoctorRegistration from "../build/contracts/DoctorRegistration.json";
import {
  decryptFileBuffer,
  concatAsyncIterable,
  importAesKeyFromBase64,
} from "../utils/cryptoUtils";
import { create } from "ipfs-http-client";

const IPFS_GATEWAY = "http://localhost:8080/ipfs/";
const ipfs = create("http://localhost:5001/api/v0");

const ViewPatient = () => {
  const { hhNumber, patientHH } = useParams();
  const navigate = useNavigate();

  const [contract, setContract] = useState(null);
  const [diagnosticContract, setDiagnosticContract] = useState(null);
  const [doctorContract, setDoctorContract] = useState(null);
  const [accounts, setAccounts] = useState([]);

  const [patientInfo, setPatientInfo] = useState(null);
  const [medicalRecords, setMedicalRecords] = useState([]);

  const [symptoms, setSymptoms] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [prescription, setPrescription] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [activeTab, setActiveTab] = useState("records");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isAlreadyManaged, setIsAlreadyManaged] = useState(false);
  const [accessStatus, setAccessStatus] = useState(null);
  const [accessExpiry, setAccessExpiry] = useState(null);
  const [referencingRecord, setReferencingRecord] = useState(null);

  const [hasPendingReq, setHasPendingReq] = useState(false);
  const [isRejected, setIsRejected] = useState(false);
  const [doctorName, setDoctorName] = useState("");
  const [doctorHospital, setDoctorHospital] = useState("");
  const [matchingDiagnosticCenters, setMatchingDiagnosticCenters] = useState([]);
  const [isPollingAccess, setIsPollingAccess] = useState(false);
  const [labRequest, setLabRequest] = useState({
    testType: "",
    note: "",
  });
  const [isRequestingLab, setIsRequestingLab] = useState(false);
  const [labRequestSuccess, setLabRequestSuccess] = useState(false);
  

  // ✅ States cho file đã giải mã
  const [decryptedFileUrls, setDecryptedFileUrls] = useState({}); // cid -> blob url

  const FileViewer = ({ url }) => {
    const [isImageError, setIsImageError] = useState(false);
    if (isImageError) {
      return <iframe src={url} title="PDF Viewer" className="w-full h-96 border-0" />;
    }
    return (
      <img
        src={url}
        alt="Kết quả xét nghiệm"
        className="w-full object-contain max-h-96"
        onError={() => setIsImageError(true)}
      />
    );
  };

  // ─── Khởi tạo Blockchain ───────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      if (!window.ethereum) {
        alert("Vui lòng cài đặt MetaMask.");
        return;
      }
      try {
        const web3Instance = new Web3(window.ethereum);
        const userAccounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        setAccounts(userAccounts);

        const networkId = await web3Instance.eth.net.getId();
        const deployedNetwork = PatientRegistration.networks[networkId];

        if (!deployedNetwork) {
          alert("Hợp đồng chưa được triển khai trên mạng này. Hãy chạy truffle migrate!");
          return;
        }

        const instance = new web3Instance.eth.Contract(
          PatientRegistration.abi,
          deployedNetwork.address
        );
        setContract(instance);

        const diagnosticNetwork = DiagnosticRegistration.networks[networkId];
        if (diagnosticNetwork) {
          setDiagnosticContract(
            new web3Instance.eth.Contract(
              DiagnosticRegistration.abi,
              diagnosticNetwork.address
            )
          );
        }

        const doctorNetwork = DoctorRegistration.networks[networkId];
        if (doctorNetwork) {
          setDoctorContract(
            new web3Instance.eth.Contract(
              DoctorRegistration.abi,
              doctorNetwork.address
            )
          );
        }
      } catch (err) {
        console.error("Lỗi khởi tạo blockchain:", err);
      }
    };
    init();
  }, []);

  // ─── Tải thông tin bệnh nhân & hồ sơ y tế ────────────────────────────────
// ─── Tải thông tin bệnh nhân & hồ sơ y tế ────────────────────────────────
useEffect(() => {
  const fetchData = async () => {
    if (!contract || !patientHH || !hhNumber || !accounts[0]) return;

    try {
      setIsLoading(true);

      const isReg = await contract.methods.isRegisteredPatient(patientHH).call();
      if (!isReg) {
        alert("Bệnh nhân không tồn tại trên Blockchain.");
        navigate(-1);
        return;
      }

      try {
        const granted = await contract.methods
          .checkDoctorManagement(hhNumber, patientHH)
          .call();
        setIsAlreadyManaged(granted);
      } catch {
        setIsAlreadyManaged(false);
      }

      const details = await contract.methods.getPatientDetails(patientHH).call();
      setPatientInfo({
        walletAddress: details[0],
        name: details[1],
        dateOfBirth: details[2],
        gender: details[3],
        bloodGroup: details[4],
        homeAddress: details[5],
        email: details[6],
      });

      // ─── Kiểm tra time-bound access ───────────────────────────────────
      let hasAccess = false;
      try {
        hasAccess = await contract.methods
          .checkTimedAccess(patientHH, accounts[0])
          .call();
        setAccessStatus(hasAccess);

        const expiry = await contract.methods
          .getAccessExpiry(patientHH, accounts[0])
          .call();
        setAccessExpiry(Number(expiry));
      } catch {
        setAccessStatus(false);
        hasAccess = false;
      }

      if (!hasAccess) {
      try {
        const pending = await contract.methods
          .hasPendingRequest(patientHH, accounts[0])
          .call();
        setHasPendingReq(pending);

        // ✅ Nếu không pending → có thể đã bị từ chối hoặc chưa gửi
        // Kiểm tra thêm bằng cách xem expiry = 0 và không pending
        if (!pending) {
          const expiry = await contract.methods
            .getAccessExpiry(patientHH, accounts[0])
            .call();
          // expiry = 0 nghĩa là chưa từng được cấp hoặc đã bị từ chối
          setIsRejected(Number(expiry) === 0);
        }
      } catch {
        setHasPendingReq(false);
      }
      setIsLoading(false);
      return;
    }

      const records = await contract.methods.getMedicalRecords(patientHH).call();
      setMedicalRecords(records);

      if (records && records.length > 0) {
        setSelectedRecord(records[records.length - 1]);
      }
    } catch (err) {
      console.error("Lỗi tải dữ liệu:", err);
    } finally {
      setIsLoading(false);
    }
  };

  fetchData();
}, [contract, patientHH, hhNumber, navigate, accounts]);

  // Đọc thông tin bác sĩ để gửi yêu cầu xét nghiệm tới đúng bệnh viện.
  useEffect(() => {
    const fetchDoctorInfo = async () => {
      const fallbackName = localStorage.getItem("doctorName") || `Bác sĩ ${hhNumber}`;
      setDoctorName(fallbackName);

      if (!doctorContract || !hhNumber) return;

      try {
        const details = await doctorContract.methods
          .getDoctorDetails(hhNumber)
          .call({ from: accounts[0] });
        setDoctorName((details[1] || fallbackName).trim());
        setDoctorHospital((details[2] || "").trim());
      } catch (err) {
        console.warn("Không thể tải thông tin bệnh viện của bác sĩ:", err);
      }
    };

    fetchDoctorInfo();
  }, [doctorContract, hhNumber, accounts]);

  useEffect(() => {
    const normalizeHospitalName = (value) =>
      (value || "").trim().replace(/\s+/g, " ").toLowerCase();

    const loadDiagnosticCenters = async () => {
      if (!diagnosticContract || !doctorHospital) {
        setMatchingDiagnosticCenters([]);
        return;
      }

      try {
        let centers = [];

        if (diagnosticContract.methods.getDiagnosticsByHospital) {
          const byHospital = await diagnosticContract.methods
            .getDiagnosticsByHospital(doctorHospital)
            .call();

          centers = (byHospital.hhNumbers || byHospital[0] || []).map((hh, index) => ({
            hhNumber: hh,
            name: (byHospital.diagnosticNames || byHospital[1] || [])[index] || "",
            location: (byHospital.locations || byHospital[2] || [])[index] || "",
            email: (byHospital.emails || byHospital[3] || [])[index] || "",
            hospitalName: doctorHospital,
          }));
        }

        if (diagnosticContract.methods.getAllDiagnostics) {
          const all = await diagnosticContract.methods.getAllDiagnostics().call();
          const allCenters = (all.hhNumbers || all[0] || []).map((hh, index) => ({
            hhNumber: hh,
            name: (all.diagnosticNames || all[1] || [])[index] || "",
            hospitalName: (all.hospitalNames || all[2] || [])[index] || "",
            location: (all.locations || all[3] || [])[index] || "",
            email: (all.emails || all[4] || [])[index] || "",
          }));

          const normalizedHospital = normalizeHospitalName(doctorHospital);
          const normalizedMatches = allCenters.filter(
            (center) => normalizeHospitalName(center.hospitalName) === normalizedHospital
          );

          const merged = new Map();
          [...centers, ...normalizedMatches].forEach((center) => {
            if (center.hhNumber) merged.set(center.hhNumber, center);
          });
          centers = Array.from(merged.values());
        }

        setMatchingDiagnosticCenters(centers);
      } catch (err) {
        console.warn("Không thể tải danh sách trung tâm xét nghiệm theo bệnh viện:", err);
        setMatchingDiagnosticCenters([]);
      }
    };

    loadDiagnosticCenters();
  }, [diagnosticContract, doctorHospital]);

 

  const refreshAccessStatus = async () => {
    if (!contract || !patientHH || !accounts[0]) return false;
    try {
      const hasAccess = await contract.methods
        .checkTimedAccess(patientHH, accounts[0])
        .call();
      setAccessStatus(hasAccess);

      if (hasAccess) {
        const expiry = await contract.methods
          .getAccessExpiry(patientHH, accounts[0])
          .call();
        setAccessExpiry(Number(expiry));

        const records = await contract.methods.getMedicalRecords(patientHH).call();
        setMedicalRecords(records);
        if (records && records.length > 0) {
          setSelectedRecord(records[records.length - 1]);
        }
        return true;
      }
      return false;
    } catch (err) {
      console.warn("Lỗi khi kiểm tra quyền truy cập:", err);
      return false;
    }
  };

  useEffect(() => {
    if (!contract || !patientHH || !accounts[0] || !hasPendingReq || accessStatus === true) {
      return;
    }

    setIsPollingAccess(true);
    const interval = setInterval(async () => {
      const granted = await refreshAccessStatus();
      if (granted) {
        clearInterval(interval);
      }
    }, 5000);

    return () => {
      clearInterval(interval);
      setIsPollingAccess(false);
    };
  }, [contract, patientHH, accounts, hasPendingReq, accessStatus]);

  // ─── Lưu kết luận chẩn đoán lên Blockchain ───────────────────────────────
  const handleSaveDiagnosis = async () => {
    if (!diagnosis.trim()) {
      alert("Vui lòng nhập kết luận chẩn đoán.");
      return;
    }

    setIsSaving(true);
    try {
      const combinedResults = JSON.stringify({
        symptoms,
        diagnosis,
        prescription,
        savedBy: `Bác sĩ mã ${hhNumber}`,
        timestamp: new Date().toISOString(),
        referencedTest: referencingRecord ? {
        testType: referencingRecord.testType,
        timestamp: referencingRecord.timestamp,
        ipfsHash: referencingRecord.ipfsHash,

        // ✅ thêm 2 dòng này để bên Kết luận vẫn biết file gốc là ảnh/PDF và có metadata mã hóa
        fileType: referencingRecord.fileType,
        results: referencingRecord.results,

        diagnosticCenter: referencingRecord.diagnosticCenter,
        hospitalName: referencingRecord.hospitalName
      } : null
      });

      await contract.methods
        .addMedicalRecord(patientHH, hhNumber, "Doctor Diagnosis", combinedResults, "", "", "")
        .send({ from: accounts[0], gas: 3000000 });

      setSaveSuccess(true);
      setSymptoms("");
      setDiagnosis("");
      setPrescription("");
      setReferencingRecord(null);
      setIsAlreadyManaged(true);

      const updated = await contract.methods.getMedicalRecords(patientHH).call();
      setMedicalRecords(updated);
      if (updated.length > 0) setSelectedRecord(updated[updated.length - 1]);

      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      console.error("Lỗi lưu chẩn đoán:", err);
      alert("Lỗi Blockchain: " + (err.message || "Giao dịch thất bại"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestLabTest = async (event) => {
    event.preventDefault();

    if (!diagnosticContract || !accounts[0]) {
      alert("Chưa kết nối được hợp đồng trung tâm xét nghiệm.");
      return;
    }

    const targetHospital = doctorHospital.trim();

    if (!targetHospital) {
      alert("Chưa xác định được bệnh viện của bác sĩ. Vui lòng kiểm tra hồ sơ bác sĩ.");
      return;
    }

    if (!labRequest.testType.trim()) {
      alert("Vui lòng chọn hoặc nhập loại xét nghiệm cần yêu cầu.");
      return;
    }

    setIsRequestingLab(true);
    setLabRequestSuccess(false);

    try {
      await diagnosticContract.methods
        .requestLabTest(
          targetHospital,
          hhNumber,
          doctorName.trim(),
          patientHH,
          (patientInfo?.name || "").trim(),
          labRequest.testType.trim(),
          labRequest.note.trim()
        )
        .send({ from: accounts[0], gas: 3000000 });

      setLabRequest({ testType: "", note: "" });
      setLabRequestSuccess(true);
      setTimeout(() => setLabRequestSuccess(false), 4000);
    } catch (err) {
      console.error("Lỗi gửi yêu cầu xét nghiệm:", err);
      alert("Không thể gửi yêu cầu xét nghiệm: " + (err.message || "Giao dịch thất bại"));
    } finally {
      setIsRequestingLab(false);
    }
  };

  const formatTimestamp = (ts) => {
    if (!ts) return "N/A";
    return new Date(Number(ts) * 1000).toLocaleString("vi-VN");
  };

  const getRecordIcon = (testType) => {
    if (!testType) return "📄";
    const t = testType.toLowerCase();
    if (t.includes("x-ray") || t.includes("xquang")) return "🩻";
    if (t.includes("mri")) return "🧠";
    if (t.includes("blood") || t.includes("máu")) return "🩸";
    if (t.includes("ultrasound") || t.includes("siêu âm")) return "📡";
    if (t.includes("diagnosis") || t.includes("chẩn đoán")) return "📝";
    return "📄";
  };

  const parseResults = (results) => {
    if (!results) return null;
    try {
      const parsed = JSON.parse(results);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    } catch {
      // Nếu không phải JSON, trả về null để hiển thị raw string bên ngoài
    }
    return null;
  };

  const findSharedAesKey = (encryptedCID) => {
    const directKey = localStorage.getItem(`ehr_file_key_${patientHH}_${encryptedCID}`);
    if (directKey) return directKey;

    const doctorWallet = accounts[0]?.toLowerCase();
    if (!doctorWallet) return null;

    const sharedKeyName = `ehr_decryption_${patientHH}_${doctorWallet}`;
    const sharedRaw = localStorage.getItem(sharedKeyName);
    if (!sharedRaw) return null;

    try {
      const shared = JSON.parse(sharedRaw);
      const expiresAt = Number(shared.expiresAt || 0);
      if (expiresAt && expiresAt < Math.floor(Date.now() / 1000)) {
        localStorage.removeItem(sharedKeyName);
        return null;
      }

      return shared.keys?.[encryptedCID] || null;
    } catch (err) {
      console.warn("Không đọc được gói khóa giải mã đã chia sẻ:", err);
      return null;
    }
  };

  // ✅ Hàm giải mã file từ IPFS
  // ✅ Hàm giải mã file từ IPFS cho bác sĩ xem
const handleDecryptFile = async (record) => {
  if (!record.ipfsHash) {
    alert("Không thể giải mã: thiếu IPFS hash.");
    return;
  }

  try {
    const parsed = parseResults(record.results) || {};
    const encryption = parsed.encryption || {};

    // CID file mã hóa
    const encryptedCID = encryption.encryptedCID || record.ipfsHash;

    // DEMO: lấy AES key trực tiếp hoặc từ gói key bệnh nhân đã chia sẻ cho ví bác sĩ.
    const keyBase64 =
      findSharedAesKey(encryptedCID) ||
      (encryptedCID !== record.ipfsHash ? findSharedAesKey(record.ipfsHash) : null);

    if (!keyBase64) {
      alert(
        "Không tìm thấy AES key để giải mã. Bệnh nhân cần duyệt quyền xem hồ sơ cho đúng ví bác sĩ trên trình duyệt đang giữ khóa file, sau đó bác sĩ tải lại trang và giải mã lại."
      );
      return;
    }

    console.log("Đang tải file mã hóa từ IPFS...");

    // Tải file .enc từ IPFS
    const encryptedBytes = await concatAsyncIterable(ipfs.cat(encryptedCID));

    // Import AES key từ base64
    const aesKey = await importAesKeyFromBase64(keyBase64);

    // Giải mã file
    const decryptedBytes = await decryptFileBuffer(encryptedBytes, aesKey);

    // Lấy MIME type gốc để hiển thị đúng ảnh/PDF
    const originalMimeType =
      encryption.originalMimeType ||
      record.fileType ||
      "image/jpeg";

    const blob = new Blob([decryptedBytes], {
      type: originalMimeType,
    });

    const url = URL.createObjectURL(blob);

    setDecryptedFileUrls((prev) => ({
      ...prev,
      [record.ipfsHash]: url,
      [encryptedCID]: url,
    }));

    alert("✅ Giải mã thành công!");
  } catch (err) {
    console.error("Lỗi giải mã:", err);
    alert("❌ Giải mã thất bại. File có thể bị sửa hoặc thiếu khóa.");
  }
};
// ✅ Component hiển thị file IPFS thống nhất cho cả Hồ sơ xét nghiệm và Kê đơn & Kết luận
const EncryptedRecordFileViewer = ({ record, title = "File Đính Kèm (IPFS)", compact = false }) => {
  if (!record?.ipfsHash) return null;

  const parsed = parseResults(record.results) || {};
  const mime =
    parsed.encryption?.originalMimeType ||
    record.fileType ||
    "";

  const fileUrl = decryptedFileUrls[record.ipfsHash];
  const frameHeight = compact ? "h-60" : "h-96";
  const imageHeight = compact ? "max-h-60" : "max-h-96";

  return (
    <div className={`${compact ? "bg-gray-900 border border-gray-700 rounded-xl overflow-hidden p-3" : ""} space-y-3`}>
      <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
        {title}
      </p>

      {fileUrl ? (
        <div className="space-y-3">
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 flex items-center gap-2">
            <span>✅</span>
            <p className="text-xs text-green-400">File đã được giải mã</p>
          </div>

          <div className="bg-black/40 rounded-2xl overflow-hidden border border-gray-700 flex justify-center items-center">
            {mime.includes("pdf") ? (
              <iframe
                src={fileUrl}
                title="PDF đã giải mã"
                className={`w-full ${frameHeight} border-0`}
              />
            ) : (
              <img
                src={fileUrl}
                alt="File đã giải mã"
                className={`w-full object-contain ${imageHeight}`}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span>🔒</span>
              <p className="text-xs text-yellow-400">
                File này đang được mã hóa AES-GCM. Cần giải mã trước khi xem.
              </p>
            </div>

            <button
              onClick={() => handleDecryptFile(record)}
              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded transition-all flex-shrink-0"
            >
              🔑 Giải mã để xem
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between bg-gray-900/50 rounded-xl px-4 py-3 gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">
            IPFS Hash
          </p>
          <p className="font-mono text-xs text-cyan-400 mt-0.5 break-all">
            {record.ipfsHash}
          </p>
        </div>

        <a
          href={fileUrl || `${IPFS_GATEWAY}${record.ipfsHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-xs text-gray-300 transition-all"
        >
          {fileUrl ? "Mở file đã giải mã ↗" : "Tải file mã hóa ↗"}
        </a>
      </div>
    </div>
  );
};

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex flex-col">
        <NavBar_Logout />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border-4 border-cyan-500/20"></div>
            <div className="absolute inset-0 rounded-full border-4 border-t-cyan-400 animate-spin"></div>
          </div>
          <p className="text-gray-400 font-mono text-sm tracking-widest animate-pulse">
            ĐANG TRUY XUẤT SỔ CÁI BLOCKCHAIN...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans">
      <NavBar_Logout />

      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* ── Header bệnh nhân (luôn hiển thị nếu có info) ── */}
        <div className="flex flex-col md:flex-row gap-4 mb-6 mt-2">
          <button
            onClick={() => navigate(-1)}
            className="self-start flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-xl text-sm transition-all"
          >
            ← Quay lại
          </button>

          {patientInfo && (
            <div className="flex-1 bg-gray-800/50 border border-gray-700 rounded-2xl p-5 flex flex-col md:flex-row gap-6 items-start md:items-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg shadow-cyan-900/30 flex-shrink-0">
                {patientInfo.name ? patientInfo.name.charAt(0).toUpperCase() : "?"}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-2 flex-1 text-sm">
                <div>
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-0.5">Họ và Tên</p>
                  <p className="font-bold text-white flex items-center gap-2">
                    {patientInfo.name}
                    {isAlreadyManaged ? (
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded font-normal">
                        ✓ Đang quản lý
                      </span>
                    ) : (
                      <span className="text-[10px] bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 px-1.5 py-0.5 rounded font-normal">
                        Khám mới
                      </span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-0.5">Mã HH Bệnh nhân</p>
                  <p className="font-mono text-yellow-400 font-bold">{patientHH}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-0.5">Giới tính</p>
                  <p className="text-gray-200">{patientInfo.gender}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-0.5">Nhóm máu</p>
                  <p className="text-red-400 font-bold">{patientInfo.bloodGroup || "N/A"}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-0.5">Ngày sinh</p>
                  <p className="text-gray-200">{patientInfo.dateOfBirth}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-0.5">Email</p>
                  <p className="text-gray-200 truncate">{patientInfo.email}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-0.5">Địa chỉ</p>
                  <p className="text-gray-200">{patientInfo.homeAddress}</p>
                </div>
              </div>

              <div className="flex-shrink-0 text-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col items-center justify-center">
                  <span className="text-xl font-extrabold text-emerald-400">{medicalRecords.length}</span>
                  <span className="text-[9px] text-emerald-500/70 uppercase tracking-wider">Bệnh án</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Kiểm soát truy cập ── */}
        {accessStatus === null ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="relative w-10 h-10 mb-3">
              <div className="absolute inset-0 rounded-full border-4 border-cyan-500/20"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-cyan-400 animate-spin"></div>
            </div>
            <p className="text-gray-500 text-sm">Đang xác thực quyền truy cập...</p>
          </div>

        ) : accessStatus === false ? (
            <div className="flex flex-col items-center justify-center py-24 bg-gray-800/20 border border-dashed border-red-500/30 rounded-3xl gap-5">
              <p className="text-5xl">🔒</p>
              <div className="text-center">
                <p className="text-red-400 font-bold text-lg">Bạn chưa được cấp quyền truy cập</p>
                <p className="text-gray-500 text-sm mt-2">
                  Mã bệnh nhân:{" "}
                  <span className="text-yellow-400 font-mono">{patientHH}</span>
                </p>
              </div>

              {hasPendingReq ? (
                /* Đã gửi rồi, đang chờ bệnh nhân duyệt */
                <div className="flex flex-col gap-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">⏳</span>
                    <div>
                      <p className="text-yellow-400 font-bold text-sm">Yêu cầu đã được gửi</p>
                      <p className="text-gray-400 text-xs mt-0.5">
                        Đang chờ bệnh nhân <span className="text-yellow-400 font-mono">{patientHH}</span> phê duyệt
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={refreshAccessStatus}
                      className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-xs"
                    >
                      🔄 Kiểm tra lại quyền
                    </button>
                    {isPollingAccess && (
                      <span className="text-xs text-gray-300">Tự động kiểm tra quyền mỗi 5 giây...</span>
                    )}
                  </div>
                </div>
              ) : (
                /* Chưa gửi — hiện nút gửi yêu cầu */
                <div className="flex flex-col items-center gap-3">
                  {isRejected && (
                    <p className="text-red-400 text-xs text-center max-w-sm">
                      Yeu cau truy cap truoc do khong con hieu luc. Ban co the gui lai yeu cau moi.
                    </p>
                  )}
                  <p className="text-gray-500 text-xs text-center max-w-sm">
                    Nhấn bên dưới để gửi yêu cầu. Bệnh nhân sẽ thấy thông báo và có thể
                    cấp quyền xem hồ sơ có thời hạn.
                  </p>
                  <button
                    onClick={async () => {
                      try {
                        await contract.methods
                          .requestAccess(patientHH, hhNumber, doctorName)
                          .send({ from: accounts[0], gas: 300000 });
                        setHasPendingReq(true);
                        setIsRejected(false);
                      } catch (err) {
                        alert("Lỗi gửi yêu cầu: " + (err.message || "Thất bại"));
                      }
                    }}
                    className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-cyan-900/30 flex items-center gap-2"
                  >
                    📨 Gửi Yêu Cầu Truy Cập
                  </button>
                </div>
              )}

              <button
                onClick={() => navigate(-1)}
                className="px-5 py-2 bg-gray-800 border border-gray-700 rounded-xl hover:bg-gray-700 transition-all text-sm"
              >
                ← Quay lại
              </button>
            </div>
        ) : (
          <>
            {/* Banner còn quyền */}
            <div className="mb-4 flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3">
              <span>✅</span>
              <div>
                <p className="text-emerald-400 text-sm font-bold">Bạn đang có quyền truy cập hồ sơ này</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Hết hạn lúc: {accessExpiry ? new Date(accessExpiry * 1000).toLocaleString("vi-VN") : "N/A"}
                </p>
              </div>
            </div>

            {/* ── Tabs ── */}
            <div className="flex gap-2 mb-5">
              <button
                onClick={() => setActiveTab("records")}
                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
                  activeTab === "records"
                    ? "bg-cyan-600 text-white shadow-lg shadow-cyan-900/30"
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                }`}
              >
                🩻 Hồ Sơ Xét Nghiệm ({medicalRecords.length})
              </button>
              <button
                onClick={() => setActiveTab("diagnose")}
                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
                  activeTab === "diagnose"
                    ? "bg-emerald-600 text-white shadow-lg shadow-emerald-900/30"
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                }`}
              >
                📝 Kê Đơn & Kết Luận
              </button>
              <button
                onClick={() => setActiveTab("labRequest")}
                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
                  activeTab === "labRequest"
                    ? "bg-purple-600 text-white shadow-lg shadow-purple-900/30"
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                }`}
              >
                🧪 Yêu Cầu Xét Nghiệm
              </button>
            </div>

            {/* ── Tab 1: Hồ sơ xét nghiệm ── */}
            {activeTab === "records" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-1 space-y-3">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">
                    Danh Sách Bệnh Án
                  </h3>

                  {medicalRecords.length === 0 ? (
                    <div className="text-center py-12 bg-gray-800/30 rounded-2xl border border-dashed border-gray-700">
                      <p className="text-4xl mb-3">📂</p>
                      <p className="text-gray-500 text-sm">Chưa có hồ sơ nào</p>
                    </div>
                  ) : (
                    [...medicalRecords].reverse().map((record, idx) => {
                      const realIdx = medicalRecords.length - 1 - idx;
                      const isSelected = selectedRecord === medicalRecords[realIdx];
                      const parsed = parseResults(record.results);
                      const isDoctorNote = record.testType === "Doctor Diagnosis";

                      return (
                        <button
                          key={realIdx}
                          onClick={() => setSelectedRecord(medicalRecords[realIdx])}
                          className={`w-full text-left p-4 rounded-xl border transition-all ${
                            isSelected
                              ? isDoctorNote
                                ? "bg-emerald-600/10 border-emerald-500/50"
                                : "bg-cyan-600/10 border-cyan-500/50"
                              : "bg-gray-800/40 border-gray-700 hover:border-gray-600"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-2xl mt-0.5">{getRecordIcon(record.testType)}</span>
                            <div className="flex-1 min-w-0">
                              <p className={`font-bold text-sm truncate ${isDoctorNote ? "text-emerald-300" : "text-cyan-300"}`}>
                                {isDoctorNote
                                  ? (parsed?.diagnosis
                                      ? "Kết luận: " + parsed.diagnosis.substring(0, 30) + "..."
                                      : "Kết luận bác sĩ")
                                  : record.testType}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">{formatTimestamp(record.timestamp)}</p>
                              {record.ipfsHash && (
                                <span className="inline-block mt-1.5 text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded font-mono">
                                  IPFS ✓
                                </span>
                              )}
                              {isDoctorNote && (
                                <span className="inline-block mt-1.5 text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                                  Bác sĩ ghi
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="lg:col-span-2">
                  {selectedRecord ? (
                    <div className="bg-gray-800/40 border border-gray-700 rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-gray-700 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{getRecordIcon(selectedRecord.testType)}</span>
                          <div>
                            <h3 className="font-bold text-lg text-white">{selectedRecord.testType}</h3>
                            <p className="text-xs text-gray-400">{formatTimestamp(selectedRecord.timestamp)}</p>
                          </div>
                        </div>
                        {selectedRecord.ipfsHash && (
                        <a
                          href={`${IPFS_GATEWAY}${selectedRecord.ipfsHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2"
                        >
                          🔗 Tải File Mã Hóa
                        </a>
                      )}
                      </div>

                      <div className="p-6 space-y-5">
                        {selectedRecord.testType === "Doctor Diagnosis" ? (
                          (() => {
                            const parsed = parseResults(selectedRecord.results);
                            if (parsed) {
                              return (
                                <div className="space-y-4">
                                  {parsed.referencedTest && (
                                    <div className="space-y-3">
                                      {(parsed.referencedTest.diagnosticCenter || parsed.referencedTest.hospitalName) && (
                                        <div className="flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-xl px-4 py-3">
                                          <span>🏥</span>
                                          <div className="text-xs">
                                            <p className="text-purple-300 font-bold">
                                              {parsed.referencedTest.diagnosticCenter}
                                            </p>
                                            {parsed.referencedTest.hospitalName && (
                                              <p className="text-gray-400">{parsed.referencedTest.hospitalName}</p>
                                            )}
                                          </div>
                                        </div>
                                      )}
                                      <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-3 flex items-center gap-3">
                                        <span className="text-lg">🔬</span>
                                        <div className="text-xs flex-1">
                                          <p className="text-cyan-400 font-bold">
                                            Chẩn đoán dựa trên kết quả xét nghiệm:
                                          </p>
                                          <p className="text-gray-300 mt-0.5">
                                            Loại:{" "}
                                            <span className="text-white font-semibold">
                                              {parsed.referencedTest.testType}
                                            </span>
                                            {parsed.referencedTest.diagnosticCenter && (
                                              <p className="text-gray-300 mt-1">
                                                Trung tâm:{" "}
                                                <span className="text-purple-300 font-semibold">
                                                  {parsed.referencedTest.diagnosticCenter}
                                                </span>
                                                {parsed.referencedTest.hospitalName && (
                                                  <span className="text-gray-400"> — {parsed.referencedTest.hospitalName}</span>
                                                )}
                                              </p>
                                            )}
                                            {parsed.referencedTest.ipfsHash && (
                                              <a
                                                href={`${IPFS_GATEWAY}${parsed.referencedTest.ipfsHash}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-cyan-400 underline ml-2 hover:text-cyan-300 font-mono text-[11px]"
                                              >
                                                [Xem file IPFS gốc ↗]
                                              </a>
                                            )}
                                          </p>
                                        </div>
                                      </div>
                                      {parsed.referencedTest.ipfsHash && (
                                    <EncryptedRecordFileViewer
                                      record={parsed.referencedTest}
                                      title="File Xét Nghiệm Liên Kết"
                                    />
                                  )}
                                    </div>
                                  )}
                                  {parsed.symptoms && (
                                    <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-4">
                                      <p className="text-xs font-bold text-yellow-400 uppercase tracking-wider mb-2">Triệu Chứng</p>
                                      <p className="text-gray-200 text-sm leading-relaxed">{parsed.symptoms}</p>
                                    </div>
                                  )}
                                  {parsed.diagnosis && (
                                    <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4">
                                      <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">Kết Luận Chẩn Đoán</p>
                                      <p className="text-gray-200 text-sm leading-relaxed">{parsed.diagnosis}</p>
                                    </div>
                                  )}
                                  {parsed.prescription && (
                                    <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4">
                                      <p className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-2">Đơn Thuốc / Chỉ Định</p>
                                      <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap">{parsed.prescription}</p>
                                    </div>
                                  )}
                                  {parsed.savedBy && (
                                    <p className="text-xs text-gray-600 font-mono">Ghi bởi: {parsed.savedBy}</p>
                                  )}
                                </div>
                              );
                            }
                            return <p className="text-gray-300 text-sm">{selectedRecord.results}</p>;
                          })()
                        ) : (
                          <>
                            {selectedRecord.results && (() => {
                              const parsedResult = parseResults(selectedRecord.results);
                              const displayText = parsedResult?.results ?? selectedRecord.results;
                              return (
                                <div>
                                  {(selectedRecord.diagnosticCenter || selectedRecord.hospitalName) && (
                                    <div className="flex items-center gap-3 bg-purple-500/10 border border-purple-500/20 rounded-xl px-4 py-3 mb-3">
                                      <span className="text-lg">🏥</span>
                                      <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wider mb-0.5">Thực hiện tại</p>
                                        <p className="text-sm text-purple-300 font-bold">{selectedRecord.diagnosticCenter}</p>
                                        {selectedRecord.hospitalName && (
                                          <p className="text-xs text-gray-400">{selectedRecord.hospitalName}</p>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Kết Quả / Mô Tả</p>
                                  <p className="text-gray-200 text-sm leading-relaxed bg-gray-900/50 rounded-xl p-4 whitespace-pre-wrap">
                                    {displayText}
                                  </p>
                                </div>
                              );
                            })()}
                            {selectedRecord.ipfsHash && (
  <div>
    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
      File Đính Kèm (IPFS)
    </p>

    {decryptedFileUrls[selectedRecord.ipfsHash] ? (
      <div className="space-y-3">
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 flex items-center gap-2">
          <span>✅</span>
          <p className="text-xs text-green-400">File đã được giải mã</p>
        </div>

        <div className="bg-black/40 rounded-2xl overflow-hidden border border-gray-700">
          {(() => {
            const parsed = parseResults(selectedRecord.results) || {};
            const mime =
              parsed.encryption?.originalMimeType ||
              selectedRecord.fileType ||
              "";

            if (mime.includes("pdf")) {
              return (
                <iframe
                  src={decryptedFileUrls[selectedRecord.ipfsHash]}
                  title="PDF đã giải mã"
                  className="w-full h-96 border-0"
                />
              );
            }

            return (
              <img
                src={decryptedFileUrls[selectedRecord.ipfsHash]}
                alt="File đã giải mã"
                className="w-full object-contain max-h-96"
              />
            );
          })()}
        </div>
      </div>
    ) : (
      <div className="space-y-3">
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span>🔒</span>
              <p className="text-xs text-yellow-400">
                File này đang được mã hóa AES-GCM. Cần giải mã trước khi xem.
              </p>
            </div>

            <button
              onClick={() => handleDecryptFile(selectedRecord)}
              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded transition-all"
            >
              🔑 Giải mã để xem
            </button>
          </div>
        </div>
      </div>
    )}

    <div className="mt-3 flex items-center justify-between bg-gray-900/50 rounded-xl px-4 py-3">
      <div className="min-w-0 flex-1 mr-4">
        <p className="text-[10px] text-gray-500 uppercase tracking-wider">
          IPFS Hash
        </p>
        <p className="font-mono text-xs text-cyan-400 mt-0.5 break-all">
          {selectedRecord.ipfsHash}
        </p>
      </div>

      <a
        href={
          decryptedFileUrls[selectedRecord.ipfsHash] ||
          `${IPFS_GATEWAY}${selectedRecord.ipfsHash}`
        }
        target="_blank"
        rel="noopener noreferrer"
        className="flex-shrink-0 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-xs text-gray-300 transition-all"
      >
        {decryptedFileUrls[selectedRecord.ipfsHash]
          ? "Mở file đã giải mã ↗"
          : "Tải file mã hóa ↗"}
      </a>
    </div>
  </div>

                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-64 bg-gray-800/20 border border-dashed border-gray-700 rounded-2xl">
                      <p className="text-4xl mb-3">👆</p>
                      <p className="text-gray-500 text-sm">Chọn một bệnh án để xem chi tiết</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Tab 2: Yêu cầu xét nghiệm tại trung tâm cùng bệnh viện ── */}
            {activeTab === "labRequest" && (
              <div className="max-w-3xl">
                <form
                  onSubmit={handleRequestLabTest}
                  className="bg-gray-800/40 border border-gray-700 rounded-2xl p-6 space-y-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-300">
                      🧪
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-white">Gửi Yêu Cầu Xét Nghiệm</h3>
                      <p className="text-xs text-gray-500">
                        Trung tâm xét nghiệm thuộc cùng bệnh viện sẽ thấy thông báo này trên dashboard.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-900/60 border border-gray-700 rounded-xl p-4">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Bệnh viện nhận yêu cầu</p>
                      <p className="text-purple-300 font-bold">{doctorHospital || "Đang tải bệnh viện..."}</p>
                    </div>
                    <div className="bg-gray-900/60 border border-gray-700 rounded-xl p-4">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Bệnh nhân</p>
                      <p className="text-cyan-300 font-bold">
                        {patientInfo?.name || "N/A"} <span className="text-gray-500 font-mono">({patientHH})</span>
                      </p>
                    </div>
                  </div>

                  <div className="bg-purple-500/5 border border-purple-500/20 rounded-xl p-4">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                      Trung tâm nhận yêu cầu
                    </p>
                    {matchingDiagnosticCenters.length > 0 ? (
                      <div className="space-y-2">
                        {matchingDiagnosticCenters.map((center) => (
                          <div
                            key={center.hhNumber}
                            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 bg-gray-900/60 border border-gray-700 rounded-lg px-3 py-2"
                          >
                            <div>
                              <p className="text-purple-200 font-bold">{center.name || "Trung tâm xét nghiệm"}</p>
                              {center.location && (
                                <p className="text-xs text-gray-500">{center.location}</p>
                              )}
                            </div>
                            <span className="text-xs text-gray-500 font-mono">{center.hhNumber}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-yellow-400">
                        Chưa tìm thấy trung tâm nào đăng ký cùng bệnh viện này. Kiểm tra lại tên bệnh viện khi đăng ký trung tâm.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-purple-400 mb-2 uppercase tracking-wider">
                      Loại Xét Nghiệm <span className="text-red-400">*</span>
                    </label>
                    <select
                      required
                      value={labRequest.testType}
                      onChange={(event) =>
                        setLabRequest((prev) => ({ ...prev, testType: event.target.value }))
                      }
                      className="w-full p-3 bg-gray-900/60 border border-gray-600 rounded-xl text-white outline-none focus:border-purple-500/60 transition-all"
                    >
                      <option value="">-- Chọn loại xét nghiệm --</option>
                      <option value="X-Ray">Chụp X-Quang</option>
                      <option value="Blood Test">Xét nghiệm máu</option>
                      <option value="MRI">Chụp MRI</option>
                      <option value="Ultrasound">Siêu âm</option>
                      <option value="CT Scan">Chụp CT</option>
                      <option value="Other">Khác</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-purple-400 mb-2 uppercase tracking-wider">
                      Ghi Chú Cho Trung Tâm
                    </label>
                    <textarea
                      rows="5"
                      placeholder="Nhập triệu chứng, chỉ định, vùng cần chụp/xét nghiệm hoặc yêu cầu chuyên môn..."
                      value={labRequest.note}
                      onChange={(event) =>
                        setLabRequest((prev) => ({ ...prev, note: event.target.value }))
                      }
                      className="w-full p-3 bg-gray-900/60 border border-gray-600 rounded-xl text-white outline-none focus:border-purple-500/60 transition-all resize-none text-sm"
                    />
                  </div>

                  {labRequestSuccess && (
                    <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
                      <span>✅</span>
                      <p className="text-emerald-400 font-bold text-sm">
                        Đã gửi yêu cầu xét nghiệm tới {matchingDiagnosticCenters.length > 0
                          ? matchingDiagnosticCenters.map((center) => center.name || center.hhNumber).join(", ")
                          : `trung tâm của ${doctorHospital.trim()}`}.
                      </p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isRequestingLab || !doctorHospital || !labRequest.testType.trim()}
                    className="w-full py-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:from-gray-700 disabled:to-gray-800 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg transition-all"
                  >
                    {isRequestingLab ? "Đang gửi yêu cầu lên Blockchain..." : "Gửi Yêu Cầu Tới Trung Tâm"}
                  </button>
                </form>
              </div>
            )}

            {/* ── Tab 2: Kê đơn & kết luận ── */}
            {activeTab === "diagnose" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-5">
                  <div className="bg-gray-800/40 border border-gray-700 rounded-2xl p-6 space-y-5">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">📝</div>
                      <h3 className="font-bold text-lg text-white">Ghi Kết Luận Chẩn Đoán</h3>
                    </div>

                    {referencingRecord ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm flex-shrink-0">🔗</span>
                            <p className="text-cyan-400 text-xs truncate">
                              Đang liên kết với: <strong className="text-white">{referencingRecord.testType}</strong> ({new Date(Number(referencingRecord.timestamp) * 1000).toLocaleDateString("vi-VN")})
                            </p>
                          </div>
                          <button
                            onClick={() => setReferencingRecord(null)}
                            className="text-xs text-red-400 hover:underline ml-2 flex-shrink-0"
                          >
                            Hủy kết nối
                          </button>
                        </div>
                        {referencingRecord.ipfsHash && (
                        <EncryptedRecordFileViewer
                          record={referencingRecord}
                          title="Xem Trước Hồ Sơ Xét Nghiệm Đã Chọn"
                          compact
                        />
                      )}
                      </div>
                    ) : (
                      <div className="bg-gray-900/40 border border-gray-700/60 rounded-xl p-3 text-center text-xs text-gray-400">
                        💡 Mẹo: Nhấp vào nút <strong>"Chọn để chẩn đoán"</strong> ở cột bên phải để gắn kết quả xét nghiệm.
                      </div>
                    )}

                    {isAlreadyManaged ? (
                      <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
                        <span>✅</span>
                        <p className="text-emerald-400 text-xs">Bệnh nhân này đã nằm trong danh sách quản lý của bạn.</p>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3">
                        <span>⚠️</span>
                        <p className="text-yellow-400 text-xs">Sau khi lưu, bệnh nhân sẽ được tự động thêm vào danh sách quản lý của bạn.</p>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-bold text-yellow-400 mb-2 uppercase tracking-wider">
                        Triệu Chứng Bệnh Nhân
                      </label>
                      <textarea
                        rows="3"
                        placeholder="Mô tả triệu chứng hiện tại..."
                        value={symptoms}
                        onChange={(e) => setSymptoms(e.target.value)}
                        className="w-full p-3 bg-gray-900/60 border border-gray-600 rounded-xl text-white outline-none focus:border-yellow-500/50 transition-all resize-none text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-emerald-400 mb-2 uppercase tracking-wider">
                        Kết Luận Chẩn Đoán <span className="text-red-400">*</span>
                      </label>
                      <textarea
                        rows="4"
                        placeholder="Nhập kết luận bệnh án..."
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        className="w-full p-3 bg-gray-900/60 border border-gray-600 rounded-xl text-white outline-none focus:border-emerald-500/50 transition-all resize-none text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-blue-400 mb-2 uppercase tracking-wider">
                        Đơn Thuốc / Chỉ Định Điều Trị
                      </label>
                      <textarea
                        rows="5"
                        placeholder={"Ví dụ:\n- Paracetamol 500mg x 3 lần/ngày..."}
                        value={prescription}
                        onChange={(e) => setPrescription(e.target.value)}
                        className="w-full p-3 bg-gray-900/60 border border-gray-600 rounded-xl text-white outline-none focus:border-blue-500/50 transition-all resize-none text-sm font-mono"
                      />
                    </div>

                    {saveSuccess && (
                      <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
                        <span className="text-xl">✅</span>
                        <p className="text-emerald-400 font-bold text-sm">Lưu dữ liệu vĩnh viễn thành công!</p>
                      </div>
                    )}

                    <button
                      onClick={handleSaveDiagnosis}
                      disabled={isSaving || !diagnosis.trim()}
                      className="w-full py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:from-gray-700 disabled:to-gray-800 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 active:translate-y-0"
                    >
                      {isSaving ? "Đang ghi nhận lên Blockchain..." : "💾 Ký Gửi Kết Luận & Đơn Thuốc"}
                    </button>
                  </div>
                </div>

                {/* Panel chọn hồ sơ tham khảo */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                    Chọn Kết Quả Xét Nghiệm Để Đối Chiếu
                  </h3>

                  {medicalRecords.filter(r => r.ipfsHash && r.testType !== "Doctor Diagnosis").length === 0 ? (
                    <div className="text-center py-10 bg-gray-800/30 rounded-2xl border border-dashed border-gray-700">
                      <p className="text-3xl mb-2">🔬</p>
                      <p className="text-gray-500 text-sm">Chưa có dữ liệu xét nghiệm hình ảnh / IPFS</p>
                    </div>
                  ) : (
                    medicalRecords
                      .filter(r => r.ipfsHash && r.testType !== "Doctor Diagnosis")
                      .slice(-3)
                      .reverse()
                      .map((record, idx) => {
                        const isTarget = referencingRecord === record;
                        return (
                          <div key={idx} className={`bg-gray-800/40 border rounded-2xl overflow-hidden transition-all ${isTarget ? "border-cyan-500 shadow-lg shadow-cyan-950/40" : "border-gray-700"}`}>
                            <div className="px-4 py-3 border-b border-gray-700 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span>{getRecordIcon(record.testType)}</span>
                                <span className="text-sm font-bold text-cyan-300">{record.testType}</span>
                              </div>
                              <button
                                onClick={() => setReferencingRecord(record)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                  isTarget
                                    ? "bg-cyan-600 text-white shadow"
                                    : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                                }`}
                              >
                                {isTarget ? "✓ Đang chọn" : "🔗 Chọn để chẩn đoán"}
                              </button>
                            </div>
                            <div className="px-4 py-2 bg-black/20 text-[11px] text-gray-400 border-b border-gray-800">
                              Thời gian đẩy lên: {formatTimestamp(record.timestamp)}
                            </div>
                            {record.results && (
                              <div className="px-4 py-3">
                                <p className="text-xs text-gray-300 italic">
                                  Mô tả tóm tắt: {parseResults(record.results)?.results || record.results}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ViewPatient;
