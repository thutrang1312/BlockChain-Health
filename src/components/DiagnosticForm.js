import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import Web3 from "web3";
import { create } from "ipfs-http-client";
import NavBar_Logout from "./NavBar_Logout";
import PatientRegistration from "../build/contracts/PatientRegistration.json";
import DiagnosticRegistration from "../build/contracts/DiagnosticRegistration.json";
import {
  generateRandomAesKey,
  encryptFileBufferWithKey,
} from "../utils/cryptoUtils";

const ipfs = create("http://localhost:5001/api/v0");

const DiagnosticForm = () => {
  const { hhNumber } = useParams(); // hhNumber ở đây là mã bệnh nhân từ URL truyền sang
  const navigate = useNavigate();
  const location = useLocation();
  const requestContext = location.state || {};

  const [patientHH, setPatientHH] = useState("");
  const [doctorHH, setDoctorHH] = useState(""); // Thêm state để lưu mã bác sĩ đang điều trị
  const [testType, setTestType] = useState("");
  const [results, setResults] = useState("");
  const [file, setFile] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [contract, setContract] = useState(null);
  const [accounts, setAccounts] = useState([]);

  const [diagnosticInfo, setDiagnosticInfo] = useState({ name: "", hospital: "" });


  useEffect(() => {
    if (requestContext.patientHH) {
      setPatientHH(requestContext.patientHH);
    }
    if (requestContext.doctorHH) {
      setDoctorHH(requestContext.doctorHH);
    }
    if (requestContext.testType) {
      setTestType(requestContext.testType);
    }
    if (requestContext.note) {
      setResults(requestContext.note);
    }
  }, [requestContext.patientHH, requestContext.doctorHH, requestContext.testType, requestContext.note]);

  useEffect(() => {
    const initBlockchain = async () => {
      if (!window.ethereum) {
        alert("Vui long cai dat MetaMask.");
        return;
      }

      try {
        const web3 = new Web3(window.ethereum);
        const userAccounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        setAccounts(userAccounts);



        const networkId = await web3.eth.net.getId();
        const deployedNetwork = PatientRegistration.networks[networkId];

        if (!deployedNetwork) {
          alert("Hop dong chua duoc trien khai tren mang nay.");
          return;
        }

        const instance = new web3.eth.Contract(PatientRegistration.abi, deployedNetwork.address);
        setContract(instance);
        // THÊM VÀO sau dòng setContract(instance);
        const diagNetwork = DiagnosticRegistration.networks[networkId];
        if (diagNetwork) {
          const diagInstance = new web3.eth.Contract(
            DiagnosticRegistration.abi,
            diagNetwork.address
          );
          const diagHH = hhNumber || localStorage.getItem("diagnosticHH") || "";
          if (diagHH) {
            try {
              const isDiagnostic = await diagInstance.methods
                .isRegisteredDiagnostic(diagHH)
                .call();
              if (isDiagnostic) {
                const d = await diagInstance.methods
                  .getDiagnosticDetails(diagHH)
                  .call({ from: userAccounts[0] });
                const centerName = d._diagnosticName || d[1] || "";
                const hospital = d._hospitalName || d[2] || "";
                setDiagnosticInfo({ name: centerName, hospital });
                localStorage.setItem("diagnosticHH", diagHH);
                localStorage.setItem("diagnosticName", centerName);
                localStorage.setItem("hospitalName", hospital);
                localStorage.setItem("diagnosticWallet", userAccounts[0]);
              } else {
                setDiagnosticInfo({ name: "", hospital: "" });
              }
            } catch (err) {
              console.warn("Không lấy được thông tin trung tâm:", err);
            }
          }
        }

        // TỰ ĐỘNG LẤY MÃ BÁC SĨ: Dựa vào địa chỉ ví MetaMask đang đăng nhập
        if (userAccounts[0] && !requestContext.doctorHH) {
          try {
            // Gọi hàm check ngược từ ví ra mã số bác sĩ từ Smart Contract của bạn
            const docId = await instance.methods.getDoctorByAddress(userAccounts[0]).call();
            setDoctorHH(docId);
          } catch (err) {
            console.warn("Khong the tu dong tim ma bac si tu vi, de trong hoac bo sung sau:", err);
            // Phòng hờ nếu hệ thống của bạn lưu mã bác sĩ trong LocalStorage khi đăng nhập:
            const savedDocHH = localStorage.getItem("doctorHH") || "DOC001"; 
            setDoctorHH(savedDocHH);
          }
        }

      } catch (error) {
        console.error("Loi khoi tao blockchain:", error);
      }
    };

    initBlockchain();
  }, [hhNumber, requestContext.doctorHH]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const targetHH = (patientHH || hhNumber || "").trim();

    if (!contract) {
      alert("Chua ket noi duoc voi smart contract.");
      return;
    }

    if (!targetHH) {
      alert("Vui long nhap ma so benh nhan (HH Number).");
      return;
    }

    if (!file) {
      alert("Vui long chon tep ket qua chan doan.");
      return;
    }

    setIsLoading(true);

    try {
      const isRegistered = await contract.methods.isRegisteredPatient(targetHH).call();
      if (!isRegistered) {
        alert("Benh nhan chua dang ky tren blockchain. Hay dang ky benh nhan truoc.");
        setIsLoading(false);
        return;
      }

      // ✅ KIỂM TRA VÍ TRUNG TÂM CHẨN ĐOÁN - NÀY LÀ VÍ CỦA NGƯỜI ĐĂNG NHẬP VÀO DIAGNOSTIC FORM
      const diagnosticHH = hhNumber || localStorage.getItem("diagnosticHH");
      const currentWalletFromMetaMask = accounts[0];
      
      if (!diagnosticHH) {
        alert("❌ Lỗi: Thông tin trung tâm chẩn đoán không tìm thấy. Vui lòng đăng nhập lại.");
        setIsLoading(false);
        return;
      }

      // Lấy contract DiagnosticRegistration để kiểm tra ví trung tâm
      const web3 = new Web3(window.ethereum);
      const networkId = await web3.eth.net.getId();
      const deployedNetworkDiag = DiagnosticRegistration.networks[networkId];
      const diagContract = new web3.eth.Contract(
        DiagnosticRegistration.abi,
        deployedNetworkDiag && deployedNetworkDiag.address
      );

      const diagnosticDetails = await diagContract.methods
        .getDiagnosticDetails(diagnosticHH)
        .call({ from: currentWalletFromMetaMask });
      const verifiedDiagnosticName =
        diagnosticDetails._diagnosticName || diagnosticDetails[1] || diagnosticInfo.name || "";
      const verifiedHospitalName =
        diagnosticDetails._hospitalName || diagnosticDetails[2] || diagnosticInfo.hospital || "";
      setDiagnosticInfo({
        name: verifiedDiagnosticName,
        hospital: verifiedHospitalName,
      });

      // ✅ KIỂM TRA: Ví hiện tại có phải ví của trung tâm chẩn đoán không?
      if (diagnosticDetails[0].toLowerCase() !== currentWalletFromMetaMask.toLowerCase()) {
        alert(
          `❌ Lỗi xác thực ví!\n\n` +
          `Trung tâm chẩn đoán được đăng ký với ví: ${diagnosticDetails[0]}\n` +
          `Ví MetaMask hiện tại: ${currentWalletFromMetaMask}\n\n` +
          `Vui lòng chọn ví MetaMask của trung tâm chẩn đoán để tạo báo cáo.`
        );
        setIsLoading(false);
        return;
      }

      console.log("Dang sinh ngau nhien AES key va ma hoa tep...");

      const buffer = await file.arrayBuffer();

      // Hệ thống tự sinh AES key riêng cho file này
      const { key, keyBase64 } = await generateRandomAesKey();

      // Mã hóa file gốc
      const { encrypted, ivBase64 } = await encryptFileBufferWithKey(buffer, key);

      // File upload lên IPFS là file đã mã hóa.
      // Cấu trúc file .enc: [12 byte IV] + [ciphertext]
      const encryptedFile = new File([encrypted], `${file.name}.enc`, {
        type: "application/octet-stream",
      });

      console.log("Dang tai tep ma hoa len IPFS...");
      const added = await ipfs.add(encryptedFile);
      const encryptedCID = added.path;
      console.log("Ma hash IPFS thanh cong:", encryptedCID);

      // Lưu khóa AES ngẫu nhiên trên máy bệnh nhân để cấp quyền sau này
      try {
        localStorage.setItem(`ehr_file_key_${targetHH}_${encryptedCID}`, keyBase64);
      } catch (storeError) {
        console.warn("Khong the luu khoa AES len localStorage:", storeError);
      }

      try {
        await ipfs.files.mkdir("/ehr-uploads", { parents: true });
        const safeName = `${Date.now()}-${encryptedFile.name}`.replace(/[\\/:*?"<>|]/g, "_");
        await ipfs.files.cp(`/ipfs/${encryptedCID}`, `/ehr-uploads/${safeName}`);
      } catch (mfsError) {
        console.warn("Khong the dua tep vao MFS, bo qua buoc hien thi trong tab Files:", mfsError);
      }

      // Tạo metadata mã hóa bao gồm CID, IV (base64) và thông tin
      const encryptionMetadata = {
        encryptedCID,
        ivBase64,
        originalFileName: file.name,
        originalMimeType: file.type || "application/octet-stream",
        encryptedFileName: `${file.name}.enc`,
        encryptionAlgorithm: "AES-GCM-256",
        encryptedAt: Math.floor(Date.now() / 1000),
      };

      console.log("Dang gui giao dich toi blockchain...");
      // --- Lưu metadata mã hóa vào results JSON ---
      const resultWithMetadata = JSON.stringify({
        results,
        encryption: encryptionMetadata,
      });

      // ✅ GỬI GỠI DỬ LIỆU TỪ VÍ TRUNG TÂM CHẨN ĐOÁN
      await contract.methods
        .addMedicalRecord(
          targetHH,          // 1. _hhNumber
          doctorHH,          // 2. _doctorNumber
          testType,          // 3. _testType
          resultWithMetadata, // 4. _results (giờ chứa metadata)
          encryptedCID,       // 5. _ipfsHash (CID của file encrypted)
          verifiedDiagnosticName,    // tên trung tâm
          verifiedHospitalName 
        )
        .send({ from: currentWalletFromMetaMask, gas: 3000000 });

      if (requestContext.requestId && verifiedHospitalName) {
        await diagContract.methods
          .markLabTestRequestFulfilled(verifiedHospitalName, requestContext.requestId)
          .send({ from: currentWalletFromMetaMask, gas: 3000000 });
      }

      alert("✅ Ho so y te da duoc ma hoa va luu tren blockchain va IPFS.");
      navigate(-1);
    } catch (error) {
      console.error("Loi quy trinh:", error);
      const message = error?.message || "";
      if (message.includes("Only registered diagnostic can")) {
        alert("❌ Lỗi xác thực ví trung tâm!\nVui lòng chọn ví MetaMask của trung tâm chẩn đoán.");
      } else if (message.includes("Patient not registered")) {
        alert("❌ Giao dịch bị từ chối: Bệnh nhân chưa đăng ký trên blockchain.");
      } else {
        alert("❌ Lỗi: " + message);
      }
    } finally {
      setIsLoading(false);
    }
  };



  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans">
      <NavBar_Logout />

      <div className="flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-gray-900 to-black">
        <div className="w-full max-w-3xl bg-gray-800/40 backdrop-blur-xl border border-gray-700 p-8 rounded-3xl shadow-2xl mt-6">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-extrabold bg-gradient-to-r from-purple-400 to-emerald-400 bg-clip-text text-transparent uppercase tracking-wider">
              Tao Bao Cao Chan Doan Moi
            </h2>
            <p className="text-gray-400 mt-2 text-sm italic underline">
              Du lieu duoc xac thuc boi blockchain va luu tru tai IPFS node
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-gray-300 font-bold mb-2 text-sm uppercase text-purple-400">
                  Ma So Benh Nhan (HH Number)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Vi du: 123456"
                  value={patientHH}
                  onChange={(event) => setPatientHH(event.target.value)}
                  className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl focus:border-purple-500 transition-all outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-bold mb-2 text-sm uppercase text-purple-400">
                  Loai Xet Nghiem
                </label>
                <select
                  required
                  value={testType}
                  onChange={(event) => setTestType(event.target.value)}
                  className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl focus:border-purple-500 outline-none"
                >
                  <option value="">-- Chon loai --</option>
                  <option value="X-Ray">Chup X-Quang</option>
                  <option value="Blood Test">Xet nghiem mau</option>
                  <option value="MRI">Chup MRI</option>
                  <option value="Ultrasound">Sieu am</option>
                  <option value="Other">Khac</option>
                </select>
              </div>
            </div>

            {/* <div>
              <label className="...">Trung Tâm Xét Nghiệm</label>
              <input disabled value={diagnosticInfo.name || "Đang xác thực..."} className="..." />
            </div>
            <div>
              <label className="...">Bệnh Viện / Cơ Sở Y Tế</label>
              <input disabled value={diagnosticInfo.hospital || "Đang xác thực..."} className="..." />
            </div> */}
            {/* Hiển thị mã bác sĩ ẩn hoặc dạng disabled để kiểm tra tính minh bạch */}
            <div>
              <label className="block text-gray-300 font-bold mb-2 text-sm uppercase text-gray-400">
                Ma so Bac si Lap hồ sơ (Hệ thống tự nhận diện)
              </label>
              <input
                type="text"
                disabled
                value={doctorHH || "Đang xác thực ví..."}
                className="w-full p-3 bg-gray-800/80 border border-gray-700 rounded-xl text-emerald-400 font-mono text-sm outline-none cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-gray-300 font-bold mb-2 text-sm uppercase text-purple-400">
                Trung Tâm Xét Nghiệm
              </label>
              <input
                type="text"
                disabled
                value={diagnosticInfo.name || "Đang xác thực..."}
                className="w-full p-3 bg-gray-800/80 border border-gray-700 rounded-xl text-purple-300 font-mono text-sm outline-none cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-gray-300 font-bold mb-2 text-sm uppercase text-purple-400">
                Bệnh Viện / Cơ Sở Y Tế
              </label>
              <input
                type="text"
                disabled
                value={diagnosticInfo.hospital || "Đang xác thực..."}
                className="w-full p-3 bg-gray-800/80 border border-gray-700 rounded-xl text-purple-300 font-mono text-sm outline-none cursor-not-allowed"
              />
            </div>
                      

            <div>
              <label className="block text-gray-300 font-bold mb-2 text-sm uppercase text-purple-400">
                Ket Luan Chan Doan
              </label>
              <textarea
                required
                rows="4"
                placeholder="Nhap chan doan chi tiet..."
                value={results}
                onChange={(event) => setResults(event.target.value)}
                className="w-full p-3 bg-gray-700/50 border border-gray-600 rounded-xl focus:border-purple-500 outline-none resize-none"
              />
            </div>

            <div className="border-2 border-dashed border-purple-500/30 rounded-2xl p-6 text-center hover:border-purple-500 transition-colors bg-purple-500/5">
              <label className="cursor-pointer">
                <span className="text-3xl">Upload</span>
                <p className="mt-2 text-gray-300 font-medium">Chon anh X-Quang / ket qua xet nghiem</p>
                <input
                  type="file"
                  className="hidden"
                  onChange={(event) => setFile(event.target.files[0])}
                />
                {file && (
                  <p className="mt-2 text-emerald-400 text-sm font-bold bg-emerald-500/10 py-1 rounded">
                    File san sang: {file.name}
                  </p>
                )}
              </label>
            </div>            

            <div className="flex flex-col md:flex-row gap-4 pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:from-gray-700 disabled:to-gray-800 text-white font-bold rounded-2xl shadow-lg transition-all transform hover:-translate-y-1"
              >
                {isLoading ? "Dang dong bo IPFS va blockchain..." : "Ghi ho so len mang luoi"}
              </button>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-8 py-4 bg-gray-800 border border-gray-700 hover:bg-gray-700 text-white font-bold rounded-2xl transition-all"
              >
                Huy bo
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DiagnosticForm;
