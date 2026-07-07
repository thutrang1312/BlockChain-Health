import React from "react";
import { useNavigate } from "react-router-dom";
import logo from "./logo_new.jpg";

const NavBar_Logout = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Xử lý đăng xuất và xóa trạng thái đăng nhập trong localStorage
    localStorage.removeItem("patientHH");
    localStorage.removeItem("patientWallet");
    localStorage.removeItem("doctorHH");
    localStorage.removeItem("doctorWallet");
    localStorage.removeItem("diagnosticHH");
    localStorage.removeItem("diagnosticWallet");
    localStorage.removeItem("diagnosticName");
    localStorage.removeItem("hospitalName");
    localStorage.removeItem("doctorName");
    localStorage.removeItem("patientName");
    navigate("/");
  };

  return (
    <nav className="bg-gray-900/95 text-white h-[100px] sticky top-0 z-50 backdrop-blur-md border-b border-gray-800 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div className="flex flex-col sm:flex-row items-center justify-between h-full py-4 sm:py-0">
          
          {/* Logo - Hiệu ứng hover nhẹ */}
          <div className="shrink-0 transition-all duration-300 hover:drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]">
            <img
              className="h-14 w-auto my-[17px] cursor-pointer rounded-lg"
              src={logo}
              alt="Logo hệ thống"
              onClick={() => navigate("/")}
            />
          </div>

          {/* Tiêu đề hệ thống - Đã Việt hóa & Style Gradient */}
          <div className="mt-2 sm:mt-0 sm:ml-6 text-center">
            <span
              className="text-xl sm:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent cursor-pointer tracking-tight"
              onClick={() => navigate("/")}
            >
              Hệ Thống Hồ Sơ Y Tế Số
            </span>
          </div>

          {/* Nút Đăng xuất - Style nổi bật và trực quan */}
          <div className="flex flex-row space-x-4 mt-4 sm:mt-0 items-center">
            <div className="hidden md:block mr-2">
              <span className="text-gray-500 text-sm italic">Phiên làm việc bảo mật</span>
            </div>
            <button
              className="group flex items-center space-x-2 text-sm lg:text-base px-6 py-2 bg-red-600/10 border border-red-500/50 text-red-500 rounded-full font-bold transition-all duration-300 hover:bg-red-600 hover:text-white hover:shadow-[0_0_15px_rgba(220,38,38,0.4)] transform hover:-translate-y-0.5 active:scale-95"
              onClick={handleLogout}
            >
              <span>Đăng Xuất</span>
              <span className="group-hover:translate-x-1 transition-transform">🚀</span>
            </button>
          </div>
          
        </div>
      </div>
    </nav>
  );
};

export default NavBar_Logout;