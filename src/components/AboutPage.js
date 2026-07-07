import React from "react";
import { useNavigate } from "react-router-dom";
import "../CSS/./AboutUs.css";
import NavBar from "./NavBar";
import hospitalImage from "../images/hospital.png"; 

const AboutUs = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-900 pb-10">
      <NavBar />
      
      {/* Container Hình ảnh bệnh viện với hiệu ứng làm mờ nhẹ */}
      <div className="hospital-image-container relative h-64 overflow-hidden">
        <img
          src={hospitalImage}
          alt="Bệnh viện hiện đại"
          className="hospital-image w-full h-full object-cover opacity-60 transition-transform duration-700 hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 to-transparent"></div>
      </div>

      <div className="flex justify-center items-center mt-[-50px] relative z-10">
        <div className="flex flex-col text-gray-200 space-y-8 w-11/12 md:w-3/5 p-10 bg-gray-800/80 backdrop-blur-xl shadow-2xl rounded-3xl border border-gray-700 transition-all duration-500 hover:border-blue-500/50">
          
          <div className="space-y-6">
            <h1 className="text-4xl font-bold text-center bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent uppercase tracking-wider">
              Giới Thiệu Dự Án
            </h1>

            <div className="about-content text-left space-y-6 leading-relaxed">
              <section>
                <h2 className="text-2xl font-semibold text-blue-400 mb-2 border-b border-gray-700 pb-2">Chúng Tôi Là Ai?</h2>
                <p className="text-gray-300">
                  Chúng tôi là nhóm nghiên cứu công nghệ y tế số, cam kết cách mạng hóa cách quản lý 
                  <strong> Hồ sơ sức khỏe điện tử (EHR)</strong>. Sứ mệnh của dự án là cung cấp một nền tảng 
                  bảo mật, hiệu quả và minh bạch tuyệt đối dựa trên sức mạnh của công nghệ phi tập trung.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-blue-400 mb-2 border-b border-gray-700 pb-2">Giải Pháp Của Chúng Tôi</h2>
                <p className="text-gray-300">
                  Hệ thống quản lý EHR này cung cấp giải pháp toàn diện cho Bác sĩ, Bệnh nhân và các Trung tâm chẩn đoán. 
                  Chúng tôi tận dụng sức mạnh của mạng lưới <strong>Ethereum Blockchain</strong> để lưu trữ dữ liệu an toàn 
                  và sử dụng <strong>Smart Contracts (Hợp đồng thông minh)</strong> để kiểm soát quyền truy cập.
                </p>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="p-4 bg-gray-700/30 rounded-2xl border border-gray-600">
                  <h3 className="font-bold text-emerald-400 mb-2">Dành Cho Bác Sĩ</h3>
                  <p className="text-sm text-gray-400">Truy cập danh sách bệnh nhân được chỉ định, xem hồ sơ bệnh án và đưa ra phác đồ điều trị trực tiếp trên hệ thống.</p>
                </div>
                <div className="p-4 bg-gray-700/30 rounded-2xl border border-gray-600">
                  <h3 className="font-bold text-emerald-400 mb-2">Dành Cho Bệnh Nhân</h3>
                  <p className="text-sm text-gray-400">Chủ động quản lý lịch sử khám bệnh, tải lên các báo cáo xét nghiệm và cấp quyền truy cập cho bác sĩ tin tưởng.</p>
                </div>
                <div className="p-4 bg-gray-700/30 rounded-2xl border border-gray-600">
                  <h3 className="font-bold text-emerald-400 mb-2">Trung Tâm Chẩn Đoán</h3>
                  <p className="text-sm text-gray-400">Tiếp nhận yêu cầu từ bác sĩ và cập nhật kết quả xét nghiệm trực tiếp vào hồ sơ bệnh nhân thông qua IPFS.</p>
                </div>
              </div>

              <section>
                <h2 className="text-2xl font-semibold text-blue-400 mb-2 border-b border-gray-700 pb-2">Cam Kết Bảo Mật</h2>
                <p className="text-gray-300 italic">
                  "Sự toàn vẹn và bảo mật dữ liệu của bệnh nhân là ưu tiên hàng đầu."
                </p>
                <p className="text-gray-300">
                  Hệ thống đảm bảo chỉ những người dùng được ủy quyền mới có thể truy cập hồ sơ. 
                  Bệnh nhân có toàn quyền kiểm soát dữ liệu của mình: có thể cấp hoặc thu hồi quyền truy cập của bác sĩ bất kỳ lúc nào ngay trên ví MetaMask.
                </p>
              </section>

              <section className="bg-blue-600/10 p-6 rounded-2xl border border-blue-500/30">
                <h2 className="text-xl font-semibold text-blue-300 mb-2">Liên Hệ Với Chúng Tôi</h2>
                <p className="text-gray-300">
                  Chúng tôi luôn lắng nghe phản hồi từ bạn! <br/>
                  <strong>Hotline:</strong> +84 123 456 789 <br/>
                  <strong>Email:</strong> v-ehr-support@vku.udn.vn
                </p>
              </section>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-center mt-12">
        <button
          className="group flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold py-3 px-8 rounded-full transition-all duration-300 transform hover:scale-105 hover:shadow-[0_0_20px_rgba(37,99,235,0.4)]"
          onClick={() => navigate("/")}
        >
          <span>← Quay Lại Trang Chủ</span>
        </button>
      </div>
    </div>
  );
};

export default AboutUs;