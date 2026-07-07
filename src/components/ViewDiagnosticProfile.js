import React, { useState, useEffect } from "react";
import DiagnosticRegistration from "../build/contracts/DiagnosticRegistration.json";
import Web3 from "web3";
import { useNavigate, useParams } from "react-router-dom";
import "../CSS/PatientWritePermission.css";
import "../big_css/CreateEHR.css";
import NavBar_Logout from "./NavBar_Logout";

const ViewDiagnosticProfile = () => {
  const { hhNumber } = useParams();
  const navigate = useNavigate();
  const [diagnosticDetails, setDiagnosticDetails] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDiagnosticDetails = async () => {
      setIsLoading(true);
      setError(null);

      if (!window.ethereum) {
        setError("Vui lòng cài đặt tiện ích MetaMask.");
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

        const contract = new web3Instance.eth.Contract(
          DiagnosticRegistration.abi,
          deployedNetwork.address
        );

        const isRegistered = await contract.methods
          .isRegisteredDiagnostic(hhNumber)
          .call();

        if (!isRegistered) {
          setError(
            "Mã trung tâm này chưa được đăng ký trên blockchain hiện tại. Nếu vừa migrate --reset, hãy đăng ký lại trung tâm rồi đăng nhập lại."
          );
          setIsLoading(false);
          return;
        }

        const result = await contract.methods
          .getDiagnosticDetails(hhNumber)
          .call({ from: currentWallet });
        setDiagnosticDetails(result);
      } catch (err) {
        console.error("Lỗi khi truy xuất thông tin chẩn đoán:", err);
        const message = err?.message || "";
        if (message.includes("Only registered diagnostic can view details")) {
          setError(
            "Ví MetaMask hiện tại không phải ví đã đăng ký cho trung tâm này. Vui lòng đổi đúng ví rồi refresh lại."
          );
        } else if (message.includes("Diagnostic not registered")) {
          setError(
            "Mã trung tâm này chưa tồn tại trên blockchain hiện tại. Vui lòng đăng ký lại trung tâm rồi đăng nhập lại."
          );
        } else {
          setError("Không thể lấy thông tin từ mạng Blockchain.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchDiagnosticDetails();
  }, [hhNumber]);

  const cancelOperation = () => {
    navigate("/diagnostic/" + hhNumber);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans">
      <NavBar_Logout />

      <div className="flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-900/20 via-gray-900 to-black min-h-[calc(100vh-100px)]">
        <div className="w-full max-w-4xl bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-8 rounded-3xl shadow-2xl transition-all duration-500 hover:border-purple-500/50">
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent uppercase tracking-wider">
              Thông Tin Trung Tâm Chẩn Đoán
            </h1>
            <p className="text-gray-400 mt-2">Dữ liệu được xác thực và bảo mật bởi hợp đồng thông minh</p>
          </div>

          {isLoading ? (
            <div className="text-center py-20 animate-pulse text-gray-500 text-xl font-mono">
              Đang truy vấn sổ cái...
            </div>
          ) : diagnosticDetails ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
              <div className="space-y-4">
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">🔬</span>
                  <div>
                    <span className="text-purple-400 text-xs uppercase font-bold tracking-widest">Tên Trung Tâm</span>
                    <p className="text-xl font-semibold text-gray-100">{diagnosticDetails[1]}</p>
                  </div>
                </div>

                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">🏥</span>
                  <div>
                    <span className="text-purple-400 text-xs uppercase font-bold tracking-widest">Bệnh Viện Liên Kết</span>
                    <p className="text-xl font-semibold text-gray-100">{diagnosticDetails[2]}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">📍</span>
                  <div>
                    <span className="text-purple-400 text-xs uppercase font-bold tracking-widest">Địa Điểm</span>
                    <p className="text-lg font-medium text-gray-100 leading-tight">{diagnosticDetails[3]}</p>
                  </div>
                </div>

                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">📧</span>
                  <div>
                    <span className="text-purple-400 text-xs uppercase font-bold tracking-widest">Email Liên Hệ</span>
                    <p className="text-lg font-medium text-gray-100 break-all">{diagnosticDetails[4]}</p>
                  </div>
                </div>

                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">🆔</span>
                  <div>
                    <span className="text-purple-400 text-xs uppercase font-bold tracking-widest">Mã Định Danh HH</span>
                    <p className="text-lg font-mono font-bold text-yellow-500">{hhNumber}</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center text-red-400 py-10 bg-red-900/10 rounded-2xl border border-red-900/20 mb-8">
              {error}
            </div>
          )}

          <div className="flex justify-center border-t border-gray-700 pt-8">
            <button
              onClick={cancelOperation}
              className="px-10 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-2xl transition-all shadow-lg transform hover:-translate-y-1 active:scale-95 shadow-purple-900/20"
            >
              Quay Lại Bảng Điều Khiển
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewDiagnosticProfile;
