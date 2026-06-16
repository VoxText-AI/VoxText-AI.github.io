export function setupRecorder() {
  const recordBtn = document.getElementById('record-btn');
  const timeDisplay = document.getElementById('record-timer');
  
  let mediaRecorder;
  let audioChunks = [];
  let startTime;
  let timerInterval;
  let isRecording = false;

  recordBtn.addEventListener('click', async () => {
    if (isRecording) {
      // Kaydı Durdur
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        mediaRecorder.stream.getTracks().forEach(track => track.stop());
      }
      return;
    }

    // Kayda Başla
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder = new MediaRecorder(stream);
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        const file = new File([audioBlob], "recording.wav", { type: 'audio/wav' });
        window.dispatchEvent(new CustomEvent('audio-file-ready', { detail: { file } }));
        audioChunks = [];
        
        // UI Reset
        isRecording = false;
        recordBtn.classList.remove('recording');
        recordBtn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
        clearInterval(timerInterval);
        timeDisplay.textContent = '00:00';
      };

      mediaRecorder.start();
      isRecording = true;
      recordBtn.classList.add('recording');
      recordBtn.innerHTML = '<i class="fa-solid fa-stop"></i>'; // Stop ikonu
      
      startTime = Date.now();
      timerInterval = setInterval(() => {
        const diff = new Date(Date.now() - startTime);
        const m = diff.getMinutes().toString().padStart(2, '0');
        const s = diff.getSeconds().toString().padStart(2, '0');
        timeDisplay.textContent = `${m}:${s}`;
      }, 1000);
      
    } catch (err) {
      console.error("Microphone access denied:", err);
      alert("Mikrofon erişimi reddedildi veya bulunamadı.");
    }
  });
}
