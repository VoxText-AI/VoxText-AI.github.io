import './style.css';
import { setupUI, setupActionButtons, setupSearch } from './ui.js';
import { setupRecorder } from './recorder.js';
import { setupTranscription } from './transcription.js';
import { setupSettings } from './settings.js';

document.addEventListener('DOMContentLoaded', async () => {
  await setupSettings();
  setupUI();
  setupActionButtons();
  setupSearch();
  setupRecorder();
  setupTranscription();
  
  console.log("VoxText initialized!");
  
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').then(() => {
      console.log('Service Worker Registered');
    });
  }
});
