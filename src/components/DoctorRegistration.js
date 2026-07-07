import React, { useState, useEffect } from "react";
import Web3 from "web3";
import DoctorRegistration from "../build/contracts/DoctorRegistration.json";
import { useNavigate } from "react-router-dom";
import "../CSS/DoctorRegistration.css";
import NavBar from "./NavBar";

const DoctorRegistry = () => {
  const [web3, setWeb3] = useState(null);
  const [contract, setContract] = useState(null);
  const [doctorAddress, setDoctorAddress] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [hospitalLocation, setHospitalLocation] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [hhNumber, sethhNumber] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [department, setDepartment] = useState("");
  const [designation, setDesignation] = useState("");
  const [workExperience, setWorkExperience] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [hhNumberError, sethhNumberError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  // 1. Khởi tạo Web3, Contract và ép mạng Ganache 1337
  useEffect(() => {
    const init = async () => {
      if (window.ethereum) {
        try {
          // Yêu cầu kết nối ví (eth_requestAccounts thay cho enable)
          const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
          const web3Instance = new Web3(window.ethereum);
          setWeb3(web3Instance);
          setDoctorAddress(accounts[0]); // Tự động điền ví đang mở

          // Kiểm tra và ép chuyển mạng về Ganache (1337)
          let networkId = await web3Instance.eth.net.getId();
          if (networkId !== 1337) {
            try {
              await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: '0x539' }], // 1337 in Hex
              });
              networkId = await web3Instance.eth.net.getId();
            } catch (err) {
              console.log("Vui lòng cấu hình mạng Ganache 1337 trong MetaMask");
            }
          }

          const deployedNetwork = DoctorRegistration.networks[networkId];
          if (deployedNetwork && deployedNetwork.address) {
            const contractInstance = new web3Instance.eth.Contract(
              DoctorRegistration.abi,
              deployedNetwork.address
            );
            setContract(contractInstance);
            console.log("✅ Kết nối Doctor Contract thành công tại:", deployedNetwork.address);
          } else {
            alert("Hợp đồng chưa được deploy lên mạng này. Hãy chạy truffle migrate!");
          }
        } catch (error) {
          console.error("Lỗi khởi tạo:", error);
        }
      } else {
        alert("Vui lòng cài đặt MetaMask!");
      }
    };
    init();

    // Lắng nghe sự kiện đổi ví hoặc mạng
    if (window.ethereum) {
      window.ethereum.on('chainChanged', () => window.location.reload());
      window.ethereum.on('accountsChanged', (accs) => {
        setDoctorAddress(accs[0]);
        window.location.reload();
      });
    }
  }, []);

  // 2. Hàm ép hiện bảng chọn Account MetaMask (Fix lỗi 4100)
  const requestNewConnection = async () => {
    if (window.ethereum) {
      try {
        await window.ethereum.request({
          method: "wallet_requestPermissions",
          params: [{ eth_accounts: {} }],
        });
        window.location.reload();
      } catch (error) {
        console.error("Người dùng hủy yêu cầu");
      }
    }
  };

  const handleRegister = async () => {
    // Validate cơ bản
    if (!doctorAddress || !doctorName || !email || !password || !confirmPassword || !hhNumber) {
      alert("Vui lòng điền đầy đủ các thông tin bắt buộc!");
      return;
    }

    if (hhNumber.length !== 6) {
      alert("Mã định danh HH phải đủ 6 chữ số.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsLoading(true);
    try {
      // Lấy ví thực tế từ MetaMask để ký giao dịch
      const accounts = await web3.eth.getAccounts();
      const currentSender = accounts[0];

      // Cảnh báo nếu ví nhập tay khác ví MetaMask đang mở
      if (doctorAddress.toLowerCase() !== currentSender.toLowerCase()) {
        const confirm = window.confirm(`Ví nhập trong ô khác với ví MetaMask đang mở (${currentSender.substring(0,6)}...). Bạn vẫn muốn dùng ví MetaMask để trả phí?`);
        if (!confirm) { setIsLoading(false); return; }
      }

      // Kiểm tra trùng lặp mã HH trên Blockchain
      const isReg = await contract.methods.isRegisteredDoctor(hhNumber).call();
      if (isReg) {
        alert("Bác sĩ với mã số này đã tồn tại trên hệ thống.");
        setIsLoading(false);
        return;
      }

      // Gửi giao dịch lên Blockchain (Đảm bảo thứ tự tham số khớp với Smart Contract)
      await contract.methods
        .registerDoctor(
          doctorName, 
          hospitalName, 
          dateOfBirth, 
          gender, 
          email, 
          hhNumber, 
          specialization, 
          department, 
          designation, 
          workExperience, 
          password
        )
        .send({ 
          from: currentSender,
          gas: 3000000 
        });

      alert("🎉 Đăng ký tài khoản Bác sĩ thành công!");
      navigate("/");
    } catch (error) {
      console.error(error);
      alert("Lỗi Blockchain: " + (error.message || "Giao dịch thất bại"));
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <NavBar />
      <div className="flex items-center justify-center p-6 bg-gradient-to-b from-gray-900 to-black font-sans">
        <div className="w-full max-w-4xl bg-gray-800/40 backdrop-blur-xl p-8 rounded-3xl border border-gray-700 shadow-2xl mt-8">
          <h2 className="text-3xl text-blue-400 mb-8 font-extrabold text-center uppercase tracking-widest">
            Đăng Ký Tài Khoản Bác Sĩ
          </h2>
          
          <form className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Địa chỉ ví */}
            <div className="md:col-span-2">
              <div className="flex justify-between items-center mb-2">
                <label className="block font-bold text-gray-300">Địa Chỉ Ví Blockchain</label>
                <button type="button" onClick={requestNewConnection} className="text-xs text-blue-400 underline">
                  Kết nối ví khác (Account 1, 2...)
                </button>
              </div>
              <input
                type="text"
                placeholder="0x..."
                value={doctorAddress}
                onChange={(e) => setDoctorAddress(e.target.value)}
                className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none focus:border-blue-500 transition-all"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-300 mb-2">Họ và Tên</label>
              <input type="text" placeholder="Nguyễn Văn A" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>
            <div>
              <label className="block font-bold text-gray-300 mb-2">Email</label>
              <input type="email" placeholder="bacsi@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-bold text-gray-300 mb-2">Bệnh Viện</label>
              <input type="text" value={hospitalName} onChange={(e) => setHospitalName(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>
            <div>
              <label className="block font-bold text-gray-300 mb-2">Vị Trí</label>
              <input type="text" value={hospitalLocation} onChange={(e) => setHospitalLocation(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-bold text-gray-300 mb-2">Chuyên Khoa</label>
              <input type="text" value={specialization} onChange={(e) => setSpecialization(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>
            <div>
              <label className="block font-bold text-gray-300 mb-2">Kinh Nghiệm (Năm)</label>
              <input type="number" value={workExperience} onChange={(e) => setWorkExperience(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>
            <div>
            <label className="block font-bold text-gray-300 mb-2">
              Khoa / Phòng
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Ví dụ: Khoa Tim Mạch"
              className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-300 mb-2">
              Chức Vụ
            </label>
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="Ví dụ: Trưởng khoa"
              className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none"
            />
          </div>
            <div>
              <label className="block font-bold text-gray-300 mb-2">Mã HH (6 số)</label>
              <input type="text" value={hhNumber} onChange={(e) => sethhNumber(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>
            <div>
              <label className="block font-bold text-gray-300 mb-2">Ngày Sinh</label>
              <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-bold text-gray-300 mb-2">Mật Khẩu</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>
            <div>
              <label className="block font-bold text-gray-300 mb-2">Xác Nhận MK</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div className="md:col-span-2 flex flex-col md:flex-row gap-4 mt-6">
              <button
                type="button"
                onClick={handleRegister}
                disabled={!contract || isLoading}
                className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 text-white font-bold rounded-2xl shadow-lg transition-all"
              >
                {isLoading ? "Đang xử lý..." : "Xác Nhận Đăng Ký"}
              </button>
              <button type="button" onClick={() => navigate("/")} className="flex-1 py-4 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-2xl transition-all">
                Hủy Bỏ
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DoctorRegistry;