import React, { useState } from "react";
import Web3 from "web3";
import PatientRegistration from "../build/contracts/PatientRegistration.json";
import { useNavigate } from "react-router-dom";
import "../CSS/DoctorLoginPage.css";
import NavBar from "./NavBar";

const PatientLogin = () => {
  const navigate = useNavigate();
  const [hhNumberError, sethhNumberError] = useState("");
  const [hhNumber, sethhNumber] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handlehhNumberChange = (e) => {
    const inputhhNumber = e.target.value;
    const phoneRegex = /^\d{6}$/;
    if (phoneRegex.test(inputhhNumber)) {
      sethhNumber(inputhhNumber);
      sethhNumberError("");
    } else {
      sethhNumber(inputhhNumber);
      sethhNumberError("Vui lòng nhập đúng 6 chữ số định danh bệnh nhân.");
    }
  };

  const handleCheckRegistration = async () => {
    if (!hhNumber || !password) {
      alert("Vui lòng điền đầy đủ Mã định danh và Mật khẩu.");
      return;
    }

    setIsLoading(true);
    try {
      const web3 = new Web3(window.ethereum);
      
      // ✅ LẤY VÍ HIỆN TẠI TỪ METAMASK
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      const currentWallet = accounts[0];
      
      if (!currentWallet) {
        alert("❌ Vui lòng kết nối MetaMask trước khi đăng nhập.");
        setIsLoading(false);
        return;
      }

      const networkId = await web3.eth.net.getId();
      const deployedNetwork = PatientRegistration.networks[networkId];
      const contract = new web3.eth.Contract(
        PatientRegistration.abi,
        deployedNetwork && deployedNetwork.address
      );

      // Kiểm tra bệnh nhân đã tồn tại trên Blockchain chưa
      const isRegisteredResult = await contract.methods
        .isRegisteredPatient(hhNumber)
        .call();

      if (isRegisteredResult) {
        // ✅ LẤY THÔNG TIN BỆNH NHÂN ĐÃ ĐĂNG KÝ
        const patient = await contract.methods
          .getPatientDetails(hhNumber)
          .call();
        
        // ✅ KIỂM TRA VÍ
        if (patient[0].toLowerCase() !== currentWallet.toLowerCase()) {
          alert(
            `❌ Ví không khớp!\n\n` +
            `Ví đã đăng ký: ${patient[0]}\n` +
            `Ví hiện tại: ${currentWallet}\n\n` +
            `Vui lòng chọn ví MetaMask đúng.`
          );
          setIsLoading(false);
          return;
        }

        // ✅ CHỈ KIỂM TRA PASSWORD SAU KHI VÍ ĐÚNG
        const isValidPassword = await contract.methods
          .validatePassword(hhNumber, password)
          .call({ from: currentWallet });

        if (isValidPassword) {
          localStorage.setItem("patientHH", hhNumber);
          localStorage.setItem("patientWallet", currentWallet);
          navigate("/patient/" + hhNumber);
        } else {
          alert("❌ Mật khẩu không chính xác. Vui lòng thử lại.");
        }
      } else {
        alert("❌ Bệnh nhân này chưa được đăng ký trên hệ thống.");
      }
    } catch (error) {
      console.error("Lỗi xác thực:", error);
      
      if (error.message.includes("Only patient owner can")) {
        alert("❌ Lỗi: Bạn không phải chủ sở hữu ví của bệnh nhân này.\nVui lòng chọn ví MetaMask chính xác.");
      } else {
        alert("❌ Đã xảy ra lỗi khi kết nối với mạng Blockchain.");
      }
    }
    setIsLoading(false);
  };

  const cancelOperation = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <NavBar />
      <div className="flex flex-col justify-center items-center h-[calc(100vh-100px)] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-900/20 via-gray-900 to-black p-4 font-sans text-white">
        
        {/* Card Đăng nhập với hiệu ứng kính mờ đặc trưng bệnh nhân (Emerald) */}
        <div className="w-full max-w-md bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-10 rounded-3xl shadow-2xl transition-all duration-500 hover:border-emerald-500/50">
          
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold bg-gradient-to-r from-emerald-400 to-blue-400 bg-clip-text text-transparent uppercase tracking-wider">
              Bệnh Nhân Đăng Nhập
            </h2>
            <p className="text-gray-400 mt-2 text-sm">Quản lý hồ sơ sức khỏe cá nhân bảo mật</p>
          </div>

          <div className="space-y-6">
            {/* Mã số định danh HH */}
            <div>
              <label className="block font-bold text-gray-300 mb-2 text-sm uppercase tracking-wide">
                Mã Định Danh HH (6 số)
              </label>
              <input
                id="hhNumber"
                type="text"
                required
                className={`w-full p-3 bg-gray-700/50 border ${hhNumberError ? 'border-red-500' : 'border-gray-600'} rounded-xl text-white focus:border-emerald-500 transition-all outline-none`}
                placeholder="Nhập mã số định danh 6 chữ số"
                value={hhNumber}
                onChange={handlehhNumberChange}
              />
              {hhNumberError && <p className="text-red-500 text-xs mt-1">{hhNumberError}</p>}
            </div>

            {/* Mật khẩu */}
            <div>
              <label className="block font-bold text-gray-300 mb-2 text-sm uppercase tracking-wide">
                Mật Khẩu Truy Cập
              </label>
              <input
                type="password"
                placeholder="Nhập mật khẩu của bạn"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:border-emerald-500 transition-all outline-none"
                required
              />
            </div>

            {/* Nhóm nút bấm */}
            <div className="flex flex-col gap-4 mt-8">
              <button
                onClick={handleCheckRegistration}
                disabled={isLoading}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 text-white font-bold rounded-xl shadow-lg transition-all transform hover:-translate-y-1 active:scale-95"
              >
                {isLoading ? "Đang kiểm tra sổ cái..." : "Vào Hệ Thống"}
              </button>
              
              <button
                onClick={cancelOperation}
                className="w-full py-2 text-gray-400 hover:text-white transition-colors text-sm font-medium"
              >
                Hủy bỏ & Quay lại
              </button>
            </div>
          </div>
        </div>

        <p className="mt-8 text-gray-500 text-xs text-center px-4 max-w-xs leading-relaxed">
          Lưu ý: Bạn cần mở khóa ví **MetaMask** để hệ thống có thể xác thực chữ ký số của bạn.
        </p>
      </div>
    </div>
  );
};

export default PatientLogin;