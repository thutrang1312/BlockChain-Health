import React from "react";
import { useNavigate } from "react-router-dom";
import logo from "./logo_new.jpg";

const NavBar = () => {
  const navigate = useNavigate();

  return (
    <nav className="bg-gray-900/95 text-white h-[100px] sticky top-0 z-50 backdrop-blur-md border-b border-gray-800 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div className="flex flex-col sm:flex-row items-center justify-between h-full py-4 sm:py-0">
          
          {/* Logo - Thêm hiệu ứng hover phát sáng */}
          <div className="shrink-0 transition-all duration-300 hover:drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]">
            <img
              className="h-14 w-auto my-[17px] cursor-pointer rounded-lg"
              src={logo}
              alt="Logo hệ thống"
              onClick={() => navigate("/")}
            />
          </div>

          {/* Tiêu đề - Việt hóa & Style hiện đại */}
          <div className="mt-2 sm:mt-0 sm:ml-6 text-center">
            <span
              className="text-xl sm:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent cursor-pointer tracking-tight"
              onClick={() => navigate("/")}
            >
              Hệ Thống Hồ Sơ Y Tế Số
            </span>
          </div>

          {/* Các nút điều hướng - Việt hóa & Hiệu ứng Button */}
          <div className="flex flex-row space-x-2 sm:space-x-4 mt-4 sm:mt-0 items-center">
            <button
              className="text-sm lg:text-base px-4 py-2 rounded-full font-medium transition-all duration-300 hover:bg-gray-800 hover:text-blue-400"
              onClick={() => navigate("/")}
            >
              Trang Chủ
            </button>
            <button
              className="text-sm lg:text-base px-4 py-2 rounded-full font-medium transition-all duration-300 hover:bg-gray-800 hover:text-blue-400"
              onClick={() => navigate("/AboutPage")}
            >
              Giới Thiệu
            </button>
            
            {/* Nút Đăng ký - Style nổi bật */}
            <button
              className="text-sm lg:text-base px-5 py-2 border border-blue-500/50 rounded-full font-medium transition-all duration-300 hover:bg-blue-500/10 hover:border-blue-400"
              onClick={() => navigate("/register")}
            >
              Đăng Ký
            </button>

            {/* Nút Đăng nhập - Style Gradient chuyên nghiệp */}
            <button
              className="text-sm lg:text-base px-6 py-2 bg-blue-600 rounded-full font-semibold transition-all duration-300 hover:bg-blue-500 hover:shadow-[0_0_15px_rgba(37,99,235,0.4)] transform hover:-translate-y-0.5 active:scale-95"
              onClick={() => navigate("/login")}
            >
              Đăng Nhập
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default NavBar;