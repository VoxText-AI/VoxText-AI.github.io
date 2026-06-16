import { pipeline, env } from '@xenova/transformers';

// Tarayıcı içinde çalışacağımız için local modelleri (nodejs) devredışı bırakıyoruz
env.allowLocalModels = false;

let transcriber = null;
let currentModelName = null;

async function initTranscriber(modelName) {
  if (transcriber && currentModelName === modelName) return transcriber;
  
  currentModelName = modelName;
  transcriber = null;

  self.postMessage({ status: 'init' });
  
  try {
    transcriber = await pipeline('automatic-speech-recognition', modelName, {
      progress_callback: (info) => {
        if (info.status === 'progress' || info.status === 'downloading') {
          self.postMessage({
            status: 'progress',
            type: 'download',
            message: `${info.file} indiriliyor...`,
            progress: info.progress || ((info.loaded / info.total) * 100)
          });
        } else if (info.status === 'done') {
          self.postMessage({
            status: 'progress',
            type: 'download',
            message: `Dosya RAM'e yazılıyor... Lütfen Bekleyin.`,
            progress: 100
          });
        } else if (info.status === 'ready') {
          self.postMessage({
            status: 'progress',
            type: 'download',
            message: `Yapay zeka motoru (WASM) başlatılıyor...`,
            progress: 100
          });
        } else if (info.status === 'initiate') {
          self.postMessage({
            status: 'progress',
            type: 'download',
            message: `Bağlantı kuruluyor...`,
            progress: 0
          });
        }
      }
    });
    
    self.postMessage({ status: 'ready' });
    return transcriber;
  } catch (e) {
    self.postMessage({ status: 'error', message: 'Model yüklenemedi: ' + e.message });
    throw e;
  }
}

// Worker başladığında arka planda modeli yükle
initTranscriber();

self.addEventListener('message', async (e) => {
  const data = e.data;
  
  if (data.type === 'transcribe') {
    try {
      const transcriberPipeline = await initTranscriber(data.model);
      
      self.postMessage({ status: 'progress', type: 'transcribe', progress: 10 });
      
      // Main thread'den gelen Float32Array (16kHz)
      const audioData = data.audio;
      
      self.postMessage({ status: 'progress', type: 'transcribe', progress: 30 });
      
      // 30 saniyelik parçalar (chunk) halinde işleme özelliği (Büyük dosyalar için zorunlu)
      const result = await transcriberPipeline(audioData, {
        chunk_length_s: 30,
        stride_length_s: 5,
        language: 'turkish',
        task: 'transcribe',
        return_timestamps: true
      });
      
      self.postMessage({ status: 'done', result: result });
      
    } catch (err) {
      self.postMessage({ status: 'error', message: err.message });
    }
  }
});
