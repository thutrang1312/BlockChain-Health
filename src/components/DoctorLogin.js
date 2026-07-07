import React, { useState } from "react";
import Web3 from "web3";
import DoctorRegistration from "../build/contracts/DoctorRegistration.json";
import { useNavigate } from "react-router-dom";
import "../CSS/DoctorLoginPage.css";
import NavBar from "./NavBar";

const DoctorLogin = () => {
  const navigate = useNavigate();
  const [hhNumberError, sethhNumberError] = useState("");
  const [hhNumber, sethhNumber] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handlehhNumberChange = (e) => {
    const inputhhNumber = e.target.value;
    const phoneRegex = /^\d{6}$/;
    sethhNumber(inputhhNumber);
    sethhNumberError(
      phoneRegex.test(inputhhNumber)
        ? ""
        : "Vui lòng nhập đúng 6 chữ số định danh."
    );
  };

  const handleCheckRegistration = async () => {
    if (!hhNumber || !password) {
      alert("Vui lòng nhập đầy đủ Mã định danh và Mật khẩu.");
      return;
    }

    if (!window.ethereum) {
      alert("Vui lòng cài đặt MetaMask.");
      return;
    }

    setIsLoading(true);
    try {
      const web3 = new Web3(window.ethereum);
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const currentWallet = accounts?.[0];

      if (!currentWallet) {
        alert("Vui lòng kết nối MetaMask trước khi đăng nhập.");
        return;
      }

      const networkId = await web3.eth.net.getId();
      const deployedNetwork = DoctorRegistration.networks[networkId];

      if (!deployedNetwork) {
        alert(
          `Không tìm thấy DoctorRegistration trên network id ${networkId}.\n\n` +
          "Vui lòng chọn đúng mạng Ganache trong MetaMask rồi thử lại."
        );
        return;
      }

      const contract = new web3.eth.Contract(
        DoctorRegistration.abi,
        deployedNetwork.address
      );

      const isRegisteredResult = await contract.methods
        .isRegisteredDoctor(hhNumber)
        .call();

      if (!isRegisteredResult) {
        alert(
          "Mã bác sĩ này chưa được đăng ký trên blockchain hiện tại.\n\n" +
          "Nếu bạn vừa chạy migrate --reset, dữ liệu đăng ký cũ đã mất. Vui lòng đăng ký lại bác sĩ bằng đúng ví MetaMask."
        );
        return;
      }

      const doctor = await contract.methods
        .getDoctorDetails(hhNumber)
        .call({ from: currentWallet });

      if (doctor[0].toLowerCase() !== currentWallet.toLowerCase()) {
        alert(
          `Ví không khớp!\n\n` +
          `Ví đã đăng ký: ${doctor[0]}\n` +
          `Ví hiện tại: ${currentWallet}\n\n` +
          `Vui lòng chọn ví MetaMask đúng.`
        );
        return;
      }

      const isValidPassword = await contract.methods
        .validatePassword(hhNumber, password)
        .call({ from: currentWallet });

      if (isValidPassword) {
        localStorage.setItem("doctorHH", hhNumber);
        localStorage.setItem("doctorWallet", currentWallet);
        localStorage.setItem("doctorName", doctor[1]);
        navigate("/doctor/" + hhNumber);
      } else {
        alert("Mật khẩu không chính xác.");
      }
    } catch (error) {
      console.error("Lỗi đăng nhập:", error);
      const message = error?.message || "";
      if (message.includes("Only registered doctor can")) {
        alert("Ví MetaMask hiện tại không phải ví đã đăng ký cho bác sĩ này.");
      } else {
        alert("Đã xảy ra lỗi khi kết nối với Blockchain: " + message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const cancelOperation = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <NavBar />
      <div className="flex flex-col justify-center items-center h-[calc(100vh-100px)] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-gray-900 to-black p-4 font-sans text-white">
        <div className="w-full max-w-md bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-10 rounded-3xl shadow-2xl transition-all duration-500 hover:border-blue-500/50">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent uppercase tracking-wider">
              Bác Sĩ Đăng Nhập
            </h2>
            <p className="text-gray-400 mt-2 text-sm">Truy cập hệ thống quản lý bệnh án bảo mật</p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block font-bold text-gray-300 mb-2 text-sm uppercase tracking-wide">
                Mã Định Danh HH (6 số)
              </label>
              <input
                id="hhNumber"
                type="text"
                required
                className={`w-full p-3 bg-gray-700/50 border ${hhNumberError ? "border-red-500" : "border-gray-600"} rounded-xl text-white focus:border-blue-500 transition-all outline-none`}
                placeholder="Nhập mã số định danh bác sĩ"
                value={hhNumber}
                onChange={handlehhNumberChange}
              />
              {hhNumberError && <p className="text-red-500 text-xs mt-1">{hhNumberError}</p>}
            </div>

            <div>
              <label className="block font-bold text-gray-300 mb-2 text-sm uppercase tracking-wide">
                Mật Khẩu Hệ Thống
              </label>
              <input
                type="password"
                placeholder="Nhập mật khẩu của bạn"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:border-blue-500 transition-all outline-none"
                required
              />
            </div>

            <div className="flex flex-col gap-4 mt-8">
              <button
                onClick={handleCheckRegistration}
                disabled={isLoading}
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 text-white font-bold rounded-xl shadow-lg transition-all transform hover:-translate-y-1 active:scale-95"
              >
                {isLoading ? "Đang xác thực..." : "Đăng Nhập"}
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

        <p className="mt-8 text-gray-500 text-xs text-center px-4 max-w-xs">
          Hệ thống sử dụng mật khẩu được mã hóa và xác thực trực tiếp trên Smart Contract của Ethereum.
        </p>
      </div>
    </div>
  );
};

export default DoctorLogin;
