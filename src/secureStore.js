const ENCRYPTION_KEY_NAME = 'voxtext_master_key';

async function getOrGenerateKey() {
  let keyData = localStorage.getItem(ENCRYPTION_KEY_NAME);
  if (!keyData) {
    const key = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
    const exported = await crypto.subtle.exportKey("jwk", key);
    localStorage.setItem(ENCRYPTION_KEY_NAME, JSON.stringify(exported));
    return key;
  } else {
    const exported = JSON.parse(keyData);
    return await crypto.subtle.importKey(
      "jwk",
      exported,
      { name: "AES-GCM" },
      true,
      ["encrypt", "decrypt"]
    );
  }
}

export async function secureSave(keyName, value) {
  if (!value) {
    localStorage.removeItem(keyName);
    return;
  }
  const key = await getOrGenerateKey();
  const enc = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    key,
    enc.encode(value)
  );
  
  // Kombinasyon: IV + Encrypted Data
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);
  
  // Base64'e çevirip saklama
  const base64 = btoa(String.fromCharCode.apply(null, combined));
  localStorage.setItem(keyName, base64);
}

export async function secureLoad(keyName) {
  const base64 = localStorage.getItem(keyName);
  if (!base64) return null;
  
  try {
    const combined = new Uint8Array(atob(base64).split('').map(c => c.charCodeAt(0)));
    const iv = combined.slice(0, 12);
    const data = combined.slice(12);
    
    const key = await getOrGenerateKey();
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv },
      key,
      data
    );
    
    const dec = new TextDecoder();
    return dec.decode(decrypted);
  } catch (e) {
    console.error("Şifre çözme hatası:", e);
    return null;
  }
}
