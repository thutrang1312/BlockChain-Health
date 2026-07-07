import React, { useState, useEffect } from "react";
import PatientRegistration from "../build/contracts/PatientRegistration.json";
import Web3 from "web3";
import { useNavigate, useParams } from "react-router-dom";
import "../CSS/PatientWritePermission.css";
import "../big_css/CreateEHR.css";
import NavBar_Logout from "./NavBar_Logout";

const ViewProfile = () => {
  const { hhNumber } = useParams();
  const navigate = useNavigate();
  const [contract, setContract] = useState(null);
  const [patientDetails, setPatientDetails] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      if (window.ethereum) {
        try {
          const web3Instance = new Web3(window.ethereum);
          const networkId = await web3Instance.eth.net.getId();
          const deployedNetwork = PatientRegistration.networks[networkId];
          const contractInstance = new web3Instance.eth.Contract(
            PatientRegistration.abi,
            deployedNetwork && deployedNetwork.address,
          );
          setContract(contractInstance);

          const result = await contractInstance.methods.getPatientDetails(hhNumber).call();
          setPatientDetails(result);
        } catch (error) {
          console.error('Lỗi khi tải thông tin hồ sơ:', error);
          setError('Không thể kết nối với mạng Blockchain để lấy dữ liệu.');
        }
      } else {
        setError('Vui lòng cài đặt MetaMask để xem thông tin hồ sơ.');
      }
      setIsLoading(false);
    };
    init();
  }, [hhNumber]);

  const cancelOperation = () => {
    navigate("/patient/" + hhNumber);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans">
      <NavBar_Logout />
      
      <div className="flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-900/20 via-gray-900 to-black min-h-[calc(100vh-100px)]">
        
        <div className="w-full max-w-4xl bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-8 rounded-3xl shadow-2xl transition-all duration-500 hover:border-emerald-500/50">
          
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-emerald-400 to-blue-400 bg-clip-text text-transparent uppercase tracking-wider">
              Thông Tin Hồ Sơ Cá Nhân
            </h1>
            <p className="text-gray-400 mt-2">Dữ liệu định danh được bảo mật trên Smart Contract</p>
          </div>

          {isLoading ? (
            <div className="text-center py-20 animate-pulse text-gray-500 text-xl font-mono">Đang giải mã dữ liệu...</div>
          ) : patientDetails ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
              
              {/* Thông tin cơ bản */}
              <div className="space-y-4">
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">👤</span>
                  <div>
                    <span className="text-emerald-400 text-xs uppercase font-bold tracking-widest">Họ và Tên</span>
                    <p className="text-xl font-semibold">{patientDetails.name}</p>
                  </div>
                </div>

                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">📅</span>
                  <div>
                    <span className="text-emerald-400 text-xs uppercase font-bold tracking-widest">Ngày sinh</span>
                    <p className="text-xl font-semibold">{patientDetails.dateOfBirth}</p>
                  </div>
                </div>

                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">⚧️</span>
                  <div>
                    <span className="text-emerald-400 text-xs uppercase font-bold tracking-widest">Giới tính</span>
                    <p className="text-xl font-semibold">{patientDetails.gender === 'Male' ? 'Nam' : 'Nữ'}</p>
                  </div>
                </div>
              </div>

              {/* Thông tin y tế & Liên lạc */}
              <div className="space-y-4">
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">🩸</span>
                  <div>
                    <span className="text-red-400 text-xs uppercase font-bold tracking-widest">Nhóm máu</span>
                    <p className="text-xl font-semibold">{patientDetails.bloodGroup}</p>
                  </div>
                </div>

                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">📍</span>
                  <div>
                    <span className="text-emerald-400 text-xs uppercase font-bold tracking-widest">Địa chỉ</span>
                    <p className="text-lg font-medium leading-tight">{patientDetails.homeAddress}</p>
                  </div>
                </div>

                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600 flex items-center space-x-4">
                  <span className="text-2xl">📧</span>
                  <div>
                    <span className="text-emerald-400 text-xs uppercase font-bold tracking-widest">Email</span>
                    <p className="text-lg font-medium">{patientDetails.email}</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center text-red-400 py-10 bg-red-900/10 rounded-2xl border border-red-900/20 mb-8">{error}</div>
          )}

          {/* Nút đóng */}
          <div className="flex justify-center border-t border-gray-700 pt-8">
            <button
              onClick={cancelOperation}
              className="px-10 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-2xl transition-all shadow-lg transform hover:-translate-y-1 active:scale-95"
            >
              Quay Lại Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewProfile;