# VoxText - AI Audio to Text Transcriber 🎙️⚡

![VoxText Banner](public/og-image.jpg)

**VoxText** is a free, privacy-first, 100% in-browser AI audio-to-text transcription application. It uses WebAssembly (WASM) to run powerful AI models locally on your device without sending your audio data to any server.

[🇹🇷 Türkçe okumak için aşağı kaydırın.](#türkçe-açıklama)

---

## 🌟 Key Features

*   🔒 **100% Local & Private:** Your audio files never leave your device. The AI model runs directly inside your web browser.
*   🚀 **API Integrations:** Supports Google Gemini API and custom OpenAI-compatible APIs for lightning-fast cloud transcriptions if you need them.
*   📁 **Format Support:** Upload `MP3`, `WAV`, `OGG`, `M4A` or record audio directly from your microphone.
*   📝 **Advanced Export:** Export your transcriptions as `.TXT` or subtitle `.SRT` format with exact timestamps.
*   🔍 **In-Text Search:** Instantly search through your transcriptions with highlighted results.

## 🛠️ Installation & Development

This project is built using vanilla JavaScript, Vite, and HuggingFace Transformers.js.

```bash
# Clone the repository
git clone https://github.com/k0d1r/VoxText.git
cd VoxText

# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build
```

## 🚀 GitHub Pages Deployment

The project includes an automated GitHub Actions workflow (`.github/workflows/deploy.yml`) that automatically builds and deploys the app to GitHub Pages on every push to the `main` branch.

---

# 🇹🇷 Türkçe Açıklama

**VoxText**, tamamen ücretsiz, gizlilik odaklı ve %100 tarayıcı içinde çalışan bir sesten metne (transkripsiyon) yapay zeka uygulamasıdır. Ses verilerinizi hiçbir sunucuya göndermeden, cihazınızın gücünü (WebAssembly) kullanarak çevrimdışı çalışır.

## 🌟 Öne Çıkan Özellikler

*   🔒 **%100 Lokal ve Gizli:** Ses dosyalarınız cihazınızdan dışarı çıkmaz. Yapay zeka doğrudan tarayıcınızın içinde çalışır.
*   🚀 **API Entegrasyonları:** Çok uzun sesleri anında çevirmek isterseniz kendi Google Gemini API veya OpenAI uyumlu bulut anahtarlarınızı bağlayabilirsiniz. Şifreleriniz tarayıcınızda AES-GCM ile şifrelenir.
*   📁 **Format Desteği:** `MP3`, `WAV`, `OGG`, `M4A` yükleyebilir veya doğrudan mikrofonunuzdan ses kaydedebilirsiniz.
*   📝 **Gelişmiş Dışa Aktarma:** Sonuçları düz metin `.TXT` veya zaman damgalı alt yazı formatında `.SRT` olarak indirebilirsiniz.
*   🔍 **Metin İçi Arama:** Çıkan uzun sonuçlar içinde anında arama yapabilir ve kelimelerin nerede geçtiğini bulabilirsiniz.

## 🛠️ Kurulum ve Geliştirme

Proje saf JavaScript, Vite ve HuggingFace Transformers.js kullanılarak geliştirilmiştir.

```bash
# Repoyu klonlayın
git clone https://github.com/k0d1r/VoxText.git
cd VoxText

# Gerekli paketleri yükleyin
npm install

# Geliştirme sunucusunu başlatın
npm run dev

# Canlı ortama hazır hale getirin
npm run build
```

## 📝 Lisans (License)
MIT License.
