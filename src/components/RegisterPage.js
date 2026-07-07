import React from "react";
import { useNavigate } from "react-router-dom";
import NavBar from "./NavBar";

const RegisterPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <NavBar />
      
      {/* Container chính với hiệu ứng Gradient mờ ảo */}
      <div className="flex-grow flex items-center justify-center bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-gray-900 to-black p-4">
        
        <div className="w-full max-w-md bg-gray-800/50 backdrop-blur-xl border border-gray-700 p-8 rounded-3xl shadow-2xl transform transition-all duration-500">
          
          {/* Tiêu đề trang đăng ký */}
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent mb-2">
              Bắt Đầu Đăng Ký
            </h2>
            <p className="text-gray-400 text-sm">Chọn vai trò của bạn để tham gia mạng lưới y tế số</p>
          </div>

          <div className="flex flex-col space-y-5">
            {/* Nút Đăng ký Bác sĩ */}
            <button
              className="group relative bg-blue-600/10 border border-blue-500/50 text-blue-400 font-bold py-4 px-6 rounded-2xl overflow-hidden transition-all duration-300 hover:bg-blue-600 hover:text-white hover:shadow-[0_0_20px_rgba(37,99,235,0.4)] transform hover:-translate-y-1"
              onClick={() => navigate("/doctor_registration")}
            >
              <span className="relative z-10 flex items-center justify-center">
                👨‍⚕️ Đăng Ký Tài Khoản Bác Sĩ
              </span>
            </button>

            {/* Nút Đăng ký Bệnh nhân */}
            <button
              className="group relative bg-emerald-600/10 border border-emerald-500/50 text-emerald-400 font-bold py-4 px-6 rounded-2xl overflow-hidden transition-all duration-300 hover:bg-emerald-600 hover:text-white hover:shadow-[0_0_20px_rgba(16,185,129,0.4)] transform hover:-translate-y-1"
              onClick={() => navigate("/patient_registration")}
            >
              <span className="relative z-10 flex items-center justify-center">
                🏥 Đăng Ký Tài Khoản Bệnh Nhân
              </span>
            </button>

            {/* Nút Đăng ký Cơ sở Chẩn đoán */}
            <button
              className="group relative bg-purple-600/10 border border-purple-500/50 text-purple-400 font-bold py-4 px-6 rounded-2xl overflow-hidden transition-all duration-300 hover:bg-purple-600 hover:text-white hover:shadow-[0_0_20px_rgba(147,51,234,0.4)] transform hover:-translate-y-1"
              onClick={() => navigate("/diagnostic_registration")}
            >
              <span className="relative z-10 flex items-center justify-center">
                🔬 Đăng Ký Trung Tâm Chẩn Đoán
              </span>
            </button>
          </div>

          {/* Dòng ghi chú nhỏ phía dưới */}
          <p className="mt-8 text-center text-gray-500 text-xs">
            Bằng việc đăng ký, bạn đồng ý với các điều khoản bảo mật dữ liệu trên Blockchain của chúng tôi.
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;