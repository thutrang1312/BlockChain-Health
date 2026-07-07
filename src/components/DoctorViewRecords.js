import React, { useState, useEffect } from "react";
import Web3 from "web3";
import { useParams, useNavigate } from "react-router-dom";
import NavBar_Logout from "./NavBar_Logout";
import PatientRegistration from "../build/contracts/PatientRegistration.json";

const DoctorViewPatient = () => {
  const { hhNumber } = useParams(); 
  const navigate = useNavigate();

  const doctorForm = () => {
    navigate("/doctor/" + hhNumber + "/doctorform");
  };

  const viewPatientRecords = () => {
    navigate("/patient/" + hhNumber + "/viewrecords");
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

          const result = await contractInstance.methods.getPatientDetails(hhNumber).call();
          setPatientDetails(result);
        } catch (error) {
          console.error('Lỗi khi lấy thông tin bệnh nhân:', error);
          setError('Không thể truy xuất thông tin bệnh nhân từ Blockchain.');
        }
      } else {
        setError('Vui lòng cài đặt MetaMask để xem dữ liệu.');
      }
      setIsLoading(false);
    };

    init();
  }, [hhNumber]);

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans">
      <NavBar_Logout />
      
      <div className="flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-gray-900 to-black">
        <div className="w-full max-w-4xl bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-8 rounded-3xl shadow-2xl mt-6 transition-all duration-500 hover:border-blue-500/50">
          
          <h2 className="text-3xl font-extrabold mb-10 text-center bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent uppercase tracking-wider">
            Hồ Sơ Chi Tiết Bệnh Nhân
          </h2>

          {isLoading ? (
            <div className="text-center py-20 animate-pulse text-gray-500 text-xl">Đang truy xuất dữ liệu bệnh án...</div>
          ) : patientDetails ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
              {/* Cột trái */}
              <div className="space-y-4">
                <div className="bg-gray-700/30 p-4 rounded-2xl border border-gray-600">
                  <span className="text-blue-400 text-xs uppercase font-bold tracking-widest">Họ và Tên</span>
                  <p className="text-xl font-semibold">{patientDetails.name}</p>
                </div>
                <div className="bg-gray-700/30 p-4 rounded-2xl border border-gray-600">
                  <span className="text-blue-400 text-xs uppercase font-bold tracking-widest">Ngày sinh</span>
                  <p className="text-xl font-semibold">{patientDetails.dateOfBirth}</p>
                </div>
                <div className="bg-gray-700/30 p-4 rounded-2xl border border-gray-600">
                  <span className="text-blue-400 text-xs uppercase font-bold tracking-widest">Giới tính</span>
                  <p className="text-xl font-semibold">{patientDetails.gender === 'Male' ? 'Nam' : 'Nữ'}</p>
                </div>
              </div>

              {/* Cột phải */}
              <div className="space-y-4">
                <div className="bg-gray-700/30 p-4 rounded-2xl border border-gray-600">
                  <span className="text-emerald-400 text-xs uppercase font-bold tracking-widest">Nhóm máu</span>
                  <p className="text-xl font-semibold text-emerald-400">{patientDetails.bloodGroup}</p>
                </div>
                <div className="bg-gray-700/30 p-4 rounded-2xl border border-gray-600">
                  <span className="text-blue-400 text-xs uppercase font-bold tracking-widest">Địa chỉ</span>
                  <p className="text-lg font-medium leading-tight">{patientDetails.homeAddress}</p>
                </div>
                <div className="bg-gray-700/30 p-4 rounded-2xl border border-gray-600">
                  <span className="text-blue-400 text-xs uppercase font-bold tracking-widest">Email liên lạc</span>
                  <p className="text-lg font-medium">{patientDetails.email}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-center text-red-400 py-10 bg-red-900/10 rounded-2xl border border-red-900/20">{error}</p>
          )}

          {/* Nhóm nút bấm điều hướng */}
          <div className="flex flex-col sm:flex-row justify-center gap-4 border-t border-gray-700 pt-8">
            <button
              onClick={viewPatientRecords}
              className="px-8 py-4 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-2xl transition-all shadow-lg transform hover:-translate-y-1"
            >
              📂 Xem Bệnh Án (IPFS)
            </button>
            
            <button
              onClick={doctorForm}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-900/20 transform hover:-translate-y-1"
            >
              📝 Kê Đơn & Tư Vấn
            </button>

            <button
              onClick={() => navigate(-1)}
              className="px-8 py-4 bg-gray-800 border border-gray-600 hover:bg-gray-700 text-gray-300 font-bold rounded-2xl transition-all transform hover:-translate-y-1"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorViewPatient;