/**
 * Mã hóa/giải mã AES-GCM cho EHR
 * - IV: 12 bytes ngẫu nhiên (lưu blockchain)
 * - Passphrase → SHA-256 → AES key
 */

const textToUint8 = (text) => new TextEncoder().encode(text);

const uint8ToBase64 = (arr) => btoa(String.fromCharCode.apply(null, arr));
const base64ToUint8 = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));

/**
 * Tạo khóa AES-GCM ngẫu nhiên 256-bit
 */
export const generateRandomAesKey = async () => {
  const rawKey = window.crypto.getRandomValues(new Uint8Array(32));
  const key = await window.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
  return {
    key,
    keyBase64: uint8ToBase64(rawKey),
    rawKey,
  };
};

/**
 * Nhập lại khóa AES từ base64
 */
export const importAesKeyFromBase64 = async (keyBase64) => {
  const rawKey = base64ToUint8(keyBase64);
  return window.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
};

/**
 * Mã hóa file buffer sử dụng khóa đã tạo sẵn
 * Returns: { iv, encrypted, ivBase64 }
 */
export const encryptFileBufferWithKey = async (arrayBuffer, key) => {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const encrypted = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    arrayBuffer
  );

  const ciphertext = new Uint8Array(encrypted);
  const encryptedWithIv = new Uint8Array(iv.length + ciphertext.length);
  encryptedWithIv.set(iv, 0);
  encryptedWithIv.set(ciphertext, iv.length);

  return {
    iv,
    encrypted: encryptedWithIv,
    ivBase64: uint8ToBase64(iv),
  };
};

/**
 * Giải mã từ IV và ciphertext với khóa AES đã import
 */
export const decryptFileBufferWithKey = async (encryptedBytes, key) => {
  const iv = encryptedBytes.slice(0, 12);
  const ciphertext = encryptedBytes.slice(12);
  try {
    const decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext
    );
    return new Uint8Array(decrypted);
  } catch (error) {
    const legacyHasDuplicatedIv =
      encryptedBytes.length > 24 &&
      encryptedBytes
        .slice(0, 12)
        .every((value, index) => value === encryptedBytes[index + 12]);

    if (!legacyHasDuplicatedIv) {
      throw error;
    }

    const legacyBytes = encryptedBytes.slice(12);
    const legacyIv = legacyBytes.slice(0, 12);
    const legacyCiphertext = legacyBytes.slice(12);
    const decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: legacyIv },
      key,
      legacyCiphertext
    );
    return new Uint8Array(decrypted);
  }
};

export const deriveAesKeyFromPassphrase = async (passphrase) => {
  const passphraseBytes = textToUint8(passphrase);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", passphraseBytes);
  return window.crypto.subtle.importKey(
    "raw",
    hashBuffer,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
};

export const decryptFileBuffer = async (encryptedBytes, keyOrPassphrase) => {
  const key = typeof keyOrPassphrase === "string"
    ? await deriveAesKeyFromPassphrase(keyOrPassphrase)
    : keyOrPassphrase;
  return decryptFileBufferWithKey(encryptedBytes, key);
};

/**
 * Đọc file sang buffer
 */
export const fileToArrayBuffer = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};

/**
 * Concatenate async iterable từ ipfs.cat()
 */
export const concatAsyncIterable = async (iterable) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of iterable) {
    chunks.push(chunk);
    size += chunk.length;
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
};

/**
 * Mã hóa khóa AES thành chuỗi base64 để lưu trữ
 * (Trong thực tế nên sử dụng HSM hoặc secure enclave)
 */
export const generateKeyId = () => {
  return `key_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Tạo metadata cho record mã hóa
 */
export const createEncryptedRecordMetadata = (cid, ivBase64, doctorHH, diagnosticCenter) => {
  return {
    cid,
    ivBase64,
    doctorHH,
    diagnosticCenter,
    encryptedAt: Math.floor(Date.now() / 1000),
    version: "1.0",
  };
};
