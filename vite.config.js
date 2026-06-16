import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages üzerinde proje klasörünün (repo) adı ne olursa olsun
  // tüm dosyaların doğru yollardan (relative) yüklenmesini sağlar.
  base: './', 
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // Bazı yapay zeka modelleri WebAssembly (WASM) kullanır, 
    // derleme sınırlarını biraz artırmak iyi bir fikirdir.
    chunkSizeWarningLimit: 1500,
  }
});
