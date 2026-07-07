import React, { useState, useEffect } from "react";
import Web3 from "web3";
import DiagnosticRegistration from "../build/contracts/DiagnosticRegistration.json";
import { useNavigate } from "react-router-dom";
import "../CSS/DoctorRegistration.css"; // Dùng chung CSS với Doctor
import NavBar from "./NavBar";

const DiagnosticRegistry = () => {
  const [web3, setWeb3] = useState(null);
  const [contract, setContract] = useState(null);
  const [diagnosticAddress, setDiagnosticAddress] = useState("");
  const [diagnosticName, setDiagnosticName] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [diagnosticLocation, setDiagnosticLocation] = useState("");
  const [hhNumber, sethhNumber] = useState("");
  const [hhNumberError, sethhNumberError] = useState("");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  // 1. Khởi tạo và đồng bộ ví
  useEffect(() => {
    const init = async () => {
      if (window.ethereum) {
        try {
          // Sử dụng eth_requestAccounts (chuẩn mới)
          const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
          const web3Instance = new Web3(window.ethereum);
          setWeb3(web3Instance);
          setDiagnosticAddress(accounts[0]); // Tự động điền ví hiện tại

          // Ép chuyển sang mạng Ganache (1337)
          let networkId = await web3Instance.eth.net.getId();
          if (networkId !== 1337) {
            try {
              await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: '0x539' }], // 1337 in Hex
              });
              networkId = await web3Instance.eth.net.getId();
            } catch (err) {
              console.log("Cần cấu hình mạng Ganache 1337 trong MetaMask");
            }
          }

          const deployedNetwork = DiagnosticRegistration.networks[networkId];
          if (deployedNetwork && deployedNetwork.address) {
            const contractInstance = new web3Instance.eth.Contract(
              DiagnosticRegistration.abi,
              deployedNetwork.address
            );
            setContract(contractInstance);
            console.log("✅ Kết nối Diagnostic Contract thành công");
          } else {
            alert("Hợp đồng chưa được deploy lên mạng này!");
          }
        } catch (error) {
          console.error("Lỗi khởi tạo:", error);
        }
      } else {
        alert("Vui lòng cài đặt MetaMask!");
      }
    };
    init();

    if (window.ethereum) {
      window.ethereum.on('chainChanged', () => window.location.reload());
      window.ethereum.on('accountsChanged', (accs) => {
        setDiagnosticAddress(accs[0]);
        // window.location.reload();
        console.log("Đã tự động cập nhật ví mới:", accs[0]);
      });
    }
  }, []);

  // 2. Hàm ép chọn ví khác (Account 3, 4...)
  const requestNewConnection = async () => {
    if (window.ethereum) {
      try {
        await window.ethereum.request({
          method: "wallet_requestPermissions",
          params: [{ eth_accounts: {} }],
        });
        window.location.reload();
      } catch (error) {
        console.error("Hủy yêu cầu");
      }
    }
  };

  const handleRegister = async () => {
    // Validate cơ bản
    if (!diagnosticAddress || !diagnosticName || !hhNumber || !password || !confirmPassword) {
      alert("Vui lòng điền các trường bắt buộc!");
      return;
    }

    if (hhNumber.length !== 6) {
      sethhNumberError("Mã định danh phải đủ 6 chữ số.");
      return;
    }

    if (password !== confirmPassword) {
      setConfirmPasswordError("Mật khẩu không khớp.");
      return;
    }

    setIsLoading(true);
    try {
      // Lấy ví thực tế từ MetaMask để ký giao dịch
      const accounts = await web3.eth.getAccounts();
      const currentSender = accounts[0];

      // Cảnh báo nếu ví nhập tay khác ví MetaMask đang mở
      if (diagnosticAddress.toLowerCase() !== currentSender.toLowerCase()) {
        const confirm = window.confirm("Ví nhập trong ô khác với ví đang mở trên MetaMask. Bạn vẫn muốn dùng ví MetaMask để trả phí?");
        if (!confirm) { setIsLoading(false); return; }
      }

      // Kiểm tra trùng lặp
      const isReg = await contract.methods.isRegisteredDiagnostic(hhNumber).call();
      if (isReg) {
        alert("Trung tâm này đã tồn tại!");
        setIsLoading(false);
        return;
      }

      // Gửi giao dịch lên Blockchain
      await contract.methods
        .registerDiagnostic(diagnosticName, hospitalName, diagnosticLocation, email, hhNumber, password)
        .send({ 
            from: currentSender,
            gas: 3000000 
        });

      alert("🎉 Đăng ký Trung tâm Chẩn đoán thành công!");
      navigate("/");
    } catch (error) {
      console.error(error);
      alert("Lỗi Blockchain: " + error.message);
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <NavBar />
      <div className="flex items-center justify-center p-6 bg-gradient-to-b from-gray-900 to-black font-sans">
        <div className="w-full max-w-4xl bg-gray-800/40 backdrop-blur-xl p-8 rounded-3xl border border-gray-700 shadow-2xl mt-8">
          <h2 className="text-3xl text-purple-400 mb-8 font-extrabold text-center uppercase tracking-widest">
            Đăng Ký Trung Tâm Chẩn Đoán
          </h2>
          
          <form className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Địa chỉ ví */}
            <div className="md:col-span-2">
              <div className="flex justify-between items-center mb-2">
                <label className="block font-bold text-gray-300">Địa Chỉ Ví Crypto</label>
                <button type="button" onClick={requestNewConnection} className="text-xs text-purple-400 underline">
                  Kết nối ví khác
                </button>
              </div>
              <input
                type="text"
                placeholder="0x..."
                value={diagnosticAddress}
                onChange={(e) => setDiagnosticAddress(e.target.value)}
                className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-300 mb-2">Tên Trung Tâm</label>
              <input type="text" value={diagnosticName} onChange={(e) => setDiagnosticName(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>
            <div>
              <label className="block font-bold text-gray-300 mb-2">Bệnh Viện Liên Kết</label>
              <input type="text" value={hospitalName} onChange={(e) => setHospitalName(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-bold text-gray-300 mb-2">Vị Trí</label>
              <input type="text" value={diagnosticLocation} onChange={(e) => setDiagnosticLocation(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>
            <div>
              <label className="block font-bold text-gray-300 mb-2">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-bold text-gray-300 mb-2">Mã HH (6 số)</label>
              <input type="text" value={hhNumber} 
                onChange={(e) => {
                    sethhNumber(e.target.value);
                    sethhNumberError(e.target.value.length !== 6 ? "Phải đủ 6 số" : "");
                }}
                className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
              {hhNumberError && <p className="text-red-500 text-xs mt-1">{hhNumberError}</p>}
            </div>
            <div>
              <label className="block font-bold text-gray-300 mb-2">Mật Khẩu</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div className="md:col-span-2">
              <label className="block font-bold text-gray-300 mb-2">Xác Nhận Mật Khẩu</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div className="md:col-span-2 flex flex-col md:flex-row gap-4 mt-6">
              <button
                type="button"
                onClick={handleRegister}
                disabled={!contract || isLoading}
                className="flex-1 py-4 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 text-white font-bold rounded-2xl shadow-lg transition-all"
              >
                {isLoading ? "Đang xử lý..." : "Xác Nhận Đăng Ký"}
              </button>
              <button type="button" onClick={() => navigate("/")} className="flex-1 py-4 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-2xl">
                Hủy Bỏ
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DiagnosticRegistry;