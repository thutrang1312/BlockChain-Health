import React, { useState, useEffect } from "react";
import Web3 from "web3";
import { useParams, useNavigate } from "react-router-dom";
import { Shield, User, Users, Search, AlertCircle, RefreshCw } from "lucide-react";
import NavBar_Logout from "./NavBar_Logout";
import DoctorRegistration from "../build/contracts/DoctorRegistration.json";

const DoctorDashBoardPage = () => {
  const { hhNumber } = useParams();
  const navigate = useNavigate();
  const [doctorDetails, setDoctorDetails] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchHH, setSearchHH] = useState("");

  const viewPatientList = () => {
    navigate("/doctor/" + hhNumber + "/patientlist");
  };

  const viewDoctorProfile = () => {
    navigate("/doctor/" + hhNumber + "/viewdoctorprofile");
  };

  const handleSearchPatient = (e) => {
    e.preventDefault();
    if (searchHH.trim().length === 6) {
      navigate(`/doctor/${hhNumber}/viewpatient/${searchHH.trim()}`);
    } else {
      alert("Mã số bệnh nhân (HH Number) phải hợp lệ và đủ 6 chữ số.");
    }
  };

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      setError(null);

      if (!window.ethereum) {
        setError("Vui lòng cài đặt và đăng nhập MetaMask để tiếp tục.");
        setIsLoading(false);
        return;
      }

      try {
        const web3Instance = new Web3(window.ethereum);
        const userAccounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        const currentWallet = userAccounts?.[0];
        const networkId = await web3Instance.eth.net.getId();
        const deployedNetwork = DoctorRegistration.networks[networkId];

        if (!deployedNetwork) {
          setError(
            `Chưa tìm thấy DoctorRegistration trên mạng hiện tại (network id: ${networkId}). Vui lòng chọn đúng Ganache network trong MetaMask rồi refresh lại.`
          );
          setIsLoading(false);
          return;
        }

        const contractInstance = new web3Instance.eth.Contract(
          DoctorRegistration.abi,
          deployedNetwork.address
        );

        const isRegistered = await contractInstance.methods
          .isRegisteredDoctor(hhNumber)
          .call();

        if (!isRegistered) {
          setError(
            "Mã bác sĩ này chưa được đăng ký trên blockchain hiện tại. Nếu bạn vừa migrate --reset, dữ liệu cũ đã mất; vui lòng đăng ký lại bác sĩ rồi đăng nhập lại."
          );
          setIsLoading(false);
          return;
        }

        const result = await contractInstance.methods
          .getDoctorDetails(hhNumber)
          .call({ from: currentWallet });
        setDoctorDetails(result);
      } catch (err) {
        console.error("Lỗi khi tải thông tin bác sĩ:", err);
        const message = err?.message || "";
        if (message.includes("Only registered doctor can view details")) {
          setError(
            "Ví MetaMask hiện tại không phải ví đã đăng ký cho mã bác sĩ này. Hãy đổi sang đúng ví bác sĩ rồi refresh lại."
          );
        } else if (message.includes("Doctor not registered")) {
          setError(
            "Mã bác sĩ này chưa tồn tại trên blockchain hiện tại. Vui lòng đăng ký lại bác sĩ rồi đăng nhập lại."
          );
        } else {
          setError("Không thể kết nối với mạng Blockchain để lấy dữ liệu sổ cái.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, [hhNumber]);

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans selection:bg-blue-500/30">
      <NavBar_Logout />

      <div className="flex flex-col justify-center items-center py-12 px-4 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-gray-900 to-black">
        <div className="w-full max-w-3xl bg-gray-800/40 backdrop-blur-xl border border-gray-700/60 p-8 sm:p-10 rounded-3xl shadow-2xl transition-all duration-500 hover:border-blue-500/40">
          <header className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-xs text-blue-400 font-mono mb-4">
              <Shield className="w-3.5 h-3.5" /> PHIÊN LÀM VIỆC BẢO MẬT PHI TẬP TRUNG
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent uppercase tracking-wider">
              Bảng Điều Khiển Bác Sĩ
            </h2>
          </header>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-8 space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
              <p className="text-gray-500 text-sm animate-pulse">Đang đồng bộ dữ liệu từ Blockchain...</p>
            </div>
          ) : doctorDetails ? (
            <div className="bg-gray-900/40 border border-gray-700/40 rounded-2xl p-6 mb-8 text-center">
              <p className="text-gray-400 text-sm">Xin chào và chúc một ngày tốt lành,</p>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1 text-slate-100">
                BS. <span className="text-blue-400">{doctorDetails[1]}</span>
              </h3>
              <p className="text-xs text-gray-500 mt-2 font-mono">
                ID Chuyên khoa: <span className="text-emerald-400">{hhNumber}</span>
              </p>
            </div>
          ) : null}

          {error && (
            <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 p-4 rounded-xl mb-6 text-red-400 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <section className="bg-gray-900/60 border border-blue-500/20 rounded-2xl p-6 mb-8 shadow-inner">
            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3 text-left flex items-center gap-2">
              <Search className="w-4 h-4 text-blue-400" /> Tra cứu hồ sơ bệnh nhân nhanh
            </h4>
            <p className="text-xs text-gray-500 text-left mb-4">
              Vì lý do bảo mật quyền riêng tư, danh tính bệnh nhân không hiển thị công khai. Vui lòng nhập mã định danh y tế để mở bệnh án.
            </p>
            <form onSubmit={handleSearchPatient} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                maxLength={6}
                placeholder="Nhập mã HH Number (6 chữ số)..."
                value={searchHH}
                onChange={(e) => setSearchHH(e.target.value.replace(/\D/g, ""))}
                className="flex-1 bg-gray-950 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-blue-500 outline-none transition-all text-sm font-mono tracking-widest"
              />
              <button
                type="submit"
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-blue-900/20"
              >
                Kiểm tra & Khám bệnh
              </button>
            </form>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <button
              onClick={viewDoctorProfile}
              className="group flex flex-col items-center justify-center p-6 bg-gray-700/20 border border-gray-600 rounded-2xl transition-all duration-300 hover:bg-blue-600/10 hover:border-blue-500 hover:shadow-[0_0_20px_rgba(59,130,246,0.15)] transform hover:-translate-y-1"
            >
              <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400 mb-3 group-hover:scale-110 transition-transform">
                <User className="w-6 h-6" />
              </div>
              <span className="text-white font-bold tracking-wide">Thông Tin Cá Nhân</span>
              <span className="text-xs text-gray-400 group-hover:text-blue-300 mt-1">Hồ sơ năng lực chuyên môn</span>
            </button>

            <button
              onClick={viewPatientList}
              className="group flex flex-col items-center justify-center p-6 bg-blue-650 border border-blue-500 rounded-2xl transition-all duration-300 hover:bg-blue-600 hover:shadow-[0_0_25px_rgba(37,99,235,0.3)] transform hover:-translate-y-1"
            >
              <div className="p-3 bg-white/10 rounded-xl text-white mb-3 group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6" />
              </div>
              <span className="text-white font-bold tracking-wide">Bệnh Nhân Đang Quản Lý</span>
              <span className="text-xs text-blue-100 mt-1">Danh sách bệnh án nội bộ</span>
            </button>
          </div>
        </div>

        <footer className="mt-8 text-gray-500 text-sm italic max-w-md text-center">
          Dữ liệu y tế số được mã hóa đầu-cuối và lưu trữ bất biến trên mạng lưới Blockchain & IPFS.
        </footer>
      </div>
    </div>
  );
};

export default DoctorDashBoardPage;
