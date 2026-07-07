import React, { useState, useEffect } from "react";
import DoctorRegistration from "../build/contracts/DoctorRegistration.json";
import Web3 from "web3";
import { useNavigate, useParams } from "react-router-dom";
import "../CSS/PatientWritePermission.css";
import "../big_css/CreateEHR.css";
import NavBar_Logout from "./NavBar_Logout";

const ViewDoctorProfile = () => {
  const { hhNumber } = useParams();
  const navigate = useNavigate();
  const [doctorDetails, setDoctorDetails] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDoctorDetails = async () => {
      setIsLoading(true);
      setError(null);

      if (!window.ethereum) {
        setError("Vui lòng cài đặt ví MetaMask.");
        setIsLoading(false);
        return;
      }

      try {
        const web3Instance = new Web3(window.ethereum);
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        const currentWallet = accounts?.[0];
        const networkId = await web3Instance.eth.net.getId();
        const deployedNetwork = DoctorRegistration.networks[networkId];

        if (!deployedNetwork) {
          setError(
            `Không tìm thấy DoctorRegistration trên network id ${networkId}. Vui lòng chọn đúng mạng Ganache trong MetaMask.`
          );
          setIsLoading(false);
          return;
        }

        const contract = new web3Instance.eth.Contract(
          DoctorRegistration.abi,
          deployedNetwork.address
        );

        const isRegistered = await contract.methods
          .isRegisteredDoctor(hhNumber)
          .call();

        if (!isRegistered) {
          setError(
            "Mã bác sĩ này chưa được đăng ký trên blockchain hiện tại. Nếu vừa migrate --reset, hãy đăng ký lại bác sĩ rồi đăng nhập lại."
          );
          setIsLoading(false);
          return;
        }

        const result = await contract.methods
          .getDoctorDetails(hhNumber)
          .call({ from: currentWallet });
        setDoctorDetails(result);
      } catch (err) {
        console.error("Lỗi khi tải thông tin bác sĩ:", err);
        const message = err?.message || "";
        if (message.includes("Only registered doctor can view details")) {
          setError(
            "Ví MetaMask hiện tại không phải ví đã đăng ký cho bác sĩ này. Vui lòng đổi đúng ví rồi refresh lại."
          );
        } else {
          setError("Không thể kết nối với mạng Blockchain để lấy hồ sơ bác sĩ.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchDoctorDetails();
  }, [hhNumber]);

  const cancelOperation = () => {
    navigate("/doctor/" + hhNumber);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans">
      <NavBar_Logout />

      <div className="flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-gray-900 to-black min-h-[calc(100vh-100px)]">
        <div className="w-full max-w-5xl bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-8 rounded-3xl shadow-2xl transition-all duration-500 hover:border-blue-500/50">
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent uppercase tracking-wider">
              Thông Tin Hồ Sơ Bác Sĩ
            </h1>
            <p className="text-gray-400 mt-2">Dữ liệu định danh chuyên môn trên nền tảng Blockchain</p>
          </div>

          {isLoading ? (
            <div className="text-center py-20 animate-pulse text-gray-500 text-xl font-mono">
              Đang truy vấn sổ cái...
            </div>
          ) : doctorDetails ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              <div className="space-y-4">
                <h3 className="text-blue-400 font-bold text-sm uppercase tracking-widest ml-2">Cá nhân</h3>
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600">
                  <span className="text-gray-400 text-xs block mb-1">Họ và Tên</span>
                  <p className="text-lg font-semibold text-gray-100">{doctorDetails[1]}</p>
                </div>
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600">
                  <span className="text-gray-400 text-xs block mb-1">Ngày sinh</span>
                  <p className="text-lg font-semibold text-gray-100">{doctorDetails[3]}</p>
                </div>
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600">
                  <span className="text-gray-400 text-xs block mb-1">Giới tính</span>
                  <p className="text-lg font-semibold text-gray-100">
                    {doctorDetails[4] === "Male" ? "Nam" : "Nữ"}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-blue-400 font-bold text-sm uppercase tracking-widest ml-2">Công tác</h3>
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600">
                  <span className="text-gray-400 text-xs block mb-1">Bệnh viện</span>
                  <p className="text-lg font-semibold text-gray-100">{doctorDetails[2]}</p>
                </div>
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600">
                  <span className="text-gray-400 text-xs block mb-1">Khoa / Phòng</span>
                  <p className="text-lg font-semibold text-gray-100">{doctorDetails[7]}</p>
                </div>
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600">
                  <span className="text-gray-400 text-xs block mb-1">Chức vụ</span>
                  <p className="text-lg font-semibold text-gray-100">{doctorDetails[8]}</p>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-blue-400 font-bold text-sm uppercase tracking-widest ml-2">Chuyên môn</h3>
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600">
                  <span className="text-gray-400 text-xs block mb-1">Chuyên khoa</span>
                  <p className="text-lg font-semibold text-emerald-400">{doctorDetails[6]}</p>
                </div>
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600">
                  <span className="text-gray-400 text-xs block mb-1">Kinh nghiệm</span>
                  <p className="text-lg font-semibold text-gray-100">{doctorDetails[9]} năm</p>
                </div>
                <div className="bg-gray-700/30 p-5 rounded-2xl border border-gray-600">
                  <span className="text-gray-400 text-xs block mb-1">Mã Định Danh HH</span>
                  <p className="text-lg font-mono font-bold text-yellow-500">{hhNumber}</p>
                </div>
              </div>

              <div className="md:col-span-3 bg-blue-600/10 p-5 rounded-2xl border border-blue-500/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 px-8">
                <span className="text-blue-300 font-bold uppercase text-sm">Email liên hệ:</span>
                <p className="text-xl font-medium text-blue-200 break-all">{doctorDetails[5]}</p>
              </div>
            </div>
          ) : (
            <div className="text-center text-red-400 py-10 bg-red-900/10 rounded-2xl border border-red-900/20 mb-8">
              {error}
            </div>
          )}

          <div className="flex justify-center border-t border-gray-700 pt-8">
            <button
              onClick={cancelOperation}
              className="px-10 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl transition-all shadow-lg transform hover:-translate-y-1 active:scale-95 shadow-blue-900/20"
            >
              Quay Lại Bảng Điều Khiển
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewDoctorProfile;
