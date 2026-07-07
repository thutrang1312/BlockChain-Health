import React, { useState } from "react";
import NavBar from "./NavBar";

// Giữ nguyên các phần import hình ảnh
import lp_11 from "./lp_11.png";
import lp_10 from "./lp_10.png";
import lp_12 from "./lp_12.png";

function LandingPage() {
  const [isHovered, setIsHovered] = useState(false);
  function onEnter() {
    setIsHovered(true);
  }
  function onLeave() {
    setIsHovered(false);
  }

  return (
    <div>
      <NavBar></NavBar>
      <div className="bg-gray-900 text-white font-sans min-h-screen flex items-center justify-center p-4">
        <div
          className="w-full max-w-[1400px] h-[500px] mt-[-100px] flex flex-col md:flex-row items-stretch gap-6"
          onMouseEnter={() => setTimeout(onEnter, 500)}
          onMouseLeave={() => setTimeout(onLeave, 600)}
        >
          {/* Khu vực Hình ảnh minh họa */}
          <div className="flex-grow relative overflow-hidden rounded-2xl shadow-2xl transition-all duration-700 ease-in-out transform hover:scale-[1.02] border border-gray-700">
            <img
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                !isHovered ? "opacity-100" : "opacity-0"
              }`}
              src={lp_10}
              alt="Minh họa hệ thống y tế số"
            />
            <img
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                isHovered ? "opacity-100" : "opacity-0"
              }`}
              src={lp_12}
              alt="Giao diện lưu trữ phi tập trung"
            />
             <img
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                !isHovered ? "opacity-100" : "opacity-0"
              }`}
              src={lp_11}
              alt="Bảo mật dữ liệu Blockchain"
            />
          </div>

          {/* Khu vực Nội dung văn bản - Đã Việt hóa chuyên sâu */}
          <div className="flex flex-col justify-center space-y-6 w-full md:w-2/5 p-10 bg-gray-800/80 backdrop-blur-md border border-gray-700 shadow-2xl rounded-2xl transition-all duration-500 hover:border-blue-500">
           <h2 className="text-3xl font-bold text-blue-400 mb-2">
              Hệ thống Quản lý Hồ sơ Sức khỏe Điện tử Phi tập trung
            </h2>

            <div className="space-y-4">
              <p className="text-gray-300 text-lg leading-relaxed text-justify font-light">
                Hệ thống được xây dựng nhằm hỗ trợ quản lý <strong>hồ sơ sức khỏe điện tử</strong> theo hướng an toàn, minh bạch và giảm phụ thuộc vào cơ sở dữ liệu tập trung truyền thống.
              </p>

              <p className="text-gray-300 text-base leading-relaxed text-justify">
                Trong hệ thống, <strong>Blockchain Ethereum</strong> được sử dụng để lưu trữ thông tin xác thực, quyền truy cập và dấu vết giao dịch; <strong>MetaMask</strong> đóng vai trò định danh người dùng thông qua ví điện tử; còn <strong>IPFS</strong> được dùng để lưu trữ các tệp hồ sơ y tế như kết quả xét nghiệm, hình ảnh hoặc tài liệu liên quan.
              </p>

              <p className="text-gray-300 text-base leading-relaxed text-justify">
                Cách kết hợp này giúp dữ liệu y tế có thể được kiểm tra tính toàn vẹn, hạn chế nguy cơ bị chỉnh sửa trái phép và cho phép bệnh nhân chủ động cấp hoặc thu hồi quyền truy cập hồ sơ của mình.
              </p>

              <p className="text-blue-300 font-medium italic border-l-4 border-blue-500 pl-4">
                "Hướng tới một hệ thống y tế số minh bạch, bảo mật và lấy bệnh nhân làm trung tâm."
              </p>
            </div>
            
            {/* Thêm nút kêu gọi hành động cho hiện đại */}
            <div className="pt-4">
              <button className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-full font-semibold transition-all shadow-lg shadow-blue-900/20">
                Bắt đầu ngay
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LandingPage;