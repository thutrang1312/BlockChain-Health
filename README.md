🏥 Hệ thống Quản lý Hồ sơ Bệnh án Điện tử Phi tập trung (Decentralized Electronic Health Records)
📌 Tổng quan

Hệ thống Quản lý Hồ sơ Bệnh án Điện tử Phi tập trung (Decentralized Electronic Health Records - EHR) được xây dựng nhằm lưu trữ và quản lý hồ sơ y tế an toàn bằng công nghệ Blockchain kết hợp IPFS.

Khác với các hệ thống lưu trữ tập trung truyền thống, dữ liệu y tế được lưu trên IPFS, trong khi Ethereum Blockchain lưu trữ hash và quản lý quyền truy cập thông qua Smart Contract, giúp đảm bảo:

🔒 Bảo mật và toàn vẹn dữ liệu.
👨‍⚕️ Bệnh nhân làm chủ quyền chia sẻ hồ sơ.
🏥 Các bệnh viện có thể chia sẻ dữ liệu an toàn.
📋 Minh bạch lịch sử truy cập hồ sơ.
🌐 Hạn chế sửa đổi hoặc giả mạo dữ liệu.

Hệ thống gồm 3 vai trò chính:

👤 Bệnh nhân (Patient)
Đăng ký tài khoản.
Đăng nhập bằng MetaMask.
Tải lên hồ sơ bệnh án lên IPFS.
Xem hồ sơ bệnh án.
Quản lý yêu cầu truy cập từ bác sĩ.
Cấp hoặc từ chối quyền truy cập.
Thu hồi quyền truy cập của bác sĩ.
Xem lịch sử truy cập hồ sơ.
👨‍⚕️ Bác sĩ (Doctor)
Đăng ký tài khoản.
Gửi yêu cầu truy cập hồ sơ bệnh nhân.
Xem danh sách bệnh nhân được quản lý.
Xem hồ sơ bệnh án khi được cấp quyền.
Thêm chẩn đoán điều trị.
Yêu cầu xét nghiệm.
Thu hồi quyền truy cập sau khi điều trị.
🧪 Trung tâm xét nghiệm (Diagnostic Center)
Đăng ký tài khoản.
Nhận yêu cầu xét nghiệm từ bác sĩ.
Tạo kết quả xét nghiệm.
Lưu kết quả lên IPFS.
Kết quả được cập nhật tự động vào hồ sơ bệnh án để bệnh nhân và bác sĩ cùng xem.
🚀 Công nghệ sử dụng
Blockchain
Ethereum
Solidity
Ganache
MetaMask
Lưu trữ phi tập trung
IPFS (InterPlanetary File System)
Front-end
ReactJS
HTML
CSS
JavaScript
Blockchain Development
Truffle
Development Environment
Node.js
npm
Version Control
Git
GitHub
📷 Giao diện hệ thống
🏠 Trang chủ
![Home](images/home.png)
🔑 Đăng nhập
![Login](images/login.png)
👤 Giao diện Bệnh nhân
Dashboard bệnh nhân
![Patient Profile](images/benhnhan.png)
Quản lý yêu cầu từ bác sĩ
![Access Request](images/capquyen.png)
👨‍⚕️ Giao diện Bác sĩ
Dashboard bệnh nhân
![Doctor Patients](images/bacsi.png)
Xem hồ sơ bệnh án
![View Record](images/xemhoso.png)
Thêm chẩn đoán
![Diagnosis](images/chuandoan2.png)
![Diagnosis](images/chuandoan1.png)
🧪 Giao diện Trung tâm xét nghiệm
Dashboard trung tâm
![Lab Dashboard](images/trungtam.png)
Tạo báo cáo
![Lab Result](images/chuandoan.png)
📄 Hồ sơ sau khi cập nhật kết quả xét nghiệm

Bệnh nhân và bác sĩ đều có thể xem kết quả xét nghiệm đã được lưu trên IPFS và xác thực bằng Blockchain.

⚙️ Yêu cầu cài đặt
1. Cài đặt Node.js

https://nodejs.org/

2. Cài đặt Ganache

https://trufflesuite.com/ganache/

3. Cài đặt MetaMask

https://metamask.io/

4. Cài đặt IPFS Desktop hoặc Kubo

https://docs.ipfs.tech/install/

5. Clone project
git clone <your-repository-link>
cd ehr-blockchain
6. Cài đặt thư viện
npm install
7. Cài đặt Truffle
npm install -g truffle
8. Khởi động Ganache
Tạo Workspace
Import project
Chọn file
truffle-config.js
9. Compile Smart Contract
truffle compile
10. Deploy Smart Contract
truffle migrate --reset
11. Chạy IPFS

Khởi động IPFS daemon:

ipfs daemon
12. Chạy React
npm start

Ứng dụng sẽ chạy tại:

http://localhost:3000
📂 Cấu trúc hệ thống
├── client/
│   ├── public/
│   ├── src/
│
├── contracts/
│
├── migrations/
│
├── test/
│
├── build/
│
├── truffle-config.js
│
├── package.json
🔐 Chức năng nổi bật
✅ Lưu trữ hồ sơ trên IPFS.
✅ Xác thực dữ liệu bằng Ethereum Blockchain.
✅ Quản lý quyền truy cập bằng Smart Contract.
✅ Bệnh nhân toàn quyền cấp và thu hồi quyền truy cập.
✅ Bác sĩ gửi yêu cầu truy cập trước khi xem hồ sơ.
✅ Chẩn đoán và kết quả xét nghiệm được cập nhật trực tiếp vào hồ sơ bệnh án.
✅ Lưu lịch sử truy cập nhằm đảm bảo tính minh bạch.