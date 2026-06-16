// UI elements and state management

export function setupUI() {
  const dropZone = document.getElementById('drop-zone');
  const browseBtn = document.getElementById('browse-btn');
  const fileInput = document.getElementById('file-upload');

  // Drag & Drop Handlers
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files);
    }
  });

  browseBtn.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
      handleFiles(e.target.files);
    }
  });
}

function handleFiles(files) {
  const file = files[0];
  if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
    alert("Lütfen geçerli bir ses veya video dosyası yükleyin.");
    return;
  }
  
  const info = document.getElementById('selected-file-info');
  if (info) {
    info.textContent = `✅ Seçilen Dosya: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
    info.classList.remove('hidden');
  }
  
  window.dispatchEvent(new CustomEvent('audio-file-ready', {
    detail: { file }
  }));
}

export function updateStatus(status, message) {
  const dot = document.getElementById('model-status-dot');
  const text = document.getElementById('model-status-text');
  
  dot.className = `status-dot ${status}`;
  text.textContent = message;
}

export function showLoading(title, detail) {
  document.getElementById('empty-state').classList.add('hidden');
  document.getElementById('transcript-text').classList.add('hidden');
  document.getElementById('loading-state').classList.remove('hidden');
  
  if (title) document.getElementById('loading-title').textContent = title;
  if (detail) document.getElementById('loading-detail').textContent = detail;
}

export function updateProgress(percent) {
  const bar = document.getElementById('progress-bar');
  bar.style.width = `${percent}%`;
}

export function showResult(text, chunks) {
  document.getElementById('loading-state').classList.add('hidden');
  const resultArea = document.getElementById('transcript-text');
  const searchContainer = document.getElementById('search-container');
  
  resultArea.classList.remove('hidden');
  searchContainer.classList.remove('hidden');
  
  if (chunks && chunks.length > 0) {
    let html = '';
    chunks.forEach(chunk => {
      const start = formatTimestamp(chunk.timestamp[0]);
      const end = formatTimestamp(chunk.timestamp[1]);
      html += `<p><span class="timestamp">[${start} - ${end}]</span> ${chunk.text}</p>`;
    });
    resultArea.innerHTML = html;
  } else {
    resultArea.textContent = text;
  }

  resultArea.setAttribute('data-raw-text', text);
  if (chunks) {
    resultArea.setAttribute('data-chunks', JSON.stringify(chunks));
  } else {
    resultArea.removeAttribute('data-chunks');
  }
}

function formatTimestamp(seconds) {
  if (!seconds) return "00:00";
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export function setupSearch() {
  const searchInput = document.getElementById('transcript-search');
  searchInput.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // kaçış
    const resultArea = document.getElementById('transcript-text');
    const chunksRaw = resultArea.getAttribute('data-chunks');
    const rawText = resultArea.getAttribute('data-raw-text');
    
    if (chunksRaw) {
      const chunks = JSON.parse(chunksRaw);
      let html = '';
      chunks.forEach(chunk => {
        const start = formatTimestamp(chunk.timestamp[0]);
        const end = formatTimestamp(chunk.timestamp[1]);
        
        let highlightedText = chunk.text;
        if (term) {
           const regex = new RegExp(`(${term})`, 'gi');
           highlightedText = highlightedText.replace(regex, '<mark style="background: var(--accent-color); color: white; border-radius: 3px; padding: 0 2px;">$1</mark>');
        }
        
        html += `<p><span class="timestamp">[${start} - ${end}]</span> ${highlightedText}</p>`;
      });
      resultArea.innerHTML = html;
    } else if (rawText) {
      let highlightedText = rawText;
      if (term) {
         const regex = new RegExp(`(${term})`, 'gi');
         highlightedText = highlightedText.replace(regex, '<mark style="background: var(--accent-color); color: white; border-radius: 3px; padding: 0 2px;">$1</mark>');
      }
      resultArea.innerHTML = highlightedText;
    }
  });
}

export function setupActionButtons() {
  const copyBtn = document.getElementById('copy-btn');
  const downloadTxtBtn = document.getElementById('download-txt-btn');
  const downloadSrtBtn = document.getElementById('download-srt-btn');
  const resultArea = document.getElementById('transcript-text');

  copyBtn.addEventListener('click', () => {
    const text = resultArea.getAttribute('data-raw-text');
    if (!text) return;
    navigator.clipboard.writeText(text);
    
    // Küçük bir görsel geri bildirim
    const icon = copyBtn.querySelector('i');
    icon.className = 'fa-solid fa-check';
    setTimeout(() => { icon.className = 'fa-regular fa-copy'; }, 2000);
  });

  downloadTxtBtn.addEventListener('click', () => {
    const text = resultArea.getAttribute('data-raw-text');
    if (!text) return;
    downloadFile('transkript.txt', text);
  });

  downloadSrtBtn.addEventListener('click', () => {
    const chunksRaw = resultArea.getAttribute('data-chunks');
    if (!chunksRaw) {
      alert("SRT formatı için zaman damgaları (timestamps) gereklidir.");
      return;
    }
    const chunks = JSON.parse(chunksRaw);
    let srtContent = '';
    
    chunks.forEach((chunk, index) => {
      srtContent += `${index + 1}\n`;
      srtContent += `${formatSrtTime(chunk.timestamp[0])} --> ${formatSrtTime(chunk.timestamp[1])}\n`;
      srtContent += `${chunk.text.trim()}\n\n`;
    });
    
    downloadFile('transkript.srt', srtContent);
  });
}

function formatSrtTime(seconds) {
  if (!seconds) return "00:00:00,000";
  const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  const ms = Math.floor((seconds % 1) * 1000).toString().padStart(3, '0');
  return `${h}:${m}:${s},${ms}`;
}

function downloadFile(filename, content) {
  const element = document.createElement('a');
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content));
  element.setAttribute('download', filename);
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
}
