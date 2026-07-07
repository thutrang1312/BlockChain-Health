import React, { useState, useEffect } from "react";
import Web3 from "web3";
import { useParams, useNavigate } from "react-router-dom";
import NavBar_Logout from "./NavBar_Logout";
import DiagnosticRegistration from "../build/contracts/DiagnosticRegistration.json";

const DiagnosticDashBoard = () => {
  const { hhNumber } = useParams();
  const navigate = useNavigate();
  const [diagnosticDetails, setDiagnosticDetails] = useState(null);
  const [labRequests, setLabRequests] = useState([]);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const normalizeHospitalName = (value) =>
    (value || "").trim().replace(/\s+/g, " ").toLowerCase();

  const mergeRequestsById = (...groups) => {
    const merged = new Map();
    groups.flat().forEach((request) => {
      if (request?.requestId) {
        merged.set(String(request.requestId), request);
      }
    });
    return Array.from(merged.values());
  };

  const diagnosticUpload = () => {
    navigate("/diagnostic/" + hhNumber + "/diagnosticform");
  };

  const viewDiagnosticProfile = () => {
    navigate("/diagnostic/" + hhNumber + "/viewdiagnosticprofile");
  };

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      setError(null);

      if (!window.ethereum) {
        setError("Yêu cầu cài đặt MetaMask để tiếp tục.");
        setIsLoading(false);
        return;
      }

      try {
        const web3Instance = new Web3(window.ethereum);
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        const currentWallet = accounts?.[0];
        const networkId = await web3Instance.eth.net.getId();
        const deployedNetwork = DiagnosticRegistration.networks[networkId];

        if (!deployedNetwork) {
          setError(
            `Không tìm thấy DiagnosticRegistration trên network id ${networkId}. Vui lòng chọn đúng mạng Ganache trong MetaMask.`
          );
          setIsLoading(false);
          return;
        }

        const contractInstance = new web3Instance.eth.Contract(
          DiagnosticRegistration.abi,
          deployedNetwork.address
        );

        const isRegistered = await contractInstance.methods
          .isRegisteredDiagnostic(hhNumber)
          .call();

        if (!isRegistered) {
          setError(
            "Mã trung tâm này chưa được đăng ký trên blockchain hiện tại. Nếu vừa migrate --reset, hãy đăng ký lại trung tâm rồi đăng nhập lại."
          );
          setIsLoading(false);
          return;
        }

        const result = await contractInstance.methods
          .getDiagnosticDetails(hhNumber)
          .call({ from: currentWallet });
        setDiagnosticDetails(result);

        const hospitalName = result[2];
        if (hospitalName) {
          const hospitalRequests = await contractInstance.methods
            .getLabTestRequestsByHospital(hospitalName)
            .call();
          let allRequests = [];
          if (contractInstance.methods.getAllLabTestRequests) {
            allRequests = await contractInstance.methods
              .getAllLabTestRequests()
              .call();
          }

          const normalizedHospital = normalizeHospitalName(hospitalName);
          const matchedRequests = allRequests.filter(
            (request) =>
              normalizeHospitalName(request.hospitalName) === normalizedHospital
          );

          setLabRequests(mergeRequestsById(hospitalRequests, matchedRequests));
        }
      } catch (err) {
        console.error("Lỗi khi tải dashboard trung tâm:", err);
        const message = err?.message || "";
        if (message.includes("Only registered diagnostic can view details")) {
          setError(
            "Ví MetaMask hiện tại không phải ví đã đăng ký cho trung tâm này. Hãy đổi sang đúng ví trung tâm rồi refresh lại."
          );
        } else if (message.includes("Diagnostic not registered")) {
          setError(
            "Mã trung tâm này chưa tồn tại trên blockchain hiện tại. Vui lòng đăng ký lại trung tâm rồi đăng nhập lại."
          );
        } else {
          setError("Không thể kết nối với mạng Blockchain để lấy dữ liệu trung tâm.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, [hhNumber]);

  const openRequest = (request) => {
    navigate("/diagnostic/" + hhNumber + "/diagnosticform", {
      state: {
        requestId: request.requestId,
        patientHH: request.patientHH,
        doctorHH: request.doctorHH,
        testType: request.testType,
        hospitalName: request.hospitalName,
        note: request.note,
      },
    });
  };

  const pendingRequests = labRequests.filter((request) => !request.fulfilled);

  return (
    <div className="min-h-screen bg-gray-900">
      <NavBar_Logout />

      <div className="flex flex-col justify-center items-center min-h-[calc(100vh-100px)] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-900/20 via-gray-900 to-black p-4">
        <div className="w-full max-w-2xl bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-10 rounded-3xl shadow-2xl text-center transition-all duration-500 hover:border-purple-500/50">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent uppercase tracking-tight">
            Bảng Điều Khiển Chẩn Đoán
          </h2>

          {isLoading ? (
            <div className="mb-12 animate-pulse text-gray-500">Đang tải dữ liệu từ Blockchain...</div>
          ) : diagnosticDetails ? (
            <div className="mb-12">
              <p className="text-gray-400 text-lg mb-2">Chào mừng trở lại,</p>
              <p className="text-2xl sm:text-3xl font-bold text-white">
                Trung tâm: <span className="text-purple-400">{diagnosticDetails[1]}</span>
              </p>
              <div className="mt-4 inline-block px-4 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm border border-purple-500/30">
                Mã định danh: {hhNumber}
              </div>
            </div>
          ) : null}

          {error && <p className="text-red-400 mb-6 bg-red-900/20 py-3 px-4 rounded-lg">{error}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <button
              onClick={viewDiagnosticProfile}
              className="group relative flex flex-col items-center justify-center p-6 bg-gray-700/30 border border-gray-600 rounded-2xl transition-all duration-300 hover:bg-purple-600 hover:border-purple-400 hover:shadow-[0_0_20px_rgba(147,51,234,0.3)] transform hover:-translate-y-1"
            >
              <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">📋</span>
              <span className="text-white font-bold tracking-wide">Xem Thông Tin</span>
              <span className="text-xs text-gray-400 group-hover:text-purple-100 mt-1">Cập nhật hồ sơ trung tâm</span>
            </button>

            <button
              onClick={diagnosticUpload}
              className="group relative flex flex-col items-center justify-center p-6 bg-purple-600 border border-purple-500 rounded-2xl transition-all duration-300 hover:bg-purple-500 hover:shadow-[0_0_25px_rgba(147,51,234,0.5)] transform hover:-translate-y-1"
            >
              <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">🧪</span>
              <span className="text-white font-bold tracking-wide">Tạo Báo Cáo Mới</span>
              <span className="text-xs text-purple-100 mt-1">Tải kết quả lên Blockchain</span>
            </button>
          </div>

          <div className="mt-8 text-left border-t border-gray-700 pt-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider">
                  Thông Báo Yêu Cầu Xét Nghiệm
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Chỉ hiển thị yêu cầu thuộc bệnh viện của trung tâm này.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-bold">
                {pendingRequests.length} mới
              </span>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="bg-gray-900/50 border border-gray-700 rounded-2xl p-5 text-center text-gray-500 text-sm">
                Chưa có yêu cầu xét nghiệm mới.
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {[...pendingRequests].reverse().map((request) => (
                  <div
                    key={request.requestId}
                    className="bg-gray-900/60 border border-purple-500/20 rounded-2xl p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-white font-bold">
                          {request.testType} cho {request.patientName || "bệnh nhân"}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Mã BN: <span className="font-mono text-cyan-300">{request.patientHH}</span>
                          {" · "}
                          BS: <span className="text-emerald-300">{request.doctorName || request.doctorHH}</span>
                        </p>
                      </div>
                      <button
                        onClick={() => openRequest(request)}
                        className="flex-shrink-0 px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition-all"
                      >
                        Tạo báo cáo
                      </button>
                    </div>
                    {request.note && (
                      <p className="mt-3 text-xs text-gray-300 bg-black/20 rounded-xl p-3 whitespace-pre-wrap">
                        {request.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="mt-8 text-gray-500 text-sm italic">
          Mọi kết quả chẩn đoán sẽ được lưu trữ phi tập trung và bảo mật qua hệ thống IPFS.
        </p>
      </div>
    </div>
  );
};

export default DiagnosticDashBoard;
