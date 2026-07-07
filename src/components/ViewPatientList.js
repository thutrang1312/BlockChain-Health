import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Web3 from "web3";
import NavBar_Logout from "./NavBar_Logout";
import PatientRegistration from "../build/contracts/PatientRegistration.json";

const IPFS_GATEWAY = "http://localhost:8080/ipfs/";

const ViewPatientList = () => {
  const { hhNumber } = useParams();
  const navigate = useNavigate();

  const [contract, setContract] = useState(null);
  const [patients, setPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // ─── Bước 1: Kết nối Blockchain ──────────────────────────────────────────
  useEffect(() => {
    const initBlockchain = async () => {
      if (!window.ethereum) {
        alert("Vui lòng cài đặt MetaMask.");
        setIsLoading(false);
        return;
      }
      try {
        const web3Instance = new Web3(window.ethereum);
        await window.ethereum.request({ method: "eth_requestAccounts" });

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
    initBlockchain();
  }, []);

  // ─── Bước 2: Load danh sách bệnh nhân ────────────────────────────────────
  // Dùng useCallback để có thể gọi lại thủ công khi nhấn "Làm mới"
  const fetchPatients = useCallback(async (showRefreshing = false) => {
    if (!contract || !hhNumber) return;

    try {
      if (showRefreshing) setIsRefreshing(true);
      else setIsLoading(true);

      // getPatientList(doctorNumber) → PatientList[] { patient_number, patient_name }
      // Đây là hàm duy nhất được dùng xuyên suốt (nhất quán với ViewPatient.jsx)
      const patientList = await contract.methods.getPatientList(hhNumber).call();

      if (!patientList || patientList.length === 0) {
        setPatients([]);
        setLastUpdated(new Date());
        return;
      }

      const loadedPatients = await Promise.all(
        patientList.map(async (item, i) => {
          const pHH  = item.patient_number || item[0];
          const pName = item.patient_name  || item[1];

          try {
            // getPatientDetails → (walletAddress, name, dob, gender, bloodGroup, address, email)
            const details = await contract.methods.getPatientDetails(pHH).call();

            // getMedicalRecords → MedicalRecord[] { testType, results, ipfsHash, timestamp }
            const records = await contract.methods.getMedicalRecords(pHH).call();

            let status = "Chờ xét nghiệm";
            let latestIpfsHash = "";
            let testType = "Chưa có";

            if (records && records.length > 0) {
              const ipfsRecords   = records.filter(r => r.ipfsHash && r.ipfsHash !== "" && r.testType !== "Doctor Diagnosis");
              const doctorRecords = records.filter(r => r.testType === "Doctor Diagnosis");

              if (doctorRecords.length > 0)       status = "Đã chẩn đoán";
              else if (ipfsRecords.length > 0)    status = "Đang điều trị";

              if (ipfsRecords.length > 0) {
                const latest = ipfsRecords[ipfsRecords.length - 1];
                testType       = latest.testType  || latest[0];
                latestIpfsHash = latest.ipfsHash  || latest[2];
              }
            }

            // Lấy kết luận gần nhất của bác sĩ (nếu có) để hiển thị preview
            const lastDoctorRecord = records
              .filter(r => r.testType === "Doctor Diagnosis")
              .slice(-1)[0];

            let lastDiagnosis = null;
            if (lastDoctorRecord) {
              try {
                const parsed = JSON.parse(lastDoctorRecord.results);
                lastDiagnosis = parsed?.diagnosis || null;
              } catch { /* bỏ qua */ }
            }

            return {
              id: i + 1,
              hh: pHH,
              name: details[1] || pName || "Chưa cập nhật",
              gender: details[3] || "N/A",
              bloodGroup: details[4] || "N/A",
              status,
              testType,
              ipfsUrl: latestIpfsHash ? `${IPFS_GATEWAY}${latestIpfsHash}` : null,
              recordCount: records.length,
              lastDiagnosis,
            };
          } catch (err) {
            console.error(`Lỗi tải bệnh nhân ${pHH}:`, err);
            return {
              id: i + 1,
              hh: pHH,
              name: pName || "Chưa cập nhật",
              gender: "N/A",
              bloodGroup: "N/A",
              status: "Chờ xét nghiệm",
              testType: "Chưa có",
              ipfsUrl: null,
              recordCount: 0,
              lastDiagnosis: null,
            };
          }
        })
      );

      setPatients(loadedPatients);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Lỗi tải danh sách bệnh nhân:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [contract, hhNumber]);

  useEffect(() => {
    fetchPatients(false);
  }, [fetchPatients]);

  const handleViewPatient = (patientHH) => {
    navigate(`/doctor/${hhNumber}/viewpatient/${patientHH}`);
  };

  const filteredPatients = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.hh.includes(searchTerm)
  );

  const getStatusStyle = (status) => {
    switch (status) {
      case "Đã chẩn đoán":
        return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
      case "Đang điều trị":
        return "bg-blue-500/20 text-blue-400 border border-blue-500/30";
      default:
        return "bg-purple-500/20 text-purple-400 border border-purple-500/30";
    }
  };

  // ─── Thống kê nhanh ───────────────────────────────────────────────────────
  const stats = {
    total: patients.length,
    diagnosed: patients.filter(p => p.status === "Đã chẩn đoán").length,
    treating: patients.filter(p => p.status === "Đang điều trị").length,
    waiting: patients.filter(p => p.status === "Chờ xét nghiệm").length,
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans">
      <NavBar_Logout />

      <div className="max-w-6xl mx-auto p-6">

        {/* ── Header ── */}
        <div className="flex flex-col md:flex-row justify-between items-start mb-6 mt-6 gap-4">
          <div>
            <h2 className="text-3xl font-extrabold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent uppercase tracking-wider">
              Danh Sách Bệnh Nhân
            </h2>
            <p className="text-gray-400 text-sm mt-1">
              Bác sĩ mã:{" "}
              <span className="font-mono text-yellow-400">{hhNumber}</span>
              {" · "}
              <span className="text-gray-300">{patients.length} bệnh nhân đang quản lý</span>
              {lastUpdated && (
                <span className="text-gray-600 ml-2">
                  · Cập nhật lúc {lastUpdated.toLocaleTimeString("vi-VN")}
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* Nút làm mới thủ công — hữu ích sau khi vừa khám xong và quay lại */}
            <button
              onClick={() => fetchPatients(true)}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-xl text-sm transition-all disabled:opacity-50"
            >
              <span className={isRefreshing ? "animate-spin inline-block" : ""}>🔄</span>
              {isRefreshing ? "Đang tải..." : "Làm mới"}
            </button>

            <div className="relative flex-1 md:w-80">
              <input
                type="text"
                placeholder="Tìm tên hoặc mã bệnh nhân..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-full focus:border-blue-500 outline-none transition-all text-sm"
              />
              <span className="absolute left-3 top-2.5 text-gray-500">🔍</span>
            </div>
          </div>
        </div>

        {/* ── Thống kê nhanh ── */}
        {!isLoading && patients.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { label: "Tổng bệnh nhân",   value: stats.total,     color: "blue"   },
              { label: "Đã chẩn đoán",     value: stats.diagnosed, color: "emerald" },
              { label: "Đang điều trị",    value: stats.treating,  color: "cyan"   },
              { label: "Chờ xét nghiệm",   value: stats.waiting,   color: "purple"  },
            ].map((s) => (
              <div
                key={s.label}
                className={`bg-${s.color}-500/10 border border-${s.color}-500/20 rounded-2xl p-4 text-center`}
              >
                <p className={`text-2xl font-extrabold text-${s.color}-400`}>{s.value}</p>
                <p className="text-xs text-gray-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* ── Loading ── */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="relative w-14 h-14">
              <div className="absolute inset-0 rounded-full border-4 border-blue-500/20"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-blue-400 animate-spin"></div>
            </div>
            <p className="text-gray-500 font-mono text-sm animate-pulse tracking-widest">
              ĐANG ĐỒNG BỘ DỮ LIỆU BLOCKCHAIN...
            </p>
          </div>

        ) : patients.length === 0 ? (
          /* ── Chưa có bệnh nhân ── */
          <div className="text-center py-20 bg-gray-800/20 rounded-3xl border border-dashed border-gray-700">
            <p className="text-5xl mb-4">👥</p>
            <p className="text-gray-300 font-semibold text-lg">Chưa có bệnh nhân nào</p>
            <p className="text-gray-500 text-sm mt-2 max-w-md mx-auto leading-relaxed">
              Bệnh nhân sẽ xuất hiện ở đây sau khi bạn lưu kết luận chẩn đoán đầu tiên.
              Bạn cũng có thể dùng chức năng{" "}
              <span className="text-blue-400 font-semibold">"Tra cứu hồ sơ bệnh nhân nhanh"</span>{" "}
              ở Dashboard để tìm bệnh nhân theo mã HH và khám trực tiếp.
            </p>
            <button
              onClick={() => navigate(-1)}
              className="mt-6 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-sm transition-all"
            >
              Quay lại Dashboard
            </button>
          </div>

        ) : (
          /* ── Bảng danh sách ── */
          <div className="bg-gray-800/40 backdrop-blur-xl border border-gray-700 rounded-3xl overflow-hidden shadow-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-700/50 text-blue-400 text-xs uppercase tracking-widest font-bold">
                  <th className="px-6 py-4">Mã HH</th>
                  <th className="px-6 py-4">Họ và Tên</th>
                  <th className="px-6 py-4">Giới tính</th>
                  <th className="px-6 py-4">Kết luận / Xét nghiệm</th>
                  <th className="px-6 py-4">Trạng thái</th>
                  <th className="px-6 py-4 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700/50">
                {filteredPatients.length > 0 ? (
                  filteredPatients.map((patient) => (
                    <tr
                      key={patient.id}
                      className="hover:bg-blue-500/5 transition-colors group"
                    >
                      <td className="px-6 py-4 font-mono text-yellow-400 font-bold">
                        {patient.hh}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold group-hover:text-blue-400 transition-colors">
                          {patient.name}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {patient.recordCount} bệnh án
                          {patient.bloodGroup !== "N/A" && (
                            <span className="ml-2 text-red-400">· {patient.bloodGroup}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-300">{patient.gender}</td>

                      <td className="px-6 py-4 max-w-xs">
                        {/* Ưu tiên hiển thị kết luận bác sĩ nếu có */}
                        {patient.lastDiagnosis ? (
                          <p className="text-xs text-emerald-300 truncate" title={patient.lastDiagnosis}>
                            📝 {patient.lastDiagnosis}
                          </p>
                        ) : patient.ipfsUrl ? (
                          <a
                            href={patient.ipfsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-cyan-400 hover:underline inline-flex items-center gap-1 text-xs bg-cyan-500/10 px-2 py-1 rounded border border-cyan-500/20"
                          >
                            📄 {patient.testType}
                          </a>
                        ) : (
                          <span className="text-gray-600 text-xs italic">Chưa có dữ liệu</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${getStatusStyle(patient.status)}`}>
                          {patient.status}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleViewPatient(patient.hh)}
                          className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-blue-900/20"
                        >
                          Xem & Chẩn Đoán
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-10 text-center text-gray-500 italic">
                      Không tìm thấy bệnh nhân nào khớp với từ khóa tìm kiếm.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-8 flex justify-center">
          <button
            onClick={() => navigate(-1)}
            className="px-8 py-2.5 bg-gray-800 border border-gray-700 rounded-xl hover:bg-gray-700 transition-all font-bold text-gray-400"
          >
            Quay Lại Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewPatientList;