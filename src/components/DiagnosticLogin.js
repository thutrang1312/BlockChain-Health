import React, { useState } from "react";
import Web3 from "web3";
import DiagnosticRegistration from "../build/contracts/DiagnosticRegistration.json";
import { useNavigate } from "react-router-dom";
import "../CSS/DoctorLoginPage.css";
import NavBar from "./NavBar";

const DiagnosticLogin = () => {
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
      const deployedNetwork = DiagnosticRegistration.networks[networkId];

      if (!deployedNetwork) {
        alert(
          `Không tìm thấy DiagnosticRegistration trên network id ${networkId}.\n\n` +
          "Vui lòng chọn đúng mạng Ganache trong MetaMask rồi thử lại."
        );
        return;
      }

      const contract = new web3.eth.Contract(
        DiagnosticRegistration.abi,
        deployedNetwork.address
      );

      const isRegisteredResult = await contract.methods
        .isRegisteredDiagnostic(hhNumber)
        .call();

      if (!isRegisteredResult) {
        alert(
          "Mã trung tâm này chưa được đăng ký trên blockchain hiện tại.\n\n" +
          "Nếu bạn vừa chạy migrate --reset, dữ liệu đăng ký cũ đã mất. Vui lòng đăng ký lại trung tâm bằng đúng ví MetaMask."
        );
        return;
      }

      const diagnostic = await contract.methods
        .getDiagnosticDetails(hhNumber)
        .call({ from: currentWallet });

      if (diagnostic[0].toLowerCase() !== currentWallet.toLowerCase()) {
        alert(
          `Ví không khớp!\n\n` +
          `Ví đã đăng ký: ${diagnostic[0]}\n` +
          `Ví hiện tại: ${currentWallet}\n\n` +
          `Vui lòng chọn ví MetaMask đúng.`
        );
        return;
      }

      const isValidPassword = await contract.methods
        .validatePassword(hhNumber, password)
        .call({ from: currentWallet });

      if (isValidPassword) {
        localStorage.setItem("diagnosticHH", hhNumber);
        localStorage.setItem("diagnosticName", diagnostic[1]);
        localStorage.setItem("hospitalName", diagnostic[2]);
        localStorage.setItem("diagnosticWallet", currentWallet);
        navigate("/diagnostic/" + hhNumber);
      } else {
        alert("Mật khẩu không chính xác. Vui lòng thử lại.");
      }
    } catch (error) {
      console.error("Lỗi kiểm tra đăng nhập:", error);
      const message = error?.message || "";
      if (message.includes("Only registered diagnostic can")) {
        alert("Ví MetaMask hiện tại không phải ví đã đăng ký cho trung tâm này.");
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
      <div className="flex flex-col justify-center items-center h-[calc(100vh-100px)] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-900/20 via-gray-900 to-black p-4 font-sans">
        <div className="w-full max-w-md bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-10 rounded-3xl shadow-2xl transition-all duration-500 hover:border-purple-500/50">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent uppercase tracking-wider">
              Trung Tâm Chẩn Đoán
            </h2>
            <p className="text-gray-400 mt-2">Đăng nhập để quản lý báo cáo y tế</p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block font-bold text-gray-300 mb-2 text-sm uppercase">
                Mã Định Danh HH (6 số)
              </label>
              <input
                id="hhNumber"
                type="text"
                required
                className={`w-full p-3 bg-gray-700/50 border ${hhNumberError ? "border-red-500" : "border-gray-600"} rounded-xl text-white focus:border-purple-500 transition-all outline-none`}
                placeholder="Nhập mã định danh của bạn"
                value={hhNumber}
                onChange={handlehhNumberChange}
              />
              {hhNumberError && <p className="text-red-500 text-xs mt-1">{hhNumberError}</p>}
            </div>

            <div>
              <label className="block font-bold text-gray-300 mb-2 text-sm uppercase">
                Mật Khẩu Hệ Thống
              </label>
              <input
                type="password"
                placeholder="Nhập mật khẩu truy cập"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:border-purple-500 transition-all outline-none"
                required
              />
            </div>

            <div className="flex flex-col gap-4 mt-8">
              <button
                onClick={handleCheckRegistration}
                disabled={isLoading}
                className="w-full py-4 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 text-white font-bold rounded-xl shadow-lg transition-all transform hover:-translate-y-1 active:scale-95"
              >
                {isLoading ? "Đang xác thực..." : "Đăng Nhập Ngay"}
              </button>
              <button
                onClick={cancelOperation}
                className="w-full py-3 text-gray-400 hover:text-white transition-colors text-sm font-medium"
              >
                Quay lại trang chủ
              </button>
            </div>
          </div>
        </div>

        <p className="mt-8 text-gray-500 text-xs text-center px-4">
          Hệ thống yêu cầu ví MetaMask để xác thực quyền ghi dữ liệu lên Blockchain.
        </p>
      </div>
    </div>
  );
};

export default DiagnosticLogin;
