(function () {
  const gallery = document.getElementById('gallery');
  const uploadZone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('fileInput');
  const toolbar = document.getElementById('toolbar');
  const imageCount = document.getElementById('imageCount');
  const downloadAll = document.getElementById('downloadAll');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxDownload = document.getElementById('lightboxDownload');
  const lightboxDelete = document.getElementById('lightboxDelete');
  const toast = document.getElementById('toast');

  let images = [];
  let currentIndex = -1;

  // --- Toast ---
  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
  }

  // --- Load images ---
  async function loadImages() {
    gallery.innerHTML = '';
    // skeleton
    for (let i = 0; i < 4; i++) {
      const skel = document.createElement('div');
      skel.className = 'skeleton';
      gallery.appendChild(skel);
    }
    try {
      const res = await fetch('/api/images');
      const data = await res.json();
      images = data.images.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    } catch (err) {
      console.error(err);
      images = [];
    }
    renderGallery();
  }

  function renderGallery() {
    gallery.innerHTML = '';
    if (images.length === 0) {
      toolbar.style.display = 'none';
      return;
    }
    toolbar.style.display = 'flex';
    imageCount.textContent = images.length + ' 张图片';

    images.forEach((img, idx) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <img src="${img.url}" alt="${img.pathname}" loading="lazy">
        <div class="card-overlay">
          <span class="card-name">${img.pathname}</span>
          <button class="card-dl" data-idx="${idx}">下载</button>
        </div>
      `;
      card.querySelector('img').addEventListener('click', () => openLightbox(idx));
      card.querySelector('.card-dl').addEventListener('click', e => {
        e.stopPropagation();
        downloadImage(img);
      });
      gallery.appendChild(card);
    });

    downloadAll.onclick = downloadAllImages;
  }

  // --- Lightbox ---
  function openLightbox(idx) {
    currentIndex = idx;
    updateLightbox();
    lightbox.classList.add('open');
  }
  function closeLightbox() {
    lightbox.classList.remove('open');
    currentIndex = -1;
  }
  function updateLightbox() {
    const img = images[currentIndex];
    lightboxImg.src = img.url;
    lightboxDownload.href = img.url;
    lightboxDownload.download = img.pathname;
  }
  function lightboxPrev() {
    if (currentIndex > 0) { currentIndex--; updateLightbox(); }
  }
  function lightboxNext() {
    if (currentIndex < images.length - 1) { currentIndex++; updateLightbox(); }
  }

  document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
  document.getElementById('lightboxPrev').addEventListener('click', lightboxPrev);
  document.getElementById('lightboxNext').addEventListener('click', lightboxNext);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (currentIndex < 0) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lightboxPrev();
    if (e.key === 'ArrowRight') lightboxNext();
  });

  // --- Delete ---
  lightboxDelete.addEventListener('click', async () => {
    if (currentIndex < 0) return;
    const img = images[currentIndex];
    if (!confirm('确定删除 ' + img.pathname + '？')) return;
    try {
      await fetch('/api/images/' + encodeURIComponent(img.pathname), { method: 'DELETE' });
      images.splice(currentIndex, 1);
      showToast('已删除');
      if (images.length === 0) { closeLightbox(); }
      else if (currentIndex >= images.length) { currentIndex = images.length - 1; }
      if (currentIndex >= 0) updateLightbox();
      renderGallery();
    } catch (err) {
      showToast('删除失败');
    }
  });

  // --- Download single ---
  function downloadImage(img) {
    const a = document.createElement('a');
    a.href = img.url;
    a.download = img.pathname;
    a.click();
  }

  // --- Download all as ZIP ---
  async function downloadAllImages() {
    showToast('正在打包下载...');
    try {
      const { default: JSZip } = await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
      const zip = new JSZip();
      const folder = zip.folder('share-gallery');
      const promises = images.map(async img => {
        const res = await fetch(img.url);
        const blob = await res.blob();
        folder.file(img.pathname, blob);
      });
      await Promise.all(promises);
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(zipBlob);
      a.download = 'share-gallery.zip';
      a.click();
      showToast('下载完成');
    } catch (err) {
      showToast('打包失败: ' + err.message);
    }
  }

  // --- Upload ---
  uploadZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => uploadFiles(fileInput.files));

  uploadZone.addEventListener('dragover', e => {
    e.preventDefault();
    uploadZone.classList.add('drag-over');
  });
  uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('drag-over');
  });
  uploadZone.addEventListener('drop', e => {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    uploadFiles(e.dataTransfer.files);
  });

  async function uploadFiles(files) {
    if (!files || files.length === 0) return;
    showToast('上传中...');
    let uploaded = 0;
    for (const file of files) {
      try {
        await fetch('/api/images', {
          method: 'POST',
          headers: {
            'X-Filename': file.name,
            'X-Content-Type': file.type,
            'Content-Type': 'application/octet-stream',
          },
          body: file,
        });
        uploaded++;
      } catch (err) {
        console.error('Upload failed:', file.name, err);
      }
    }
    showToast('上传完成 ' + uploaded + '/' + files.length + ' 张');
    loadImages();
    fileInput.value = '';
  }

  // --- Init ---
  loadImages();
})();
