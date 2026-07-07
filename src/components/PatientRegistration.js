import React, { useState, useEffect } from "react";
import Web3 from "web3";
import PatientRegistration from "../build/contracts/PatientRegistration.json";
import { useNavigate } from "react-router-dom";
import "../CSS/PatientRegistration.css";
import NavBar from "./NavBar";

const PatientRegistry = () => {
  const [web3, setWeb3] = useState(null);
  const [contract, setContract] = useState(null);
  const [name, setName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [homeAddress, setHomeAddress] = useState("");
  const [hhNumber, sethhNumber] = useState("");
  const [hhNumberError, sethhNumberError] = useState("");
  const [walletAddress, setWalletAddress] = useState(""); // Lưu địa chỉ ví hiện tại
  const [gender, setGender] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [bg, setBloodGroup] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const init = async () => {
      if (window.ethereum) {
        try {
          // Kích hoạt MetaMask kết nối và lấy danh sách tài khoản
          const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
          const web3Instance = new Web3(window.ethereum);
          setWeb3(web3Instance);

          // CHỈNH SỬA 1: Tự động điền ví đang active vào ô input khi load trang
          if (accounts.length > 0) {
            setWalletAddress(accounts[0]);
          }

          let networkId = await web3Instance.eth.net.getId();
          if (networkId !== 1337) {
            try {
              await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: '0x539' }],
              });
              networkId = await web3Instance.eth.net.getId();
            } catch (err) { 
              console.log("Cần chuyển mạng Ganache"); 
            }
          }

          const deployedNetwork = PatientRegistration.networks[networkId];
          if (deployedNetwork) {
            const contractInstance = new web3Instance.eth.Contract(
              PatientRegistration.abi,
              deployedNetwork.address
            );
            setContract(contractInstance);
          }
        } catch (error) {
          console.error("Lỗi khởi tạo:", error);
        }
      }
    };
    init();

    // CHỈNH SỬA 2A: Lắng nghe đổi ví từ MetaMask (Không dùng window.location.reload())
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accs) => {
        if (accs.length > 0) {
          setWalletAddress(accs[0]); // Cập nhật trực tiếp State để thay đổi giao diện
          console.log("Đã đổi sang ví mới trên MetaMask:", accs[0]);
        } else {
          setWalletAddress("");
        }
      });

      window.ethereum.on('chainChanged', () => window.location.reload());
    }

    return () => {
      if (window.ethereum && window.ethereum.removeListener) {
        window.ethereum.removeListener('accountsChanged', () => {});
      }
    };
  }, []);

  // CHỈNH SỬA 2B: Hàm ép mở bảng chọn tài khoản (Bỏ hoàn toàn window.location.reload())
  const requestNewConnection = async () => {
    if (window.ethereum) {
      try {
        const permissions = await window.ethereum.request({
          method: "wallet_requestPermissions",
          params: [{ eth_accounts: {} }],
        });
        
        // Lấy chính xác địa chỉ ví người dùng vừa click chọn trong bảng phân quyền
        const accs = permissions[0].caveats[0].value;
        if (accs.length > 0) {
          setWalletAddress(accs[0]); // Đổ thẳng vào ô Input công khai trên UI
        }
      } catch (error) {
        console.error("Người dùng hủy yêu cầu kết nối hoặc đóng popup");
      }
    } else {
      alert("Vui lòng cài đặt MetaMask");
    }
  };

  const handleRegister = async () => {
    // Validate cơ bản trước khi xử lý
    if (!walletAddress || !name || !hhNumber || !password || !confirmPassword) {
      alert("Vui lòng điền các thông tin bắt buộc!");
      return;
    }

    if (password !== confirmPassword) {
      alert("Mật khẩu xác nhận không khớp.");
      return;
    }

    if (hhNumber.length !== 6) {
      alert("Mã định danh HH Number phải đủ 6 chữ số.");
      return;
    }

    setIsLoading(true);
    try {
      const accounts = await web3.eth.getAccounts();
      const accountFromMetaMask = accounts[0];

      // Khớp ví để bảo mật
      if (walletAddress.toLowerCase() !== accountFromMetaMask.toLowerCase()) {
        const confirmUse = window.confirm(
          `Cảnh báo: Ví bạn nhập khác với ví đang mở trên MetaMask. Bạn có muốn dùng ví MetaMask để ký giao dịch không?`
        );
        if (!confirmUse) {
          setIsLoading(false);
          return;
        }
      }

      // Kiểm tra xem bệnh nhân đã đăng ký trước đó chưa
      const isReg = await contract.methods.isRegisteredPatient(hhNumber).call();
      if (isReg) {
        alert("Bệnh nhân này đã tồn tại trên hệ thống!");
        setIsLoading(false);
        return;
      }

      // CHỈNH SỬA 3: Gửi dữ liệu và ký giao dịch thực tế
      await contract.methods
        .registerPatient(
          walletAddress, 
          name,
          dateOfBirth,
          gender,
          bg,
          homeAddress,
          email,
          hhNumber,
          password
        )
        .send({ 
          from: accountFromMetaMask, // Địa chỉ ví thực tế sẽ chi trả phí gas
          gas: 3000000 
        });

      alert("Đăng ký tài khoản bệnh nhân thành công!");
      navigate("/");
    } catch (error) {
      console.error(error);
      alert("Lỗi đăng ký: " + error.message);
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <NavBar />
      <div className="flex items-center justify-center p-6 bg-gradient-to-b from-gray-900 to-black">
        <div className="w-full max-w-4xl bg-gray-800/40 backdrop-blur-md p-8 rounded-3xl border border-gray-700 shadow-2xl mt-10">
          <h2 className="text-3xl text-blue-400 mb-8 font-bold text-center uppercase">
            Đăng Ký Tài Khoản Bệnh Nhân
          </h2>
          
          <form className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <div className="flex justify-between items-center mb-2">
                <label className="block font-semibold text-gray-300">Địa Chỉ Ví Public</label>
                <button 
                  type="button" 
                  onClick={requestNewConnection}
                  className="text-xs text-blue-400 hover:text-blue-300 underline transition-all"
                >
                  Kết nối ví khác (Account 2, 3...)
                </button>
              </div>
              <input
                type="text"
                placeholder="0x..."
                value={walletAddress}
                onChange={(e) => setWalletAddress(e.target.value)}
                className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-300 mb-2">Họ và Tên</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-semibold text-gray-300 mb-2">Ngày Sinh</label>
              <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-semibold text-gray-300 mb-2">Giới Tính</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none">
                <option value="">Chọn</option>
                <option value="Male">Nam</option>
                <option value="Female">Nữ</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-gray-300 mb-2">Nhóm Máu</label>
              <input type="text" placeholder="O, A, B, AB" value={bg} onChange={(e) => setBloodGroup(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-gray-300 mb-2">Địa Chỉ</label>
              <input type="text" value={homeAddress} onChange={(e) => setHomeAddress(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-semibold text-gray-300 mb-2">HH Number (6 số)</label>
              <input type="text" value={hhNumber} onChange={(e) => sethhNumber(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-semibold text-gray-300 mb-2">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-semibold text-gray-300 mb-2">Mật Khẩu</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div>
              <label className="block font-semibold text-gray-300 mb-2">Xác Nhận MK</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white outline-none" />
            </div>

            <div className="md:col-span-2 flex gap-4 mt-4">
              <button
                type="button"
                onClick={handleRegister}
                disabled={isLoading}
                className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg transition-all"
              >
                {isLoading ? "Đang xử lý..." : "Hoàn Tất Đăng Ký"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PatientRegistry;