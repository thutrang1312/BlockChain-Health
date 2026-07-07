import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faInstagram,
  faFacebookF,
  faLinkedinIn,
} from "@fortawesome/free-brands-svg-icons";

const Footer = () => {
  return (
    <div className="bg-gray-900 text-white p-10 border-t border-gray-800">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-8">
          
          {/* Thông tin liên hệ - Đã Việt hóa */}
          <div className="space-y-4">
            <h3 className="font-bold text-xl mb-4 text-blue-400">Thông Tin Liên Hệ</h3>
            <p className="text-gray-400">
              <span className="font-bold text-gray-200">Địa chỉ:</span> 470 Trần Đại Nghĩa, Ngũ Hành Sơn, Đà Nẵng
            </p>
            <p className="text-gray-400">
              <span className="font-bold text-gray-200">Điện thoại:</span> +84 123 456 789
            </p>
            <p className="text-gray-400">
              <span className="font-bold text-gray-200">Email:</span> v-ehr-support@vku.udn.vn
            </p>
          </div>

          {/* Liên kết hữu ích - Đã Việt hóa */}
          <div className="space-y-4">
            <h3 className="font-bold text-xl mb-4 text-blue-400">Liên Kết Chính</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <a href="/AboutPage" className="hover:text-blue-400 transition-colors">Về Chúng Tôi</a>
              </li>
              <li>
                <a href="#" className="hover:text-blue-400 transition-colors">Dịch Vụ</a>
              </li>
              <li>
                <a href="#" className="hover:text-blue-400 transition-colors">Câu Hỏi Thường Gặp (FAQs)</a>
              </li>
              <li>
                <a href="#" className="hover:text-blue-400 transition-colors">Chính Sách Bảo Mật</a>
              </li>
            </ul>
          </div>

          {/* Các liên kết khác - Đã Việt hóa chuyên môn */}
          <div className="space-y-4">
            <h3 className="font-bold text-xl mb-4 text-blue-400">Đối Tác & Cộng Đồng</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <a href="#" className="hover:text-blue-400 transition-colors">Đối Tác Bảo Mật Blockchain</a>
              </li>
              <li>
                <a href="#" className="hover:text-blue-400 transition-colors">Cộng Đồng Y Tế Số</a>
              </li>
              <li>
                <a href="#" className="hover:text-blue-400 transition-colors">Nhà Tài Trợ Dự Án</a>
              </li>
              <li>
                <a href="#" className="hover:text-blue-400 transition-colors">Thông Tin Thành Viên Nhóm</a>
              </li>
            </ul>
          </div>

          {/* Mạng xã hội - Style hiện đại */}
          <div className="flex flex-col space-y-4 items-start md:items-end">
            <h3 className="font-bold text-xl mb-4 text-blue-400">Kết Nối Với Chúng Tôi</h3>
            <div className="flex space-x-6">
              <a
                href="https://instagram.com/vku.udn.vn"
                className="text-gray-400 hover:text-pink-500 transition-all transform hover:scale-125"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FontAwesomeIcon icon={faInstagram} size="2x" />
              </a>
              <a
                href="https://facebook.com/vku.udn.vn"
                className="text-gray-400 hover:text-blue-600 transition-all transform hover:scale-125"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FontAwesomeIcon icon={faFacebookF} size="2x" />
              </a>
              <a
                href="https://linkedin.com/school/vku"
                className="text-gray-400 hover:text-blue-400 transition-all transform hover:scale-125"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FontAwesomeIcon icon={faLinkedinIn} size="2x" />
              </a>
            </div>
          </div>
        </div>

        {/* Bản quyền */}
        <div className="border-t border-gray-800 pt-8 text-center">
          <p className="text-gray-500 text-sm">
            &copy; {new Date().getFullYear()} Hệ Thống Hồ Sơ Y Tế Số Blockchain. Phát triển bởi Nhóm Đồ Án VKU.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Footer;