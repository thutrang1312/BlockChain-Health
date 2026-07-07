import React from "react";
import { useNavigate } from "react-router-dom";
import NavBar from "./NavBar";

const LoginPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <NavBar />
      
      {/* Container chính với hiệu ứng nền chuyển động mờ */}
      <div className="flex-grow flex items-center justify-center bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-gray-900 to-black p-4">
        
        <div className="w-full max-w-md bg-gray-800/50 backdrop-blur-xl border border-gray-700 p-10 rounded-3xl shadow-2xl">
          
          {/* Tiêu đề trang đăng nhập */}
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent mb-2">
              Cổng Đăng Nhập
            </h2>
            <p className="text-gray-400 text-sm">Vui lòng chọn vai trò của bạn để tiếp tục</p>
          </div>

          <div className="flex flex-col space-y-5">
            {/* Đăng nhập Bác sĩ */}
            <button
              className="group relative bg-blue-600/10 border border-blue-500/50 text-blue-400 font-bold py-4 px-6 rounded-2xl transition-all duration-300 hover:bg-blue-600 hover:text-white hover:shadow-[0_0_20px_rgba(59,130,246,0.4)] transform hover:-translate-y-1"
              onClick={() => navigate("/doctor_login")}
            >
              <span className="flex items-center justify-center">
                <span className="mr-2 text-xl">👨‍⚕️</span> Bác Sĩ Đăng Nhập
              </span>
            </button>

            {/* Đăng nhập Bệnh nhân */}
            <button
              className="group relative bg-emerald-600/10 border border-emerald-500/50 text-emerald-400 font-bold py-4 px-6 rounded-2xl transition-all duration-300 hover:bg-emerald-600 hover:text-white hover:shadow-[0_0_20px_rgba(16,185,129,0.4)] transform hover:-translate-y-1"
              onClick={() => navigate("/patient_login")}
            >
              <span className="flex items-center justify-center">
                <span className="mr-2 text-xl">🏥</span> Bệnh Nhân Đăng Nhập
              </span>
            </button>

            {/* Đăng nhập Trung tâm chẩn đoán */}
            <button
              className="group relative bg-purple-600/10 border border-purple-500/50 text-purple-400 font-bold py-4 px-6 rounded-2xl transition-all duration-300 hover:bg-purple-600 hover:text-white hover:shadow-[0_0_20px_rgba(147,51,234,0.4)] transform hover:-translate-y-1"
              onClick={() => navigate("/diagnostic_login")}
            >
              <span className="flex items-center justify-center">
                <span className="mr-2 text-xl">🔬</span> Trung Tâm Chẩn Đoán
              </span>
            </button>
          </div>

          {/* Ghi chú bảo mật */}
          <div className="mt-10 pt-6 border-t border-gray-700/50 text-center">
            <p className="text-gray-500 text-xs leading-relaxed">
              Dữ liệu của bạn được bảo vệ bằng công nghệ Blockchain <br/> 
              và mã hóa đầu cuối.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;