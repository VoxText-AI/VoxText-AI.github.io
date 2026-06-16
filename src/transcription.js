import { updateStatus, showLoading, updateProgress, showResult } from './ui.js';
import { currentSettings } from './settings.js';

let worker;

// Create audio context for resampling to 16kHz (Whisper requires 16000Hz)
const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });

export function setupTranscription() {
  worker = new Worker(new URL('./worker.js', import.meta.url), {
    type: 'module'
  });

  worker.addEventListener('message', (e) => {
    const { status, type, message, progress, result } = e.data;

    switch (status) {
      case 'init':
        if (currentSettings.engine === 'local') updateStatus('warning', 'Model Yükleniyor...');
        break;
      case 'ready':
        if (currentSettings.engine === 'local') updateStatus('success', 'Lokal Sisteme Hazır');
        break;
      case 'progress':
        if (type === 'download') {
          if (progress >= 100) {
            showLoading('Sistem Hazırlanıyor', `Model tarayıcı önbelleğinde bulundu. Şu an işlemciye (WASM) yükleniyor. Bu adım bilgisayar hızına göre 15-30 sn sürebilir, lütfen bekleyin...`);
          } else {
            showLoading('Model İndiriliyor', `${message} (%${Math.round(progress)})`);
          }
          updateProgress(progress);
        } else if (type === 'transcribe') {
          showLoading('Yapay Zeka Sesi Dinliyor...', `İşleniyor... (%${Math.round(progress)})`);
          updateProgress(progress);
        }
        break;
      case 'done':
        updateStatus('success', 'İşlem Tamamlandı');
        
        // transformers.js bazı modellerde array döndürebilir, bu yüzden robust hale getirelim
        let finalResult = result;
        if (Array.isArray(result)) finalResult = result[0] || {};
        
        let finalText = finalResult.text || "";
        let finalChunks = finalResult.chunks || null;
        
        // Eğer metin yoksa ama RAW data geldiyse onu göster
        if (!finalText && finalResult && typeof finalResult === 'string') {
          finalText = finalResult;
        } else if (!finalText && (!finalChunks || finalChunks.length === 0)) {
          finalText = "⚠️ Sistem sesi taradı ancak herhangi bir metin bulamadı. Ses çok kısa, tamamen sessiz veya model tarafından anlaşılamamış olabilir. Lütfen 'Base' modeline dönüp tekrar deneyin.";
        }
        
        showResult(finalText, finalChunks);
        break;
      case 'error':
        updateStatus('error', 'Hata Oluştu');
        alert("Bir hata oluştu: " + message);
        break;
    }
  });

  window.addEventListener('audio-file-ready', async (e) => {
    const file = e.detail.file;
    
    if (currentSettings.engine !== 'local') {
      if (!currentSettings.apiKey) {
        alert("API Anahtarı eksik! Lütfen ayarlardan anahtarınızı girin.");
        document.getElementById('settings-btn').click();
        return;
      }
    }

    if (currentSettings.engine === 'custom_api') {
      processWithCustomAPI(file);
    } else if (currentSettings.engine === 'gemini') {
      processWithGemini(file);
    } else {
      // Local Mode
      showLoading('Dosya Hazırlanıyor', 'Ses verisi işleniyor (Decoding)...');
      try {
        const arrayBuffer = await file.arrayBuffer();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        
        let audioData;
        if (audioBuffer.sampleRate === 16000) {
          audioData = audioBuffer.getChannelData(0);
        } else {
          // Kesin 16kHz dönüşümü (Safari/Mac uyumluluğu için kritik)
          const offlineContext = new OfflineAudioContext(1, audioBuffer.duration * 16000, 16000);
          const source = offlineContext.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(offlineContext.destination);
          source.start(0);
          const renderedBuffer = await offlineContext.startRendering();
          audioData = renderedBuffer.getChannelData(0);
        }
        
        worker.postMessage({
          type: 'transcribe',
          audio: audioData,
          model: currentSettings.localModelSize || 'Xenova/whisper-tiny'
        });
        
      } catch(err) {
        console.error(err);
        alert("Ses dosyası okunamadı: " + err.message);
      }
    }
  });
}

async function processWithGemini(file) {
  try {
    updateProgress(30);
    showLoading('Gemini İşliyor', 'Dosya Gemini API\'sine yükleniyor...');

    const getBase64 = (f) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(f);
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = error => reject(error);
    });

    const base64Audio = await getBase64(file);
    const mimeType = file.type || 'audio/mp3';

    const payload = {
      "contents": [{
        "parts": [
          {"text": "Lütfen aşağıdaki sesi tam olarak olduğu gibi metne dök. Sadece transkripti ver, başka hiçbir şey ekleme. Noktalama işaretlerine dikkat et."},
          {
            "inline_data": {
              "mime_type": mimeType,
              "data": base64Audio
            }
          }
        ]
      }]
    };

    updateProgress(60);
    showLoading('Gemini İşliyor', 'Yapay zeka sesi metne döküyor...');

    const modelName = currentSettings.apiModel || 'gemini-1.5-flash-latest';
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${currentSettings.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `HTTP Hatası: ${res.status}`);
    }

    const data = await res.json();
    
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini metin döndürmedi.");
    
    updateStatus('success', 'İşlem Tamamlandı (Gemini)');
    showResult(text.trim(), null);

  } catch(e) {
    document.getElementById('loading-state').classList.add('hidden');
    document.getElementById('empty-state').classList.remove('hidden');
    updateStatus('error', 'Gemini Hatası');
    alert("Gemini işlemi başarısız: " + e.message);
  }
}

async function processWithCustomAPI(file) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('model', currentSettings.apiModel || 'whisper-1');
    formData.append('response_format', 'verbose_json');
    formData.append('timestamp_granularities[]', 'segment');
    
    updateProgress(50);
    showLoading('Bulut API İşliyor', 'Dosya sunucuya gönderildi. Lütfen bekleyin...');

    let url = currentSettings.apiUrl || 'https://api.openai.com/v1';
    if (url.endsWith('/')) url = url.slice(0, -1);
    
    const endpoint = `${url}/audio/transcriptions`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${currentSettings.apiKey}`
      },
      body: formData
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `HTTP Hatası: ${res.status}`);
    }

    const data = await res.json();
    
    // API segments format into chunks format
    const chunks = data.segments ? data.segments.map(seg => ({
      timestamp: [seg.start, seg.end],
      text: seg.text
    })) : null;
    
    updateStatus('success', 'İşlem Tamamlandı (API)');
    showResult(data.text || data.transcript, chunks);

  } catch(e) {
    document.getElementById('loading-state').classList.add('hidden');
    document.getElementById('empty-state').classList.remove('hidden');
    updateStatus('error', 'API Hatası');
    alert("API işlemi başarısız: " + e.message);
  }
}
