# 🏥 Hệ thống Quản lý Hồ sơ Bệnh án Điện tử Phi tập trung (Blockchain EHR)

## 📌 Giới thiệu

Hệ thống Quản lý Hồ sơ Bệnh án Điện tử Phi tập trung (Decentralized Electronic Health Records - EHR) được xây dựng nhằm lưu trữ và quản lý hồ sơ y tế an toàn bằng công nghệ **Blockchain Ethereum** kết hợp **IPFS**.

Thay vì lưu trữ dữ liệu trên máy chủ tập trung, hệ thống sử dụng **IPFS** để lưu trữ hồ sơ bệnh án và **Smart Contract** trên Ethereum để quản lý thông tin, xác thực dữ liệu và kiểm soát quyền truy cập.

Hệ thống mang lại các lợi ích:

- 🔒 Bảo mật và đảm bảo tính toàn vẹn dữ liệu.
- 👤 Bệnh nhân toàn quyền quản lý việc chia sẻ hồ sơ.
- 👨‍⚕️ Bác sĩ chỉ được xem hồ sơ khi được cấp quyền.
- 🧪 Trung tâm xét nghiệm cập nhật kết quả trực tiếp vào hồ sơ.
- 📋 Lưu lại lịch sử truy cập minh bạch trên Blockchain.
- 🌐 Lưu trữ dữ liệu phi tập trung bằng IPFS.

---

# 👥 Các vai trò trong hệ thống

## 👤 Bệnh nhân

- Đăng ký tài khoản.
- Đăng nhập bằng MetaMask.
- Tải hồ sơ bệnh án lên IPFS.
- Xem hồ sơ bệnh án.
- Quản lý yêu cầu truy cập từ bác sĩ.
- Cấp hoặc từ chối quyền truy cập.
- Thu hồi quyền truy cập của bác sĩ.
- Xem lịch sử truy cập hồ sơ.

---

## 👨‍⚕️ Bác sĩ

- Đăng ký tài khoản.
- Gửi yêu cầu truy cập hồ sơ bệnh nhân.
- Xem danh sách bệnh nhân được cấp quyền.
- Xem hồ sơ bệnh án.
- Thêm chẩn đoán điều trị.
- Gửi yêu cầu xét nghiệm.
- Thu hồi quyền truy cập sau khi điều trị.

---

## 🧪 Trung tâm xét nghiệm

- Đăng ký tài khoản.
- Nhận yêu cầu xét nghiệm từ bác sĩ.
- Tạo kết quả xét nghiệm.
- Lưu kết quả lên IPFS.
- Cập nhật kết quả vào hồ sơ bệnh án.

---

# 🚀 Công nghệ sử dụng

### Blockchain

- Ethereum
- Solidity
- Truffle
- Ganache
- MetaMask

### Lưu trữ phi tập trung

- IPFS

### Front-end

- ReactJS
- HTML
- CSS
- JavaScript

### Môi trường phát triển

- Node.js
- npm

### Quản lý mã nguồn

- Git
- GitHub

---

# 📷 Giao diện hệ thống

## 🏠 Trang chủ

![Home](images/home.png)

## 🔑 Đăng nhập

![Login](images/login.png)

---

## 👤 Giao diện Bệnh nhân

### Dashboard

![Patient](images/benhnhan.png)

### Quản lý yêu cầu truy cập

![Access](images/capquyen.png)

---

## 👨‍⚕️ Giao diện Bác sĩ

### Danh sách bệnh nhân

![Doctor](images/bacsi.png)

### Xem hồ sơ bệnh án

![Medical Record](images/xemhoso.png)

### Thêm chẩn đoán

![Diagnosis](images/chuandoan1.png)

![Diagnosis](images/chuandoan2.png)

---

## 🧪 Giao diện Trung tâm xét nghiệm

### Dashboard

![Diagnostic](images/trungtam.png)

### Tạo kết quả xét nghiệm

![Lab Result](images/chuandoan.png)

---

# 📄 Hồ sơ sau khi cập nhật kết quả xét nghiệm

Sau khi trung tâm xét nghiệm tải kết quả lên IPFS, bệnh nhân và bác sĩ được cấp quyền có thể xem trực tiếp kết quả trong hồ sơ bệnh án. Dữ liệu được xác thực và quản lý thông qua Blockchain.

---

# ⚙️ Hướng dẫn cài đặt

## 1. Cài đặt Node.js

https://nodejs.org/

## 2. Cài đặt Ganache

https://trufflesuite.com/ganache/

## 3. Cài đặt MetaMask

https://metamask.io/

## 4. Cài đặt IPFS Desktop hoặc Kubo

https://docs.ipfs.tech/install/

---

## 5. Clone dự án

```bash
git clone <repository-url>
cd <tên-thư-mục-dự-án>
```

## 6. Cài đặt các thư viện

```bash
npm install
```

## 7. Cài đặt Truffle

```bash
npm install -g truffle
```

## 8. Khởi động Ganache

- Tạo Workspace mới.
- Import dự án.
- Chọn file `truffle-config.js`.

## 9. Biên dịch Smart Contract

```bash
truffle compile
```

## 10. Triển khai Smart Contract

```bash
truffle migrate --reset
```

## 11. Khởi động IPFS

```bash
ipfs daemon
```

## 12. Chạy ứng dụng React

```bash
npm start
```

Truy cập ứng dụng tại:

```
http://localhost:3000
```

---

# 📂 Cấu trúc dự án

```
├── build/
├── contracts/
├── migrations/
├── public/
├── src/
├── test/
├── images/
├── package.json
├── truffle-config.js
└── README.md
```

---

# ✨ Chức năng nổi bật

- ✅ Lưu trữ hồ sơ bệnh án trên IPFS.
- ✅ Xác thực dữ liệu bằng Blockchain Ethereum.
- ✅ Quản lý quyền truy cập bằng Smart Contract.
- ✅ Bệnh nhân chủ động cấp và thu hồi quyền truy cập.
- ✅ Bác sĩ gửi yêu cầu trước khi xem hồ sơ bệnh án.
- ✅ Cập nhật chẩn đoán và kết quả xét nghiệm trực tiếp vào hồ sơ.
- ✅ Lưu lịch sử truy cập để đảm bảo tính minh bạch và an toàn dữ liệu.