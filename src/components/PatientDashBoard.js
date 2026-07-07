import React, { useEffect, useState } from "react";
import Web3 from "web3";
import { useParams, useNavigate } from "react-router-dom";
import "../CSS/PatientDashBoard.css";
import NavBar_Logout from "./NavBar_Logout";
import PatientRegistration from "../build/contracts/PatientRegistration.json";

const PatientDashBoard = () => {
  const { hhNumber } = useParams();
  const navigate = useNavigate();
  
  const viewRecord = () => {
    navigate("/patient/" + hhNumber + "/viewrecords");
  };

  const viewprofile = () => {
    navigate("/patient/" + hhNumber + "/viewprofile");
  };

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

          // Truy xuất thông tin bệnh nhân
          const result = await contractInstance.methods.getPatientDetails(hhNumber).call();
          setPatientDetails(result);
        } catch (error) {
          console.error('Lỗi khi tải thông tin bệnh nhân:', error);
          setError('Không thể kết nối với mạng Blockchain để lấy dữ liệu.');
        }
      } else {
        setError('Vui lòng cài đặt và đăng nhập vào MetaMask để tiếp tục.');
      }
      setIsLoading(false);
    };

    init();
  }, [hhNumber]);

  return (
    <div className="min-h-screen bg-gray-900">
      <NavBar_Logout />
      
      <div className="flex flex-col justify-center items-center h-[calc(100vh-100px)] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-900/20 via-gray-900 to-black p-4 font-sans text-white">
        
        {/* Khối giao diện chính (Glassmorphism Emerald) */}
        <div className="w-full max-w-2xl bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-10 rounded-3xl shadow-2xl text-center transition-all duration-500 hover:border-emerald-500/50">
          
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 bg-gradient-to-r from-emerald-400 to-blue-400 bg-clip-text text-transparent uppercase tracking-tight">
            Bảng Điều Khiển Bệnh Nhân
          </h2>

          {isLoading ? (
            <div className="mb-12 animate-pulse text-gray-500">Đang đồng bộ dữ liệu Blockchain...</div>
          ) : patientDetails ? (
            <div className="mb-12">
              <p className="text-gray-400 text-lg mb-2">Chào mừng trở lại,</p>
              <p className="text-2xl sm:text-3xl font-bold text-white">
                <span className="text-emerald-400">{patientDetails.name}</span>
              </p>
              <div className="mt-4 inline-block px-4 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-sm border border-emerald-500/30 font-mono">
                Mã định danh: {hhNumber}
              </div>
            </div>
          ) : null}

          {error && <p className="text-red-400 mb-6 bg-red-900/20 py-2 rounded-lg">{error}</p>}

          {/* Các nút chức năng thiết kế dạng Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <button
              onClick={viewprofile}
              className="group relative flex flex-col items-center justify-center p-6 bg-gray-700/30 border border-gray-600 rounded-2xl transition-all duration-300 hover:bg-emerald-600/20 hover:border-emerald-500 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)] transform hover:-translate-y-1"
            >
              <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">👤</span>
              <span className="text-white font-bold tracking-wide">Hồ Sơ Cá Nhân</span>
              <span className="text-xs text-gray-400 group-hover:text-emerald-300 mt-1">Xem & quản lý thông tin</span>
            </button>

            <button
              onClick={viewRecord}
              className="group relative flex flex-col items-center justify-center p-6 bg-emerald-600 border border-emerald-500 rounded-2xl transition-all duration-300 hover:bg-emerald-500 hover:shadow-[0_0_25px_rgba(16,185,129,0.4)] transform hover:-translate-y-1"
            >
              <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">📂</span>
              <span className="text-white font-bold tracking-wide">Bệnh Án Điện Tử</span>
              <span className="text-xs text-emerald-100 mt-1">Truy xuất dữ liệu IPFS</span>
            </button>
          </div>

        </div>

        <p className="mt-8 text-gray-500 text-sm italic">
          Mọi dữ liệu y tế của bạn được mã hóa và bảo vệ bởi sổ cái phi tập trung.
        </p>
      </div>
    </div>
  );
};

export default PatientDashBoard;