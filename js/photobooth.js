'use strict';

/* ==========================================================================
   Posevia Booth — Application Logic
   Preserves full PeerJS Host & Guest room sync
   ========================================================================== */

const FILTERS = {
  natural: 'none',
  vintage: 'sepia(0.28) contrast(1.05) brightness(0.95)',
  film: 'contrast(1.12) saturate(0.85) brightness(0.96)',
  warm: 'sepia(0.18) saturate(1.2) brightness(1.03)',
  cool: 'hue-rotate(12deg) saturate(0.95) brightness(1.02) contrast(1.04)',
  bw: 'grayscale(1) contrast(1.12) brightness(0.98)',
  soft: 'brightness(1.07) contrast(0.92) saturate(0.9)',
};

const TEMPLATE_LAYOUTS = {
  // Default: 4 foto unik -> 4 baris dual (Host kiri + Guest kanan)
  'classic-4': {
    id: 'classic-4',
    name: 'Classic 4-Shot Strip',
    width: 800,
    height: 1920,
    slots: [
      { id: 'slot-1', photoIndex: 1, x: 35, y: 35, w: 730, h: 365, side: 'both', radius: 0 },
      { id: 'slot-2', photoIndex: 2, x: 35, y: 408, w: 730, h: 365, side: 'both', radius: 0 },
      { id: 'slot-3', photoIndex: 3, x: 35, y: 781, w: 730, h: 365, side: 'both', radius: 0 },
      { id: 'slot-4', photoIndex: 4, x: 35, y: 1154, w: 730, h: 365, side: 'both', radius: 0 },
    ],
  },
  // Custom uploaded frame: 682x1024, 2 kolom × 3 baris (3 foto unik -> 6 slot visual)
  'grid-blue-3': {
    id: 'grid-blue-3',
    name: 'Grid Blue Frame (3 Shots → 6 Slots)',
    width: 682,
    height: 1024,
    bgSrc: 'gambar/frame-grid-blue.jpg',
    hideFooterText: true,
    slots: [
      { id: 'slot-1', photoIndex: 1, x: 72, y: 179, w: 232, h: 185, side: 'both', radius: 12, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-2', photoIndex: 1, x: 378, y: 179, w: 232, h: 185, side: 'both', radius: 12, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-3', photoIndex: 2, x: 72, y: 384, w: 232, h: 184, side: 'both', radius: 12, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-4', photoIndex: 2, x: 378, y: 384, w: 232, h: 184, side: 'both', radius: 12, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-5', photoIndex: 3, x: 72, y: 589, w: 232, h: 184, side: 'both', radius: 12, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-6', photoIndex: 3, x: 378, y: 589, w: 232, h: 184, side: 'both', radius: 12, cropX: 0.5, cropY: 0.5 },
    ],
  },
  // Contoh duplicate-slot: 3 foto unik -> 6 slot visual (tiap foto muncul 2x)
  'duplicate-3': {
    id: 'duplicate-3',
    name: 'Double Strip (3 Shots -> 6 Slots)',
    width: 800,
    height: 1920,
    slots: [
      { id: 'slot-1', photoIndex: 1, x: 35, y: 60, w: 355, h: 480, side: 'both', radius: 8, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-2', photoIndex: 1, x: 410, y: 60, w: 355, h: 480, side: 'both', radius: 8, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-3', photoIndex: 2, x: 35, y: 565, w: 355, h: 480, side: 'both', radius: 8, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-4', photoIndex: 2, x: 410, y: 565, w: 355, h: 480, side: 'both', radius: 8, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-5', photoIndex: 3, x: 35, y: 1070, w: 355, h: 480, side: 'both', radius: 8, cropX: 0.5, cropY: 0.5 },
      { id: 'slot-6', photoIndex: 3, x: 410, y: 1070, w: 355, h: 480, side: 'both', radius: 8, cropX: 0.5, cropY: 0.5 },
    ],
  },
};

function getUniquePhotoIndices(layout) {
  return [...new Set(layout.slots.map((s) => s.photoIndex))].sort((a, b) => a - b);
}

const CONFIG = {
  brandName: 'Posevia Booth',
  brandSubtitle: 'Your moments, beautifully captured.',
  stripFooterText: 'POSEVIA',
  countdownSeconds: 10,
  stripWidth: 800,
  stripHeight: 1920,
  storyWidth: 1080,
  storyHeight: 1920,
  defaultLayoutId: 'classic-4',
  defaultBgSrc: 'gambar/bg-fotostrip.jpg',
  defaultBgColor: '#FFFFFF',
  darkColors: ['#1e1e24', '#0B1F4B'],
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

/* DOM References
   -------------------------------------------------------------------------- */
const els = {
  leftVideo: document.getElementById('leftVideo'),
  rightVideo: document.getElementById('rightVideo'),
  leftLabel: document.getElementById('leftLabel'),
  rightLabel: document.getElementById('rightLabel'),
  myCodeDisplay: document.getElementById('myCodeDisplay'),
  copyCodeBtn: document.getElementById('copyCodeBtn'),
  joinCodeInput: document.getElementById('joinCodeInput'),
  joinBtn: document.getElementById('joinBtn'),
  startBtn: document.getElementById('startBtn'),
  retakeBtn: document.getElementById('retakeBtn'),
  switchCamBtn: document.getElementById('switchCamBtn'),
  statusPill: document.getElementById('statusPill'),
  countdown: document.getElementById('countdown'),
  canvas: document.getElementById('stripCanvas'),
  canvasWrapper: document.getElementById('canvasWrapper'),
  customizationBox: document.getElementById('customizationBox'),
  stickerLayer: document.getElementById('stickerLayer'),
  downloadBtn: document.getElementById('downloadBtn'),
  shareBtn: document.getElementById('shareBtn'),
  toast: document.getElementById('toast'),
  framePickerSection: document.getElementById('framePickerSection'),
  boothStep: document.getElementById('boothStep'),
  continueToBoothBtn: document.getElementById('continueToBoothBtn'),
  backToFramesBtn: document.getElementById('backToFramesBtn'),
  selectedFramePreview: document.getElementById('selectedFramePreview'),
  selectedFrameName: document.getElementById('selectedFrameName'),
  selectedFrameMeta: document.getElementById('selectedFrameMeta'),
  activeFrameBadge: document.getElementById('activeFrameBadge'),
};

const ctx = els.canvas.getContext('2d');

/* Application State
   -------------------------------------------------------------------------- */
const state = {
  peer: null,
  dataConnection: null,
  localStream: null,
  facingMode: 'user',
  currentFilter: 'vintage',
  isConnected: false,
  isHost: true,
  bgType: 'image',
  currentBgColor: CONFIG.defaultBgColor,
  currentBgSrc: CONFIG.defaultBgSrc,
  activeLayoutId: CONFIG.defaultLayoutId,
  capturedPhotos: {},
  activeStickers: [],
  myCode: Math.floor(100000 + Math.random() * 900000).toString(),
};

const bgImage = new Image();
bgImage.src = state.currentBgSrc;

/* Toast Notification
   -------------------------------------------------------------------------- */
let toastTimer = null;
function showToast(message, type = 'success') {
  if (!els.toast) return;
  els.toast.textContent = message;
  els.toast.className = `toast show toast-${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('show');
  }, 3000);
}

/* URL Pre-selection (from Templates / Filters pages)
   -------------------------------------------------------------------------- */
function applyUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const templateParam = params.get('template');
  const colorParam = params.get('color');
  const filterParam = params.get('filter');

  if (templateParam) {
    applyBgChange('image', templateParam, false);
  } else if (colorParam) {
    applyBgChange('color', colorParam, false);
  }

  if (filterParam && FILTERS[filterParam]) {
    applyFilter(filterParam, false);
  }
}

/* Camera & PeerJS Connection
   -------------------------------------------------------------------------- */
async function initCamera() {
  try {
    if (state.localStream) {
      state.localStream.getTracks().forEach((track) => track.stop());
    }
    state.localStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1080 }, height: { ideal: 1080 }, facingMode: state.facingMode },
      audio: false,
    });

    if (state.isConnected && !state.isHost) {
      els.rightVideo.srcObject = state.localStream;
    } else {
      els.leftVideo.srcObject = state.localStream;
    }

    if (!state.peer) {
      initPeer();
    }
  } catch (err) {
    showToast(`Gagal mengaktifkan kamera: ${err.message}`, 'error');
  }
}

async function handleSwitchCamera() {
  state.facingMode = state.facingMode === 'user' ? 'environment' : 'user';
  await initCamera();
  showToast(`Kamera beralih ke ${state.facingMode === 'user' ? 'depan' : 'belakang'}.`);
}

function initPeer() {
  state.peer = new Peer(state.myCode, {
    config: { iceServers: CONFIG.iceServers },
  });

  state.peer.on('open', (id) => {
    els.myCodeDisplay.textContent = id;
  });

  state.peer.on('error', (err) => {
    console.error('PeerJS Error:', err);
    showToast('Terjadi gangguan koneksi room.', 'error');
  });

  state.peer.on('call', (call) => {
    state.isHost = true;
    updateRoleLabels();
    call.answer(state.localStream);

    call.on('stream', (remoteStream) => {
      els.rightVideo.srcObject = remoteStream;
      els.rightVideo.play().catch((err) => console.warn(err));
      setConnectedState();
    });
  });

  state.peer.on('connection', (conn) => {
    state.dataConnection = conn;
    setupDataListener();
  });
}

function handleJoinRoom() {
  const targetCode = els.joinCodeInput.value.trim();
  if (!targetCode || targetCode.length !== 6) {
    showToast('Masukkan 6 digit kode room yang valid.', 'error');
    return;
  }

  state.isHost = false;
  updateRoleLabels();
  els.rightVideo.srcObject = state.localStream;

  const mediaCall = state.peer.call(targetCode, state.localStream);
  mediaCall.on('stream', (remoteStream) => {
    els.leftVideo.srcObject = remoteStream;
    els.leftVideo.play().catch((err) => console.warn(err));
    setConnectedState();
  });

  state.dataConnection = state.peer.connect(targetCode);
  setupDataListener();
}

function updateRoleLabels() {
  if (state.isHost) {
    els.leftLabel.textContent = 'Kamu (Host - Kiri)';
    els.rightLabel.textContent = 'Teman (Guest - Kanan)';
    if (els.backToFramesBtn) els.backToFramesBtn.style.display = 'inline-flex';
  } else {
    els.leftLabel.textContent = 'Teman (Host - Kiri)';
    els.rightLabel.textContent = 'Kamu (Guest - Kanan)';
    // Guest selalu mengikuti frame dari Host
    if (els.backToFramesBtn) els.backToFramesBtn.style.display = 'none';
    if (els.framePickerSection) els.framePickerSection.style.display = 'none';
    if (els.boothStep) els.boothStep.style.display = 'block';
  }
}

function setConnectedState() {
  state.isConnected = true;
  els.startBtn.disabled = false;
  els.joinBtn.disabled = true;
  els.joinCodeInput.disabled = true;
  if (els.statusPill) {
    els.statusPill.textContent = state.isHost ? 'Connected · Host' : 'Connected · Guest';
    els.statusPill.classList.add('status-connected');
  }
  // Host mengirim layout aktif ke Guest saat baru terhubung
  if (state.isHost) {
    sendSyncData('CHANGE_LAYOUT', { layoutId: state.activeLayoutId });
  }
  showToast('Room berhasil terhubung!');
}

function sendSyncData(type, payload) {
  if (state.dataConnection && state.isConnected) {
    state.dataConnection.send({ type, payload });
  }
}

function setupDataListener() {
  state.dataConnection.on('data', (data) => {
    switch (data.type) {
      case 'START_COUNTDOWN':
        triggerPhotoSequence();
        break;
      case 'CHANGE_BG':
        applyBgChange(data.payload.bgType, data.payload.val, false);
        break;
      case 'CHANGE_FILTER':
        applyFilter(data.payload.filter, false);
        break;
      case 'CHANGE_LAYOUT':
        applyLayout(data.payload.layoutId, false);
        break;
      case 'ADD_STICKER':
        addStickerToDOM(data.payload, false);
        break;
      case 'UPDATE_STICKER':
        applyStickerUpdate(data.payload);
        break;
      case 'DELETE_STICKER':
        applyStickerDelete(data.payload.id);
        break;
      default:
        break;
    }
  });
}

/* Layout Selection (Photo Mapping & Duplicate Slots)
   -------------------------------------------------------------------------- */
function applyLayout(layoutId, isBroadcasting = true) {
  const layout = TEMPLATE_LAYOUTS[layoutId];
  if (!layout) return;

  state.activeLayoutId = layoutId;
  const uniqueCount = getUniquePhotoIndices(layout).length;

  if (els.continueToBoothBtn) {
    els.continueToBoothBtn.addEventListener('click', () => {
      els.framePickerSection.style.display = 'none';
      els.boothStep.style.display = 'block';
    });
  }

  if (els.backToFramesBtn) {
    els.backToFramesBtn.addEventListener('click', () => {
      els.boothStep.style.display = 'none';
      els.framePickerSection.style.display = 'grid';
    });
  }

  document.querySelectorAll('[data-layout]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-layout') === layoutId);
  });

  if (els.startBtn) {
    els.startBtn.textContent = `Mulai Foto (${uniqueCount}x)`;
  }

  const slotCount = layout.slots.length;
  const metaText = `${uniqueCount} Foto → ${slotCount} Slot`;
  if (els.selectedFramePreview) {
    els.selectedFramePreview.src = layout.bgSrc || CONFIG.defaultBgSrc;
  }
  if (els.selectedFrameName) {
    els.selectedFrameName.textContent = layout.name;
  }
  if (els.selectedFrameMeta) {
    els.selectedFrameMeta.textContent = metaText;
  }
  if (els.activeFrameBadge) {
    els.activeFrameBadge.textContent = `${layout.name} · ${metaText}`;
  }

  if (layout.bgSrc) {
    state.bgType = 'image';
    state.currentBgSrc = layout.bgSrc;
    bgImage.src = layout.bgSrc;
    bgImage.onload = () => {
      if (Object.keys(state.capturedPhotos).length > 0) renderFinalStrip();
    };
  }

  if (Object.keys(state.capturedPhotos).length > 0) {
    renderFinalStrip();
  }

  if (isBroadcasting) {
    sendSyncData('CHANGE_LAYOUT', { layoutId });
  }
}

/* Filter Selection
   -------------------------------------------------------------------------- */
function applyFilter(filterKey, isBroadcasting = true) {
  const filterValue = FILTERS[filterKey] || FILTERS.natural;
  state.currentFilter = filterKey;

  els.leftVideo.style.filter = filterValue;
  els.rightVideo.style.filter = filterValue;

  document.querySelectorAll('.booth-filter-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-filter') === filterKey);
  });

  if (isBroadcasting) {
    sendSyncData('CHANGE_FILTER', { filter: filterKey });
  }
}

/* Photo Sequence & Canvas Rendering
   -------------------------------------------------------------------------- */
async function triggerPhotoSequence() {
  const layout = TEMPLATE_LAYOUTS[state.activeLayoutId] || TEMPLATE_LAYOUTS[CONFIG.defaultLayoutId];
  const uniqueIndices = getUniquePhotoIndices(layout);

  els.startBtn.disabled = true;
  els.retakeBtn.style.display = 'none';
  els.canvasWrapper.style.display = 'none';
  els.downloadBtn.style.display = 'none';
  els.shareBtn.style.display = 'none';
  els.customizationBox.style.display = 'none';

  state.capturedPhotos = {};
  state.activeStickers = [];
  els.stickerLayer.innerHTML = '';

  for (const photoIndex of uniqueIndices) {
    await runCountdown(CONFIG.countdownSeconds);
    captureDualPhotoData(photoIndex);
  }

  renderFinalStrip();

  els.startBtn.disabled = false;
  els.retakeBtn.style.display = 'inline-flex';
  els.canvasWrapper.style.display = 'inline-block';
  els.customizationBox.style.display = 'flex';
  els.downloadBtn.style.display = 'inline-flex';
  els.shareBtn.style.display = 'inline-flex';
  showToast('Foto selesai! Silakan kustomisasi & download.');
}

function handleRetake() {
  els.canvasWrapper.style.display = 'none';
  els.downloadBtn.style.display = 'none';
  els.shareBtn.style.display = 'none';
  els.customizationBox.style.display = 'none';
  els.retakeBtn.style.display = 'none';
  state.capturedPhotos = {};
  state.activeStickers = [];
  els.stickerLayer.innerHTML = '';
  showToast('Siap mengambil ulang foto.');
}

function runCountdown(seconds) {
  return new Promise((resolve) => {
    let count = seconds;
    els.countdown.style.display = 'block';
    els.countdown.textContent = count;

    const timer = setInterval(() => {
      count--;
      if (count > 0) {
        els.countdown.textContent = count;
      } else {
        clearInterval(timer);
        els.countdown.style.display = 'none';
        resolve();
      }
    }, 1000);
  });
}

function captureDualPhotoData(photoIndex) {
  const size = 540;
  const leftCanvas = createMirroredFrame(els.leftVideo, size, size);
  const rightCanvas = createMirroredFrame(els.rightVideo, size, size);
  state.capturedPhotos[photoIndex] = { left: leftCanvas, right: rightCanvas };
}

function createMirroredFrame(videoElem, width, height) {
  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = width;
  frameCanvas.height = height;
  const frameCtx = frameCanvas.getContext('2d');

  frameCtx.filter = FILTERS[state.currentFilter] || 'none';
  frameCtx.translate(width, 0);
  frameCtx.scale(-1, 1);
  drawCroppedVideo(frameCtx, videoElem, width, height);

  return frameCanvas;
}

function drawCroppedVideo(targetCtx, videoElem, targetW, targetH) {
  const vW = videoElem.videoWidth || 640;
  const vH = videoElem.videoHeight || 480;
  const targetRatio = targetW / targetH;
  const videoRatio = vW / vH;

  let sW;
  let sH;
  let sX;
  let sY;

  if (videoRatio > targetRatio) {
    sH = vH;
    sW = vH * targetRatio;
    sX = (vW - sW) / 2;
    sY = 0;
  } else {
    sW = vW;
    sH = vW / targetRatio;
    sX = 0;
    sY = (vH - sH) / 2;
  }

  targetCtx.drawImage(videoElem, sX, sY, sW, sH, 0, 0, targetW, targetH);
}

function drawSlotImage(targetCtx, sourceCanvas, slot) {
  const { x, y, w, h, radius = 0, cropX = 0.5, cropY = 0.5 } = slot;
  const sWidth = sourceCanvas.width;
  const sHeight = sourceCanvas.height;
  const sourceRatio = sWidth / sHeight;
  const targetRatio = w / h;

  let sx = 0;
  let sy = 0;
  let sw = sWidth;
  let sh = sHeight;

  if (sourceRatio > targetRatio) {
    sw = sHeight * targetRatio;
    sx = (sWidth - sw) * cropX;
  } else {
    sh = sWidth / targetRatio;
    sy = (sHeight - sh) * cropY;
  }

  targetCtx.save();
  if (radius > 0) {
    targetCtx.beginPath();
    targetCtx.roundRect(x, y, w, h, radius);
    targetCtx.clip();
  }
  targetCtx.drawImage(sourceCanvas, sx, sy, sw, sh, x, y, w, h);
  targetCtx.restore();
}

function renderFinalStrip() {
  const layout = TEMPLATE_LAYOUTS[state.activeLayoutId] || TEMPLATE_LAYOUTS[CONFIG.defaultLayoutId];
  els.canvas.width = layout.width || CONFIG.stripWidth;
  els.canvas.height = layout.height || CONFIG.stripHeight;

  if (state.bgType === 'image' && bgImage.complete && bgImage.naturalWidth !== 0) {
    ctx.drawImage(bgImage, 0, 0, els.canvas.width, els.canvas.height);
  } else {
    ctx.fillStyle = state.currentBgColor;
    ctx.fillRect(0, 0, els.canvas.width, els.canvas.height);
  }

  let maxSlotBottom = 0;
  layout.slots.forEach((slot) => {
    const photo = state.capturedPhotos[slot.photoIndex];
    if (!photo) return;

    const side = slot.side || 'both';
    if (side === 'left') {
      drawSlotImage(ctx, photo.left, slot);
    } else if (side === 'right') {
      drawSlotImage(ctx, photo.right, slot);
    } else {
      const halfW = slot.w / 2;
      drawSlotImage(ctx, photo.left, { ...slot, w: halfW });
      drawSlotImage(ctx, photo.right, { ...slot, x: slot.x + halfW, w: halfW });
    }

    maxSlotBottom = Math.max(maxSlotBottom, slot.y + slot.h);
  });

  if (!layout.hideFooterText) {
    const isDarkBg = state.bgType === 'color' && CONFIG.darkColors.includes(state.currentBgColor);
    const textColor = isDarkBg ? '#FFFFFF' : '#0B1F4B';
    const bottomStartY = maxSlotBottom + 46;

    ctx.fillStyle = textColor;
    ctx.font = "800 30px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(CONFIG.stripFooterText, els.canvas.width / 2, bottomStartY);

    const now = new Date();
    const dateStr = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('.');

    ctx.font = "600 22px 'Inter', Arial, sans-serif";
    ctx.fillText(dateStr, els.canvas.width / 2, bottomStartY + 38);

    ctx.font = "italic 600 20px 'Cormorant Garamond', Georgia, serif";
    ctx.fillText(CONFIG.brandSubtitle, els.canvas.width / 2, bottomStartY + 70);
  }
}

/* Background Customization
   -------------------------------------------------------------------------- */
function applyBgChange(type, val, isBroadcasting = true) {
  document.querySelectorAll('.bg-thumb-btn, .color-btn').forEach((btn) => {
    btn.classList.remove('active');
  });

  if (type === 'image') {
    state.bgType = 'image';
    state.currentBgSrc = val;
    bgImage.src = state.currentBgSrc;

    const targetBtn = document.querySelector(`.bg-thumb-btn[data-src="${val}"]`);
    if (targetBtn) targetBtn.classList.add('active');

    bgImage.onload = () => {
      if (Object.keys(state.capturedPhotos).length > 0) renderFinalStrip();
    };
  } else {
    state.bgType = 'color';
    state.currentBgColor = val;

    const targetBtn = document.querySelector(`.color-btn[data-color="${val}"]`);
    if (targetBtn) targetBtn.classList.add('active');

    if (Object.keys(state.capturedPhotos).length > 0) renderFinalStrip();
  }

  if (isBroadcasting) {
    sendSyncData('CHANGE_BG', { bgType: type, val });
  }
}

/* Real-Time Sticker Management
   -------------------------------------------------------------------------- */
function createAndSendSticker(imgUrl) {
  const stickerData = {
    id: `stk_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    url: imgUrl,
    x: 70,
    y: 70,
    size: 55,
    rotation: 0,
  };
  addStickerToDOM(stickerData, true);
}

function addStickerToDOM(data, isBroadcasting = true) {
  const stickerEl = document.createElement('div');
  stickerEl.className = 'draggable-sticker selected';
  stickerEl.id = data.id;

  document.querySelectorAll('.draggable-sticker').forEach((el) => {
    el.classList.remove('selected');
  });

  const img = document.createElement('img');
  img.src = data.url;
  img.alt = 'Sticker';
  stickerEl.appendChild(img);

  const controls = document.createElement('div');
  controls.className = 'sticker-controls';
  controls.innerHTML = `
    <button class="sticker-control-btn" type="button" data-action="rotate" title="Putar">🔄</button>
    <button class="sticker-control-btn" type="button" data-action="plus" title="Perbesar">➕</button>
    <button class="sticker-control-btn" type="button" data-action="minus" title="Perkecil">➖</button>
    <button class="sticker-control-btn sticker-control-btn--danger" type="button" data-action="delete" title="Hapus">❌</button>
  `;
  stickerEl.appendChild(controls);

  els.stickerLayer.appendChild(stickerEl);
  state.activeStickers.push(data);
  updateStickerTransform(data);

  if (isBroadcasting) {
    sendSyncData('ADD_STICKER', data);
  }

  controls.addEventListener('pointerdown', (e) => e.stopPropagation());
  controls.addEventListener('click', (e) => {
    e.stopPropagation();
    const action = e.target.getAttribute('data-action');
    if (action === 'rotate') {
      data.rotation = (data.rotation + 45) % 360;
    } else if (action === 'plus') {
      data.size = Math.min(180, data.size * 1.2);
    } else if (action === 'minus') {
      data.size = Math.max(25, data.size * 0.8);
    } else if (action === 'delete') {
      applyStickerDelete(data.id);
      sendSyncData('DELETE_STICKER', { id: data.id });
      return;
    }
    updateStickerTransform(data);
    sendSyncData('UPDATE_STICKER', data);
  });

  stickerEl.addEventListener('pointerdown', (e) => {
    if (e.target.tagName === 'BUTTON') return;
    document.querySelectorAll('.draggable-sticker').forEach((el) => {
      el.classList.remove('selected');
    });
    stickerEl.classList.add('selected');

    const startX = e.clientX - data.x;
    const startY = e.clientY - data.y;

    function onPointerMove(ev) {
      data.x = ev.clientX - startX;
      data.y = ev.clientY - startY;
      updateStickerTransform(data);
      sendSyncData('UPDATE_STICKER', data);
    }

    function onPointerUp() {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  });
}

function applyStickerUpdate(data) {
  const idx = state.activeStickers.findIndex((s) => s.id === data.id);
  if (idx !== -1) {
    state.activeStickers[idx] = data;
    updateStickerTransform(data);
  }
}

function applyStickerDelete(id) {
  state.activeStickers = state.activeStickers.filter((s) => s.id !== id);
  const el = document.getElementById(id);
  if (el) el.remove();
}

function updateStickerTransform(data) {
  const el = document.getElementById(data.id);
  if (!el) return;

  el.style.left = `${data.x}px`;
  el.style.top = `${data.y}px`;
  el.style.width = `${data.size}px`;
  el.style.height = `${data.size}px`;
  el.style.transform = `rotate(${data.rotation}deg)`;
}

async function renderStickersToCanvas(targetCtx, targetCanvas) {
  const displayRect = els.canvas.getBoundingClientRect();
  const scaleFactor = targetCanvas.width / displayRect.width;

  for (const st of state.activeStickers) {
    const el = document.getElementById(st.id);
    if (!el) continue;

    const rect = el.getBoundingClientRect();
    const drawX = (rect.left - displayRect.left) * scaleFactor;
    const drawY = (rect.top - displayRect.top) * scaleFactor;
    const drawSize = rect.width * scaleFactor;

    await new Promise((resolve) => {
      const imgObj = new Image();
      imgObj.crossOrigin = 'anonymous';
      imgObj.onload = () => {
        targetCtx.save();
        targetCtx.translate(drawX + drawSize / 2, drawY + drawSize / 2);
        targetCtx.rotate((st.rotation * Math.PI) / 180);
        targetCtx.drawImage(imgObj, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        targetCtx.restore();
        resolve();
      };
      imgObj.onerror = () => resolve();
      imgObj.src = st.url;
    });
  }
}

/* Export & Download
   -------------------------------------------------------------------------- */
function triggerDownload(dataUrl, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

async function handleDownloadStrip() {
  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = els.canvas.width;
  finalCanvas.height = els.canvas.height;
  const fCtx = finalCanvas.getContext('2d');

  fCtx.drawImage(els.canvas, 0, 0);
  await renderStickersToCanvas(fCtx, finalCanvas);

  triggerDownload(finalCanvas.toDataURL('image/png', 1.0), 'Posevia_Booth_photostrip.png');
  showToast('Single strip HD berhasil diunduh.');
}

async function handleDownloadStory() {
  const singleCanvas = document.createElement('canvas');
  singleCanvas.width = els.canvas.width;
  singleCanvas.height = els.canvas.height;
  const sCtx = singleCanvas.getContext('2d');
  sCtx.drawImage(els.canvas, 0, 0);
  await renderStickersToCanvas(sCtx, singleCanvas);

  const shareCanvas = document.createElement('canvas');
  shareCanvas.width = CONFIG.storyWidth;
  shareCanvas.height = CONFIG.storyHeight;
  const shCtx = shareCanvas.getContext('2d');

  shCtx.fillStyle = '#F8FAFF';
  shCtx.fillRect(0, 0, shareCanvas.width, shareCanvas.height);

  shCtx.fillStyle = '#0B1F4B';
  shCtx.font = "800 62px 'Plus Jakarta Sans', sans-serif";
  shCtx.textAlign = 'center';
  shCtx.fillText(CONFIG.brandName, shareCanvas.width / 2, 180);

  shCtx.font = "italic 600 32px 'Cormorant Garamond', Georgia, serif";
  shCtx.fillStyle = '#3B82F6';
  shCtx.fillText(CONFIG.brandSubtitle, shareCanvas.width / 2, 232);

  const stripW = 430;
  const stripH = (els.canvas.height / els.canvas.width) * stripW;
  const startY = 300;

  [80, 570].forEach((posX) => {
    shCtx.save();
    shCtx.shadowColor = 'rgba(11, 31, 75, 0.16)';
    shCtx.shadowBlur = 25;
    shCtx.drawImage(singleCanvas, posX, startY, stripW, stripH);
    shCtx.restore();
  });

  triggerDownload(shareCanvas.toDataURL('image/png', 1.0), 'Posevia_Booth_IG_Story.png');
  showToast('Format IG Story HD berhasil diunduh.');
}

/* Event Binding & Initialization
   -------------------------------------------------------------------------- */
function bindEvents() {
  els.copyCodeBtn.addEventListener('click', () => {
    const code = els.myCodeDisplay.textContent;
    if (!code || code === 'CONNECTING...') return;
    navigator.clipboard?.writeText(code)
      .then(() => showToast(`Kode room ${code} disalin!`))
      .catch(() => showToast('Gagal menyalin kode room.', 'error'));
  });

  els.joinBtn.addEventListener('click', handleJoinRoom);
  els.switchCamBtn.addEventListener('click', handleSwitchCamera);
  els.retakeBtn.addEventListener('click', handleRetake);

  els.startBtn.addEventListener('click', () => {
    if (!state.isConnected) return;
    sendSyncData('START_COUNTDOWN', {});
    triggerPhotoSequence();
  });

  if (els.continueToBoothBtn) {
    els.continueToBoothBtn.addEventListener('click', () => {
      els.framePickerSection.style.display = 'none';
      els.boothStep.style.display = 'block';
    });
  }

  if (els.backToFramesBtn) {
    els.backToFramesBtn.addEventListener('click', () => {
      els.boothStep.style.display = 'none';
      els.framePickerSection.style.display = 'grid';
    });
  }

  document.querySelectorAll('[data-layout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLayout(btn.getAttribute('data-layout'), true);
    });
  });

  document.querySelectorAll('.booth-filter-btn[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFilter(btn.getAttribute('data-filter'), true);
    });
  });

  document.querySelectorAll('.bg-thumb-btn, .color-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const type = btn.getAttribute('data-type');
      const val = type === 'image' ? btn.getAttribute('data-src') : btn.getAttribute('data-color');
      applyBgChange(type, val, true);
    });
  });

  document.querySelectorAll('.sticker-choice').forEach((btn) => {
    btn.addEventListener('click', () => {
      const stickerUrl = btn.getAttribute('data-sticker');
      if (stickerUrl) createAndSendSticker(stickerUrl);
    });
  });

  els.downloadBtn.addEventListener('click', handleDownloadStrip);
  els.shareBtn.addEventListener('click', handleDownloadStory);
}

applyUrlParams();
applyLayout('grid-blue-3', false);
bindEvents();
initCamera();
