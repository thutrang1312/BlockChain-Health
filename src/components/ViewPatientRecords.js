import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Web3 from "web3";
import NavBar_Logout from "./NavBar_Logout";
import PatientRegistration from "../build/contracts/PatientRegistration.json";
import { create } from "ipfs-http-client";
import {
  decryptFileBuffer,
  concatAsyncIterable,
  importAesKeyFromBase64,
} from "../utils/cryptoUtils";

const IPFS_GATEWAY = "http://localhost:8080/ipfs/";
const ipfs = create("http://localhost:5001/api/v0");

const FileViewer = ({ url }) => {
  const [isImageError, setIsImageError] = useState(false);

  if (isImageError) {
    return (
      <iframe
        src={url}
        title="PDF Viewer"
        className="w-full h-96 border-0"
      />
    );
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

const ViewPatientRecords = () => {
  const { hhNumber } = useParams();
  const navigate = useNavigate();

const [contract, setContract] = useState(null);
const [accounts, setAccounts] = useState([]);
const [records, setRecords] = useState([]);
const [patientInfo, setPatientInfo] = useState(null);
const [isLoading, setIsLoading] = useState(true);

// Bản ghi đang được chọn để hiển thị chi tiết
const [selectedRecord, setSelectedRecord] = useState(null);

// Lưu URL file đã giải mã: ipfsHash -> blobURL
const [decryptedFileUrls, setDecryptedFileUrls] = useState({});

const [authorizedAddress, setAuthorizedAddress] = useState("");
const [authorizedList, setAuthorizedList] = useState([]);
const [isProcessingAccess, setIsProcessingAccess] = useState(false);
const [selectedDuration, setSelectedDuration] = useState("14400");

// Danh sách yêu cầu truy cập đang chờ bệnh nhân duyệt
const [pendingRequests, setPendingRequests] = useState([]);
const [isApprovingAccess, setIsApprovingAccess] = useState(false);

  // Bước 1: Kết nối Blockchain
  useEffect(() => {
    const init = async () => {
      if (!window.ethereum) {
        alert("Vui lòng cài đặt MetaMask.");
        setIsLoading(false);
        return;
      }

      try {
        const web3Instance = new Web3(window.ethereum);
        const userAccounts = await window.ethereum.request({
          method: "eth_requestAccounts"
        });

        setAccounts(userAccounts);

        const networkId = await web3Instance.eth.net.getId();
        const deployedNetwork = PatientRegistration.networks[networkId];

        if (!deployedNetwork) {
          alert("Hợp đồng chưa được triển khai trên mạng này.");
          setIsLoading(false);
          return;
        }

        const instance = new web3Instance.eth.Contract(
          PatientRegistration.abi,
          deployedNetwork.address
        );
        setContract(instance);
      } catch (err) {
        console.error("Lỗi kết nối Blockchain:", err);
        setIsLoading(false);
      }
    };
    init();
  }, []);

  // Bước 2: Tải dữ liệu từ Blockchain
  useEffect(() => {
    const fetchData = async () => {
      if (!contract || !hhNumber) return;

      try {
        setIsLoading(true);

        const isReg = await contract.methods.isRegisteredPatient(hhNumber).call();
        if (!isReg) {
          alert("Bệnh nhân không tồn tại trên Blockchain.");
          navigate(-1);
          return;
        }

        const details = await contract.methods.getPatientDetails(hhNumber).call();
        setPatientInfo({
          walletAddress: details[0],
          name: details[1],
          dateOfBirth: details[2],
          gender: details[3],
          bloodGroup: details[4],
        });

        const fetchedRecords = await contract.methods.getMedicalRecords(hhNumber).call();
        setRecords(fetchedRecords);

        if (fetchedRecords.length > 0) {
          setSelectedRecord(fetchedRecords[fetchedRecords.length - 1]);
          // Thêm vào cuối fetchData, sau dòng setSelectedRecord(...)
        }
        try {
          const reqs = await contract.methods.getPendingRequests(hhNumber).call();
          const formatted = reqs.doctorHHs.map((hh, i) => ({
            doctorHH:    hh,
            doctorName:  reqs.doctorNames[i],
            wallet:      reqs.wallets[i],
            requestedAt: reqs.timestamps[i],
          }));
          setPendingRequests(formatted);
        } catch (err) {
          console.warn("Không lấy được yêu cầu:", err);
          setPendingRequests([]);
        }
      } catch (err) {
        console.error("Lỗi tải hồ sơ:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [contract, hhNumber, navigate]);

  // ─── Cấp quyền có thời hạn ───────────────────────────────────────────────
  const handleGrantTimedAccess = async () => {
    if (!authorizedAddress) {
      alert("Nhập địa chỉ ví bác sĩ.");
      return;
    }
    if (!patientInfo || !patientInfo.walletAddress || accounts[0].toLowerCase() !== patientInfo.walletAddress.toLowerCase()) {
      alert("Hành động bị chặn: ví đang kết nối không khớp với ví bệnh nhân đã đăng ký.");
      return;
    }
    try {
      setIsProcessingAccess(true);
      await contract.methods
        .grantTimedAccess(hhNumber, authorizedAddress, selectedDuration)
        .send({ from: accounts[0], gas: 300000 });

      const expiryTimestamp = Math.floor(Date.now() / 1000) + parseInt(selectedDuration);
      setAuthorizedList((prev) => [...prev, { address: authorizedAddress, expiry: expiryTimestamp }]);
      setAuthorizedAddress("");
      alert("Cấp quyền thành công!");
    } catch (err) {
      console.error(err);
      alert("Lỗi cấp quyền: " + err.message);
    } finally {
      setIsProcessingAccess(false);
    }
  };

  // ─── Hủy quyền ngay lập tức ──────────────────────────────────────────────
  const handleRevokeTimedAccess = async (address) => {
    try {
      setIsProcessingAccess(true);
      if (!patientInfo || !patientInfo.walletAddress || accounts[0].toLowerCase() !== patientInfo.walletAddress.toLowerCase()) {
        alert("Hành động bị chặn: ví đang kết nối không khớp với ví bệnh nhân đã đăng ký.");
        setIsProcessingAccess(false);
        return;
      }

      await contract.methods
        .revokeTimedAccess(hhNumber, address)
        .send({ from: accounts[0], gas: 100000 });

      setAuthorizedList((prev) => prev.filter((item) => item.address !== address));
      alert("Đã hủy quyền!");
    } catch (err) {
      console.error(err);
      alert("Lỗi hủy quyền.");
    } finally {
      setIsProcessingAccess(false);
    }
  };

  const collectPatientEncryptionKeys = (patientHH) => {
    const keys = {};
    for (let i = 0; i < localStorage.length; i += 1) {
      const keyName = localStorage.key(i);
      if (!keyName) continue;
      const prefix = `ehr_file_key_${patientHH}_`;
      if (keyName.startsWith(prefix)) {
        const cid = keyName.substring(prefix.length);
        const stored = localStorage.getItem(keyName);
        if (stored) {
          keys[cid] = stored;
        }
      }
    }
    return keys;
  };

  const handleApprove = async (doctorWallet, duration) => {
  try {
    if (
      !patientInfo ||
      !patientInfo.walletAddress ||
      accounts[0].toLowerCase() !== patientInfo.walletAddress.toLowerCase()
    ) {
      alert("Hành động bị chặn: ví đang kết nối không khớp với ví bệnh nhân đã đăng ký.");
      return;
    }

    setIsApprovingAccess(true);

    // Lấy toàn bộ AES key của các file đã mã hóa của bệnh nhân
    const fileKeys = collectPatientEncryptionKeys(hhNumber);

    if (Object.keys(fileKeys).length === 0) {
      alert(
        "Không tìm thấy khóa AES của file để cấp quyền. Với bản demo, cần upload file và cấp quyền trên cùng trình duyệt."
      );
      return;
    }

    // Cấp quyền trên Blockchain
    await contract.methods
      .approveAccess(hhNumber, doctorWallet, duration)
      .send({
        from: accounts[0],
        gas: 300000,
      });

    const expiry = Math.floor(Date.now() / 1000) + Number(duration);
    const normalizedDoctorWallet = doctorWallet.toLowerCase();

    // DEMO: chia sẻ key giải mã cho ví bác sĩ qua localStorage
    // Thực tế phải mã hóa AES key bằng public key của bác sĩ
    const decryptionData = {
      forAddress: normalizedDoctorWallet,
      expiresAt: expiry,
      grantedAt: Math.floor(Date.now() / 1000),
      keys: fileKeys,
    };

    localStorage.setItem(
      `ehr_decryption_${hhNumber}_${normalizedDoctorWallet}`,
      JSON.stringify(decryptionData)
    );

    // Xóa khỏi danh sách chờ
    setPendingRequests((prev) =>
      prev.filter((req) => req.wallet.toLowerCase() !== normalizedDoctorWallet)
    );

    // Thêm vào danh sách đã cấp để hiển thị
    setAuthorizedList((prev) => [
      ...prev,
      {
        address: doctorWallet,
        expiry,
      },
    ]);

    alert("Đã cấp quyền và chia sẻ khóa giải mã cho bác sĩ!");
  } catch (err) {
    console.error(err);
    alert("Lỗi cấp quyền: " + err.message);
  } finally {
    setIsApprovingAccess(false);
  }
};


 
const handleRejectRequest = async (doctorWallet) => {
  try {
    setIsApprovingAccess(true);
    if (!patientInfo || !patientInfo.walletAddress || accounts[0].toLowerCase() !== patientInfo.walletAddress.toLowerCase()) {
      alert("Hành động bị chặn: ví đang kết nối không khớp với ví bệnh nhân đã đăng ký.");
      setIsApprovingAccess(false);
      return;
    }

    // Chỉ xóa khỏi giao diện
    setPendingRequests((prev) =>
      prev.filter((req) => req.wallet !== doctorWallet)
    );

    alert("Đã từ chối yêu cầu!");
  } catch (err) {
    console.error(err);
  } finally {
    setIsApprovingAccess(false);
  }
};

  const formatTimestamp = (ts) => {
    if (!ts) return "N/A";
    return new Date(Number(ts) * 1000).toLocaleString("vi-VN");
  };

  const getIcon = (testType) => {
    if (!testType) return "📄";
    const t = testType.toLowerCase();
    if (t.includes("x-ray") || t.includes("xquang")) return "🩻";
    if (t.includes("mri")) return "🧠";
    if (t.includes("blood") || t.includes("máu")) return "🩸";
    if (t.includes("ultrasound") || t.includes("siêu âm")) return "📡";
    if (t.includes("diagnosis")) return "📝";
    return "📄";
  };

  const parseResults = (results) => {
    try { return JSON.parse(results); } catch { return null; }
  };

  const isDoctorNote = (record) => record.testType === "Doctor Diagnosis";
  const handleDecryptFile = async (record) => {
  if (!record.ipfsHash) {
    alert("Không thể giải mã: thiếu IPFS hash.");
    return;
  }

  try {
    const parsed = parseResults(record.results) || {};
    const encryption = parsed.encryption || {};

    const encryptedCID = encryption.encryptedCID || record.ipfsHash;

    // Lấy AES key đã lưu khi trung tâm upload file
    const keyBase64 = localStorage.getItem(`ehr_file_key_${hhNumber}_${encryptedCID}`);

    if (!keyBase64) {
      alert(
        "Không tìm thấy AES key để giải mã. Với bản demo, cần xem trên cùng trình duyệt đã upload file."
      );
      return;
    }

    // Tải file .enc từ IPFS
    const encryptedBytes = await concatAsyncIterable(ipfs.cat(encryptedCID));

    // Import AES key từ base64
    const aesKey = await importAesKeyFromBase64(keyBase64);

    // Giải mã file
    const decryptedBytes = await decryptFileBuffer(encryptedBytes, aesKey);

    const originalMimeType =
      encryption.originalMimeType ||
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

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans">
      <NavBar_Logout />

      <div className="max-w-6xl mx-auto p-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 mt-4 gap-4">
          <div>
            <h2 className="text-3xl font-extrabold bg-gradient-to-r from-emerald-400 to-blue-400 bg-clip-text text-transparent uppercase tracking-wider">
              Lịch Sử Bệnh Án
            </h2>
            <p className="text-gray-400 text-sm mt-1">
              Mã HH: <span className="font-mono text-yellow-400">{hhNumber}</span>
              {patientInfo && (
                <span className="ml-3 text-gray-300">— {patientInfo.name}</span>
              )}
            </p>
          </div>
          <button
            onClick={() => navigate(-1)}
            className="px-5 py-2 bg-gray-800 border border-gray-700 rounded-xl hover:bg-gray-700 transition-all text-sm"
          >
            ← Quay lại
          </button>
        </div>
        {/* ── Banner yêu cầu đang chờ ── */}
{pendingRequests.length > 0 && (
  <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-5 mb-4">
    <div className="flex items-center gap-2 mb-4">
      <span className="text-2xl">🔔</span>
      <div>
        <h3 className="font-bold text-yellow-400">
          {pendingRequests.length} Yêu Cầu Truy Cập Đang Chờ
        </h3>
        <p className="text-xs text-gray-400 mt-0.5">
          Các bác sĩ bên dưới đang yêu cầu xem hồ sơ của bạn
        </p>
      </div>
    </div>

    <div className="space-y-3">
      {pendingRequests.map((req, idx) => (
        <div key={idx} className="bg-gray-900/60 border border-gray-700 rounded-xl p-4">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="font-bold text-white">👨‍⚕️ {req.doctorName}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                Mã bác sĩ: <span className="font-mono text-yellow-400">{req.doctorHH}</span>
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                Gửi lúc: {new Date(Number(req.requestedAt) * 1000).toLocaleString("vi-VN")}
              </p>
            </div>

            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => handleApprove(req.wallet, 14400)}
                disabled={isApprovingAccess}
                className="px-3 py-1.5 bg-cyan-700 hover:bg-cyan-600 disabled:opacity-50 rounded-lg text-xs font-bold"
              >
                ✅ Cấp quyền 4h
              </button>
              <button
                onClick={() => handleApprove(req.wallet, 43200)}
                disabled={isApprovingAccess}
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 rounded-lg text-xs font-bold"
              >
                ✅ Cấp quyền 12h
              </button>
              <button
                onClick={() => handleApprove(req.wallet, 86400)}
                disabled={isApprovingAccess}
                className="px-3 py-1.5 bg-green-700 hover:bg-green-600 disabled:opacity-50 rounded-lg text-xs font-bold"
              >
                ✅ Cấp quyền 24h
              </button>
              <button
                onClick={() => handleRejectRequest(req.wallet)}
                disabled={isApprovingAccess}
                className="px-3 py-1.5 bg-red-800 hover:bg-red-700 disabled:opacity-50 rounded-lg text-xs font-bold"
              >
                ❌ Từ chối
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
)}

        {/* Loading */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="relative w-14 h-14 mb-5">
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-emerald-400 animate-spin"></div>
            </div>
            <p className="text-gray-500 font-mono text-sm animate-pulse tracking-widest">
              ĐANG TRUY XUẤT SỔ CÁI BLOCKCHAIN...
            </p>
          </div>

        ) : records.length === 0 ? (
          <div className="text-center py-24 bg-gray-800/20 rounded-3xl border border-dashed border-gray-700">
            <p className="text-5xl mb-4">📂</p>
            <p className="text-gray-400 font-semibold">Chưa có bản ghi y tế nào trên Blockchain</p>
            <p className="text-gray-600 text-sm mt-2">Bệnh nhân chưa có kết quả xét nghiệm hoặc chẩn đoán</p>
          </div>

        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* Danh sách bệnh án - cột trái */}
            <div className="lg:col-span-1 space-y-2">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">
                {records.length} Bệnh Án
              </p>

              {[...records].reverse().map((record, idx) => {
                const realIdx = records.length - 1 - idx;
                const isSelected = selectedRecord === records[realIdx];
                const isDN = isDoctorNote(record);

                return (
                  <button
                    key={realIdx}
                    onClick={() => setSelectedRecord(records[realIdx])}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      isSelected
                        ? isDN
                          ? "bg-emerald-600/10 border-emerald-500/50 shadow-lg"
                          : "bg-cyan-600/10 border-cyan-500/50 shadow-lg"
                        : "bg-gray-800/40 border-gray-700 hover:border-gray-600"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-xl mt-0.5">{getIcon(record.testType)}</span>
                      <div className="flex-1 min-w-0">
                        <p className={`font-bold text-sm truncate ${isDN ? "text-emerald-300" : "text-cyan-300"}`}>
                          {isDN ? "Kết Luận Bác Sĩ" : record.testType}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{formatTimestamp(record.timestamp)}</p>
                        <div className="flex gap-1 mt-1.5 flex-wrap">
                          {record.ipfsHash && (
                            <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.5 rounded font-mono">
                              IPFS
                            </span>
                          )}
                          {isDN && (
                            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                              Chẩn đoán
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Chi tiết bệnh án - cột phải */}
            <div className="lg:col-span-2">
              {selectedRecord ? (
                <div className="bg-gray-800/40 border border-gray-700 rounded-2xl overflow-hidden">

                  {/* Header chi tiết */}
                  <div className="px-6 py-4 border-b border-gray-700 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{getIcon(selectedRecord.testType)}</span>
                      <div>
                        <h3 className="font-bold text-lg text-white">
                          {isDoctorNote(selectedRecord) ? "Kết Luận Chẩn Đoán" : selectedRecord.testType}
                        </h3>
                        <p className="text-xs text-gray-400">{formatTimestamp(selectedRecord.timestamp)}</p>
                      </div>
                    </div>
                    {selectedRecord.ipfsHash && (
                    <a
                      href={`${IPFS_GATEWAY}${selectedRecord.ipfsHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-shrink-0 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl transition-all"
                    >
                      🔗 Tải File Mã Hóa
                    </a>
                  )}
                  </div>

                  {/* Thân trang chi tiết bệnh án */}
                  <div className="p-6 space-y-5">

                    {isDoctorNote(selectedRecord) ? (
                      // Nhánh A: Kết luận bác sĩ
                      (() => {
                        const parsed = parseResults(selectedRecord.results);
                        if (parsed) return (
                          <div className="space-y-4">
                            {parsed.referencedTest && (
                              <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-4 space-y-4">
                                <div className="flex items-center justify-between gap-3 flex-wrap">
                                  <div>
                                    <p className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                                      Xét Nghiệm Được Liên Kết
                                    </p>
                                    <p className="text-sm text-gray-200 mt-1">
                                      {parsed.referencedTest.testType}
                                    </p>
                                    {parsed.referencedTest.timestamp && (
                                      <p className="text-xs text-gray-500 mt-1">
                                        {formatTimestamp(parsed.referencedTest.timestamp)}
                                      </p>
                                    )}
                                    {parsed.referencedTest.diagnosticCenter && (
                                      <p className="text-gray-300 mt-1 text-xs">
                                        🏥 Trung tâm:{" "}
                                        <span className="text-purple-300 font-semibold">
                                          {parsed.referencedTest.diagnosticCenter}
                                        </span>
                                        {parsed.referencedTest.hospitalName && (
                                          <span className="text-gray-400"> — {parsed.referencedTest.hospitalName}</span>
                                        )}
                                      </p>
                                    )}
                                  </div>
                                  {parsed.referencedTest.ipfsHash && (
                                    <a
                                      href={`${IPFS_GATEWAY}${parsed.referencedTest.ipfsHash}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg transition-all"
                                    >
                                      🔗 Mở File Gốc
                                    </a>
                                  )}
                                </div>
                                {parsed.referencedTest.ipfsHash && (
                                  <div className="bg-black/40 rounded-2xl overflow-hidden border border-gray-700 flex justify-center items-center">
                                    <FileViewer
                                      url={`${IPFS_GATEWAY}${parsed.referencedTest.ipfsHash}`}
                                      key={parsed.referencedTest.ipfsHash}
                                    />
                                  </div>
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
                                <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap font-mono">{parsed.prescription}</p>
                              </div>
                            )}
                            {parsed.savedBy && (
                              <p className="text-xs text-gray-600 font-mono">Ghi bởi: {parsed.savedBy}</p>
                            )}
                          </div>
                        );
                        return <p className="text-gray-300 text-sm">{selectedRecord.results}</p>;
                      })()
                    ) : (
                      // Nhánh B: Xét nghiệm thông thường
                      selectedRecord.results && (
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
                          <p className="text-gray-200 text-sm leading-relaxed bg-gray-900/50 rounded-xl p-4">
                          {parseResults(selectedRecord.results)?.results || selectedRecord.results}
                        </p>
                        </div>
                      )
                    )}

                    {selectedRecord.ipfsHash && <hr className="border-gray-700/40 my-2" />}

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
            const mime = parsed.encryption?.originalMimeType || "";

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

    <div className="mt-3 flex items-center justify-between bg-gray-900/50 rounded-xl px-4 py-3 gap-3">
      <div className="min-w-0">
        <p className="text-[10px] text-gray-500 uppercase tracking-wider">
          IPFS Hash
        </p>
        <p className="font-mono text-xs text-cyan-400 mt-0.5 truncate">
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
      </div>
    </div>
  );
};

export default ViewPatientRecords;
