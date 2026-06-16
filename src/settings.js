import { secureSave, secureLoad } from './secureStore.js';

export let currentSettings = {
  engine: 'local', // local, gemini, custom_api
  apiUrl: 'https://api.openai.com/v1',
  apiModel: 'whisper-1',
  apiKey: ''
};

export async function setupSettings() {
  const modal = document.getElementById('settings-modal');
  const btn = document.getElementById('settings-btn');
  const closeBtn = document.getElementById('close-settings');
  const saveBtn = document.getElementById('save-settings');
  
  const engineSelect = document.getElementById('engine-select');
  const customContainer = document.getElementById('api-custom-container');
  const keyContainer = document.getElementById('api-key-container');
  const apiUrlInput = document.getElementById('api-url');
  const apiModelInput = document.getElementById('api-model');
  const apiKeyInput = document.getElementById('api-key');
  const localModelSelect = document.getElementById('local-model-size');
  const localModelContainer = document.getElementById('local-model-container');
  const checkBtn = document.getElementById('check-gemini-models');

  // Load existing settings
  const savedEngine = localStorage.getItem('voxtext_engine');
  if (savedEngine) currentSettings.engine = savedEngine;
  
  const savedLocalSize = localStorage.getItem('voxtext_local_size');
  if (savedLocalSize) currentSettings.localModelSize = savedLocalSize;
  
  const savedUrl = localStorage.getItem('voxtext_api_url');
  if (savedUrl) currentSettings.apiUrl = savedUrl;
  
  const savedModel = localStorage.getItem('voxtext_api_model');
  if (savedModel) currentSettings.apiModel = savedModel;
  
  currentSettings.apiKey = await secureLoad('voxtext_api_key') || '';

  // Apply to UI
  engineSelect.value = currentSettings.engine;
  if (currentSettings.localModelSize) localModelSelect.value = currentSettings.localModelSize;
  apiUrlInput.value = currentSettings.apiUrl;
  apiModelInput.value = currentSettings.apiModel;
  apiKeyInput.value = currentSettings.apiKey;
  
  const toggleApiFields = () => {
    if (engineSelect.value === 'local') {
      localModelContainer.classList.remove('hidden');
      customContainer.classList.add('hidden');
      keyContainer.classList.add('hidden');
      checkBtn.classList.add('hidden');
    } else if (engineSelect.value === 'gemini') {
      localModelContainer.classList.add('hidden');
      customContainer.classList.remove('hidden');
      apiUrlInput.parentElement.classList.add('hidden');
      apiModelInput.parentElement.classList.remove('hidden');
      apiModelInput.placeholder = 'Örn: gemini-1.5-flash';
      keyContainer.classList.remove('hidden');
      checkBtn.classList.remove('hidden'); // Show button
    } else if (engineSelect.value === 'custom_api') {
      localModelContainer.classList.add('hidden');
      customContainer.classList.remove('hidden');
      apiUrlInput.parentElement.classList.remove('hidden');
      apiModelInput.parentElement.classList.remove('hidden');
      apiModelInput.placeholder = 'Örn: whisper-1';
      keyContainer.classList.remove('hidden');
      checkBtn.classList.add('hidden');
    }
  };
  
  toggleApiFields();
  engineSelect.addEventListener('change', toggleApiFields);
  
  // Gemini Models Check
  checkBtn.addEventListener('click', async () => {
    const key = apiKeyInput.value.trim();
    if (!key) return alert("Lütfen önce API Key alanını doldurun.");
    
    checkBtn.textContent = 'Aranıyor...';
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Bilinmeyen hata");
      
      const validModels = data.models
        .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => m.name.replace('models/', ''));
        
      if (validModels.length > 0) {
        alert("Hesabınızın erişimi olan modeller:\n\n" + validModels.join('\n') + "\n\nBu listedeki bir modeli 'Model Adı' alanına yazabilirsiniz.");
      } else {
        alert("Bu anahtarın erişebildiği hiçbir 'generateContent' destekli model bulunamadı.");
      }
    } catch(e) {
      alert("Modeller getirilemedi: " + e.message);
    } finally {
      checkBtn.textContent = 'Modellerimi Listele';
    }
  });
  
  updateStatusUI();

  // Open modal
  btn.addEventListener('click', () => {
    modal.classList.remove('hidden');
    engineSelect.value = currentSettings.engine;
    apiUrlInput.value = currentSettings.apiUrl;
    apiModelInput.value = currentSettings.apiModel;
    apiKeyInput.value = currentSettings.apiKey;
    toggleApiFields();
  });

  // Close modal
  closeBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
  });

  // Save settings
  saveBtn.addEventListener('click', async () => {
    currentSettings.engine = engineSelect.value;
    currentSettings.localModelSize = localModelSelect.value;
    currentSettings.apiUrl = apiUrlInput.value.trim() || 'https://api.openai.com/v1';
    currentSettings.apiModel = apiModelInput.value.trim() || 'whisper-1';
    currentSettings.apiKey = apiKeyInput.value.trim();

    localStorage.setItem('voxtext_engine', currentSettings.engine);
    localStorage.setItem('voxtext_local_size', currentSettings.localModelSize);
    localStorage.setItem('voxtext_api_url', currentSettings.apiUrl);
    localStorage.setItem('voxtext_api_model', currentSettings.apiModel);
    await secureSave('voxtext_api_key', currentSettings.apiKey);

    modal.classList.add('hidden');
    updateStatusUI();
  });
}

function updateStatusUI() {
  const text = document.getElementById('model-status-text');
  const dot = document.getElementById('model-status-dot');
  if (currentSettings.engine === 'local') {
     text.textContent = 'Lokal Model Aktif (Gizli)';
     dot.className = 'status-dot success';
  } else if (currentSettings.engine === 'gemini') {
     text.textContent = 'Gemini API Aktif';
     dot.className = 'status-dot success';
  } else {
     text.textContent = 'Bulut API Aktif';
     dot.className = 'status-dot success';
  }
}
