/**
 * Sony Alpha Studio - Remote Control & Parameter Suite
 * Master Application Architecture & PTP WebUSB Engine
 */

// Camera Control State Engine
const state = {
    // Connection
    isUsbConnected: false,
    isSimulatorActive: true,
    useRealCamLinkStream: false,
    cameraModel: 'ILCE-7M4',
    battery: 84,
    cardRawRemaining: 1420,
    
    // Modes
    shootingMode: 'M', // M, A, S, P, AUTO
    driveMode: 'single', // single, burst-hi, timer-10
    afMode: 'AF-C', // AF-C, AF-S, MF
    meteringMode: 'multi',
    pictureProfile: 'standard', // standard, scinetone, slog3, vivid
    
    // Triad Controls
    apertureIndex: 3, // Default f/2.8
    shutterIndex: 8,  // Default 1/250s
    isoIndex: 1,      // Default ISO 100
    evCompensation: 0.0,
    
    // Color & Optics
    wbMode: 'AWB',
    kelvin: 5500,
    focalLength: 50, // mm
    focusDistance: 1.5, // m
    
    // Viewfinder HUD Toggles
    showGrid: true,
    showPeaking: false,
    showZebra: false,
    showAnamorphic: false,
    
    // Touch AF Point (0..1 normalized)
    afPoint: { x: 0.5, y: 0.45 },
    isEyeAfLocked: true,
    
    // Video Rec
    isRecording: false,
    recDurationSec: 0,
    recTimerId: null,
    
    // Captured Tethered Photos
    gallery: []
};

// Hidden Video Element for Cam Link 4K HDMI Capture
const webcamVideo = document.createElement('video');
webcamVideo.autoplay = true;
webcamVideo.playsInline = true;
webcamVideo.muted = true;
webcamVideo.style.display = 'none';
document.body.appendChild(webcamVideo);

// Parameter Lookup Tables
const PARAM_TABLES = {
    aperture: [
        { label: 'f/1.4', val: 1.4 },
        { label: 'f/1.8', val: 1.8 },
        { label: 'f/2.0', val: 2.0 },
        { label: 'f/2.8', val: 2.8 },
        { label: 'f/4.0', val: 4.0 },
        { label: 'f/5.6', val: 5.6 },
        { label: 'f/8.0', val: 8.0 },
        { label: 'f/11',  val: 11.0 },
        { label: 'f/16',  val: 16.0 },
        { label: 'f/22',  val: 22.0 }
    ],
    shutter: [
        { label: '30s',     val: 30.0 },
        { label: '15s',     val: 15.0 },
        { label: '4s',      val: 4.0 },
        { label: '1s',      val: 1.0 },
        { label: '1/4s',    val: 0.25 },
        { label: '1/15s',   val: 1 / 15 },
        { label: '1/60s',   val: 1 / 60 },
        { label: '1/125s',  val: 1 / 125 },
        { label: '1/250s',  val: 1 / 250 },
        { label: '1/500s',  val: 1 / 500 },
        { label: '1/1000s', val: 1 / 1000 },
        { label: '1/2000s', val: 1 / 2000 },
        { label: '1/4000s', val: 1 / 4000 },
        { label: '1/8000s', val: 1 / 8000 }
    ],
    iso: [50, 100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200]
};

// DOM Element Cache
const DOM = {};

document.addEventListener('DOMContentLoaded', () => {
    initDOMCache();
    initEventListeners();
    initAudioEngine();
    startLiveViewRenderer();
});

function initDOMCache() {
    DOM.viewfinderCanvas = document.getElementById('viewfinderCanvas');
    DOM.ctx = DOM.viewfinderCanvas.getContext('2d', { willReadFrequently: true });
    DOM.liveVideoFeed = document.getElementById('liveVideoFeed');
    DOM.histogramCanvas = document.getElementById('histogramCanvas');
    DOM.histCtx = DOM.histogramCanvas.getContext('2d');
    DOM.waveformCanvas = document.getElementById('waveformCanvas');
    DOM.waveCtx = DOM.waveformCanvas.getContext('2d');
    
    DOM.statusText = document.getElementById('statusText');
    DOM.connectionPill = document.getElementById('connectionPill');
    DOM.btnConnectUsb = document.getElementById('btnConnectUsb');
    DOM.cameraModelSelect = document.getElementById('cameraModelSelect');
    
    DOM.apertureSlider = document.getElementById('apertureSlider');
    DOM.apertureVal = document.getElementById('apertureVal');
    DOM.shutterSlider = document.getElementById('shutterSlider');
    DOM.shutterVal = document.getElementById('shutterVal');
    DOM.isoSlider = document.getElementById('isoSlider');
    DOM.isoVal = document.getElementById('isoVal');
    DOM.evCompSlider = document.getElementById('evCompSlider');
    DOM.evCompVal = document.getElementById('evCompVal');
    
    DOM.kelvinSlider = document.getElementById('kelvinSlider');
    DOM.kelvinVal = document.getElementById('kelvinVal');
    DOM.focalSlider = document.getElementById('focalSlider');
    DOM.focalVal = document.getElementById('focalVal');
    DOM.focusDistSlider = document.getElementById('focusDistSlider');
    DOM.focusDistVal = document.getElementById('focusDistVal');
    
    DOM.evNeedle = document.getElementById('evNeedle');
    DOM.evValDisplay = document.getElementById('evValDisplay');
    DOM.dofValDisplay = document.getElementById('dofValDisplay');
    DOM.afTargetBox = document.getElementById('afTargetBox');
    DOM.canvasWrapper = document.getElementById('canvasWrapper');
    DOM.flashOverlay = document.getElementById('flashOverlay');
    
    DOM.btnShutterTrigger = document.getElementById('btnShutterTrigger');
    DOM.btnVideoRec = document.getElementById('btnVideoRec');
    DOM.recBtnText = document.getElementById('recBtnText');
    DOM.recBadge = document.getElementById('recBadge');
    
    DOM.gridOverlay = document.getElementById('gridOverlay');
    DOM.anamorphicOverlay = document.getElementById('anamorphicOverlay');
    
    DOM.summaryShootingInfo = document.getElementById('summaryShootingInfo');
    DOM.summaryDRInfo = document.getElementById('summaryDRInfo');
    DOM.galleryContainer = document.getElementById('galleryContainer');
    DOM.emptyGalleryMsg = document.getElementById('emptyGalleryMsg');
    DOM.photoCount = document.getElementById('photoCount');
    
    DOM.exifModal = document.getElementById('exifModal');
    DOM.videoInputSelect = document.getElementById('videoInputSelect');
    
    // Enumerate Available Video Inputs (Cam Link 4K, Capture Cards)
    enumerateMediaDevices();
    DOM.videoInputSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'simulator') {
            state.useRealCamLinkStream = false;
            DOM.liveVideoFeed.classList.remove('active');
            DOM.statusText.textContent = state.isUsbConnected ? 'CONNECTED: USB PTP' : 'SIMULATOR ACTIVE';
            if (DOM.liveVideoFeed.srcObject) {
                DOM.liveVideoFeed.srcObject.getTracks().forEach(track => track.stop());
            }
        } else {
            startCamLinkVideoStream(val);
        }
    });
}

async function enumerateMediaDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    try {
        let initialStream = null;
        try {
            initialStream = await navigator.mediaDevices.getUserMedia({ video: true });
        } catch (pErr) {
            console.warn('Initial permission request result:', pErr);
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(d => d.kind === 'videoinput');
        
        DOM.videoInputSelect.innerHTML = '<option value="simulator">🎮 Live Simulator Mode</option>';
        videoDevices.forEach((dev, idx) => {
            const label = dev.label || `Cam Link / USB Capture Card ${idx + 1}`;
            const opt = document.createElement('option');
            opt.value = dev.deviceId;
            opt.textContent = `📷 ${label}`;
            if (label.toLowerCase().includes('cam link') || label.toLowerCase().includes('elgato') || label.toLowerCase().includes('hdmi')) {
                opt.selected = true;
            }
            DOM.videoInputSelect.appendChild(opt);
        });

        if (DOM.videoInputSelect.value !== 'simulator') {
            if (initialStream) {
                DOM.liveVideoFeed.srcObject = initialStream;
                DOM.liveVideoFeed.classList.add('active');
                await DOM.liveVideoFeed.play();
                state.useRealCamLinkStream = true;
                DOM.statusText.textContent = 'CAM LINK 4K LIVE STREAMING';
                DOM.connectionPill.className = 'connection-status-pill connected-usb';
            } else {
                startCamLinkVideoStream(DOM.videoInputSelect.value);
            }
        }
    } catch (err) {
        console.warn('Cannot enumerate media devices:', err);
    }
}

async function startCamLinkVideoStream(deviceId) {
    try {
        if (DOM.liveVideoFeed.srcObject) {
            DOM.liveVideoFeed.srcObject.getTracks().forEach(track => track.stop());
        }

        const videoConstraints = deviceId && deviceId !== 'camlink' 
            ? { deviceId: { ideal: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
            : true;

        const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints });
        DOM.liveVideoFeed.srcObject = stream;
        DOM.liveVideoFeed.classList.add('active');
        await DOM.liveVideoFeed.play();
        state.useRealCamLinkStream = true;
        DOM.statusText.textContent = 'CAM LINK 4K LIVE STREAMING';
        DOM.connectionPill.className = 'connection-status-pill connected-usb';
    } catch (err) {
        console.error('Camera stream error:', err);
        let msg = 'Không thể kết nối với Cam Link 4K / USB Video Capture:\n\n';
        
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            msg += '⚠️ LỖI QUYỀN TRUY CẬP:\nTrình duyệt chưa được cấp quyền dùng Camera.\nVui lòng nhấn vào biểu tượng [🔒] hoặc [📷] trên thanh địa chỉ trình duyệt để BẬT QUYỀN CAMERA, sau đó F5 tải lại trang!';
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
            msg += '⚠️ THIẾT BỊ ĐANG BỊ CHIẾM DỤNG:\nCam Link 4K đang được mở ở một phần mềm khác (như OBS Studio, Zoom, Elgato Camera Hub, Teams...).\nVui lòng TẮT phần mềm đó hoặc đóng tab khác rồi thử lại!';
        } else {
            msg += `Chi tiết lỗi: ${err.name} - ${err.message || 'Thiết bị không sẵn sàng'}`;
        }
        
        alert(msg);
        state.useRealCamLinkStream = false;
        DOM.liveVideoFeed.classList.remove('active');
        DOM.videoInputSelect.value = 'simulator';
        DOM.statusText.textContent = 'SIMULATOR ACTIVE';
        DOM.connectionPill.className = 'connection-status-pill connected-sim';
    }
}

function initEventListeners() {
    // Mode Dial Buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.shootingMode = btn.dataset.mode;
            updateUIState();
        });
    });

    // Drive Mode Buttons
    document.querySelectorAll('[data-drive]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-drive]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.driveMode = btn.dataset.drive;
        });
    });

    // AF Mode Buttons
    document.querySelectorAll('[data-af]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-af]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.afMode = btn.dataset.af;
        });
    });

    // Picture Profile Selector Cards
    document.querySelectorAll('[data-profile]').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('[data-profile]').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            state.pictureProfile = card.dataset.profile;
        });
    });

    // Sliders
    DOM.apertureSlider.addEventListener('input', (e) => {
        state.apertureIndex = parseInt(e.target.value);
        updateUIState();
    });

    DOM.shutterSlider.addEventListener('input', (e) => {
        state.shutterIndex = parseInt(e.target.value);
        updateUIState();
    });

    DOM.isoSlider.addEventListener('input', (e) => {
        state.isoIndex = parseInt(e.target.value);
        updateUIState();
    });

    DOM.evCompSlider.addEventListener('input', (e) => {
        state.evCompensation = parseFloat(e.target.value);
        updateUIState();
    });

    DOM.kelvinSlider.addEventListener('input', (e) => {
        state.kelvin = parseInt(e.target.value);
        DOM.kelvinVal.textContent = `${state.kelvin}K`;
    });

    DOM.focalSlider.addEventListener('input', (e) => {
        state.focalLength = parseInt(e.target.value);
        DOM.focalVal.textContent = `${state.focalLength}mm FE Lens`;
    });

    DOM.focusDistSlider.addEventListener('input', (e) => {
        state.focusDistance = parseFloat(e.target.value);
        DOM.focusDistVal.textContent = `${state.focusDistance.toFixed(1)}m`;
    });

    // HUD Toggles
    document.getElementById('btnToggleGrid').addEventListener('click', (e) => {
        state.showGrid = !state.showGrid;
        e.currentTarget.classList.toggle('active', state.showGrid);
        DOM.gridOverlay.classList.toggle('grid-visible', state.showGrid);
    });

    document.getElementById('btnTogglePeaking').addEventListener('click', (e) => {
        state.showPeaking = !state.showPeaking;
        e.currentTarget.classList.toggle('active', state.showPeaking);
    });

    document.getElementById('btnToggleZebra').addEventListener('click', (e) => {
        state.showZebra = !state.showZebra;
        e.currentTarget.classList.toggle('active', state.showZebra);
    });

    document.getElementById('btnToggleAnamorphic').addEventListener('click', (e) => {
        state.showAnamorphic = !state.showAnamorphic;
        e.currentTarget.classList.toggle('active', state.showAnamorphic);
        DOM.anamorphicOverlay.classList.toggle('active', state.showAnamorphic);
    });

    // Viewfinder Canvas Click -> Touch AF & Resume Play if blocked by browser
    DOM.canvasWrapper.addEventListener('click', (e) => {
        if (state.useRealCamLinkStream && webcamVideo.paused) {
            webcamVideo.play().catch(err => console.warn('Play video stream error:', err));
        }

        const rect = DOM.canvasWrapper.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        
        state.afPoint = { x, y };
        DOM.afTargetBox.style.left = `${x * 100}%`;
        DOM.afTargetBox.style.top = `${y * 100}%`;
        playBeepSound();
    });

    // Shutter Trigger
    DOM.btnShutterTrigger.addEventListener('click', triggerShutterRelease);
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') {
            e.preventDefault();
            triggerShutterRelease();
        }
    });

    // Video Record Button
    DOM.btnVideoRec.addEventListener('click', toggleVideoRecording);

    // USB PTP Connect Button
    DOM.btnConnectUsb.addEventListener('click', connectWebUsbSonyCamera);

    // Presets
    document.getElementById('presetStudioPortrait').addEventListener('click', () => applyPreset(0, 8, 1, 'standard', 5500)); // f/1.4, 1/250s, ISO 100
    document.getElementById('presetCinematicVideo').addEventListener('click', () => applyPreset(3, 6, 2, 'scinetone', 4500)); // f/2.8, 1/60s, ISO 200
    document.getElementById('presetAstroNight').addEventListener('click', () => applyPreset(1, 1, 6, 'slog3', 3800)); // f/1.8, 15s, ISO 3200
    document.getElementById('presetActionSports').addEventListener('click', () => applyPreset(3, 11, 4, 'vivid', 5600)); // f/2.8, 1/2000s, ISO 800

    // Footer Tabs
    document.getElementById('tabHistogram').addEventListener('click', (e) => {
        document.getElementById('tabHistogram').classList.add('active');
        document.getElementById('tabGallery').classList.remove('active');
        document.getElementById('paneHistogram').classList.add('active');
        document.getElementById('paneGallery').classList.remove('active');
    });

    document.getElementById('tabGallery').addEventListener('click', (e) => {
        document.getElementById('tabGallery').classList.add('active');
        document.getElementById('tabHistogram').classList.remove('active');
        document.getElementById('paneGallery').classList.add('active');
        document.getElementById('paneHistogram').classList.remove('active');
    });

    DOM.btnCloseExif.addEventListener('click', () => DOM.exifModal.classList.remove('active'));
}

// Audio Engine for Shutter Sound Synthesis
let audioCtx = null;
function initAudioEngine() {
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
        console.log('AudioContext not supported');
    }
}

function playShutterClickSound() {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    // Mechanical click 1 (Mirror up/shutter curtain 1)
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.05);
    
    gain.gain.setValueAtTime(0.6, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.05);
    
    // Mechanical click 2 (Curtain 2)
    setTimeout(() => {
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(220, audioCtx.currentTime);
        osc2.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.04);
        
        gain2.gain.setValueAtTime(0.4, audioCtx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.04);
        
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.start();
        osc2.stop(audioCtx.currentTime + 0.04);
    }, 60);
}

function playBeepSound() {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.08);
}

// Preset Setter
function applyPreset(apIdx, shIdx, isoIdx, profile, kelvin) {
    state.apertureIndex = apIdx;
    state.shutterIndex = shIdx;
    state.isoIndex = isoIdx;
    state.pictureProfile = profile;
    state.kelvin = kelvin;

    DOM.apertureSlider.value = apIdx;
    DOM.shutterSlider.value = shIdx;
    DOM.isoSlider.value = isoIdx;
    DOM.kelvinSlider.value = kelvin;
    DOM.kelvinVal.textContent = `${kelvin}K`;

    document.querySelectorAll('[data-profile]').forEach(c => {
        c.classList.toggle('active', c.dataset.profile === profile);
    });

    updateUIState();
    playBeepSound();
}

// UI State Updater & EV Calculation
function updateUIState() {
    const curAperture = PARAM_TABLES.aperture[state.apertureIndex];
    const curShutter = PARAM_TABLES.shutter[state.shutterIndex];
    const curIso = PARAM_TABLES.iso[state.isoIndex];

    DOM.apertureVal.textContent = curAperture.label;
    DOM.shutterVal.textContent = curShutter.label;
    DOM.isoVal.textContent = `ISO ${curIso}`;
    DOM.evCompVal.textContent = `${state.evCompensation >= 0 ? '+' : ''}${state.evCompensation.toFixed(1)} EV`;

    // EV Calculation: EV = log2(N^2 / t) - log2(ISO/100)
    const baseEV = Math.log2((curAperture.val * curAperture.val) / curShutter.val) - Math.log2(curIso / 100);
    // Ideal scene ambient EV is ~12.0
    const ambientEV = 12.0;
    const evDiff = (ambientEV - baseEV) + state.evCompensation;

    // Position EV needle (-3 to +3)
    const needlePercent = Math.min(Math.max(((evDiff + 3) / 6) * 100, 0), 100);
    DOM.evNeedle.style.left = `${needlePercent}%`;
    DOM.evValDisplay.textContent = `${evDiff >= 0 ? '+' : ''}${evDiff.toFixed(1)} EV`;

    // Depth of field text summary
    let dofText = `Moderate Depth of Field (${curAperture.label})`;
    if (curAperture.val <= 2.0) dofText = `Ultra Shallow Bokeh Blur (${curAperture.label})`;
    else if (curAperture.val >= 11) dofText = `Deep Focus / Sharp Landscape (${curAperture.label})`;
    DOM.dofValDisplay.textContent = dofText;

    // Summary Text
    DOM.summaryShootingInfo.textContent = `${curAperture.label} | ${curShutter.label} | ISO ${curIso} | ${state.focalLength}mm | ${state.kelvin}K`;
    
    // Dynamic Range calculation
    let dr = 14.8 - (state.isoIndex * 0.4);
    if (state.pictureProfile === 'slog3') dr += 0.8;
    DOM.summaryDRInfo.textContent = `${dr.toFixed(1)} Stops (${state.pictureProfile.toUpperCase()})`;
}

// WebUSB Sony Camera PTP Engine
async function connectWebUsbSonyCamera() {
    if (!navigator.usb) {
        alert('Trình duyệt hiện tại không hỗ trợ WebUSB API. Vui lòng chạy trên Chrome/Edge mới nhất!');
        return;
    }

    try {
        DOM.statusText.textContent = 'CONNECTING USB PTP...';
        // Request Sony USB device (Sony Vendor ID: 0x054c)
        const device = await navigator.usb.requestDevice({
            filters: [{ vendorId: 0x054c }]
        });

        await device.open();
        await device.selectConfiguration(1);
        await device.claimInterface(0);

        state.isUsbConnected = true;
        state.isSimulatorActive = false;
        state.cameraModel = device.productName || 'Sony α Camera';

        DOM.statusText.textContent = `CONNECTED: ${state.cameraModel.toUpperCase()}`;
        DOM.connectionPill.className = 'connection-status-pill connected-usb';
        DOM.btnConnectUsb.innerHTML = `<i class="fa-solid fa-check"></i> <span>Đã cắm USB PTP</span>`;

        alert(`Đã kết nối máy ảnh Sony qua USB PTP thành công!\nModel: ${device.productName || 'Sony Alpha'}`);
    } catch (err) {
        console.warn('WebUSB connection fallback to simulator:', err);
        // Fallback to simulator mode if user cancels or device not present
        state.isUsbConnected = false;
        state.isSimulatorActive = true;
        DOM.statusText.textContent = 'SIMULATOR ACTIVE';
        DOM.connectionPill.className = 'connection-status-pill connected-sim';
    }
}

// Viewfinder Live Canvas Simulator Engine
let animationFrameId = null;
let animTime = 0;

function startLiveViewRenderer() {
    function renderFrame() {
        animTime += 0.03;
        drawViewfinderScene();
        renderAnalytics();
        animationFrameId = requestAnimationFrame(renderFrame);
    }
    renderFrame();
}

function drawViewfinderScene() {
    const canvas = DOM.viewfinderCanvas;
    const ctx = DOM.ctx;
    const w = canvas.width;
    const h = canvas.height;

    // Current Exposure parameters
    const curAperture = PARAM_TABLES.aperture[state.apertureIndex].val;
    const curShutter = PARAM_TABLES.shutter[state.shutterIndex].val;
    const curIso = PARAM_TABLES.iso[state.isoIndex];

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // If Cam Link 4K / USB Video Stream is active:
    if (state.useRealCamLinkStream) {
        // Clear canvas so underlying GPU HTML5 video element shows through perfectly
        // (No Canvas 2D image scaling lag or black frame issues!)
    } else {
        // 1. Background Studio Gradient (Bokeh Simulation Mode)
        const baseEV = Math.log2((curAperture * curAperture) / curShutter) - Math.log2(curIso / 100);
        const evExposureMultiplier = Math.pow(2, 12.0 - baseEV + state.evCompensation);

        const blurRadius = Math.max(0, (4.0 - curAperture) * 12);
        const bgGradient = ctx.createRadialGradient(w * 0.5, h * 0.4, 50, w * 0.5, h * 0.5, w * 0.8);
        
        // Kelvin tinting
        const kelvinRatio = (state.kelvin - 5500) / 4400;
        const rTint = Math.min(255, 30 + (kelvinRatio * 40));
        const bTint = Math.min(255, 50 - (kelvinRatio * 40));

        bgGradient.addColorStop(0, `rgb(${140 + rTint}, ${120 + rTint * 0.5}, ${160 + bTint})`);
        bgGradient.addColorStop(0.6, `rgb(${30 + rTint * 0.4}, ${35}, ${55 + bTint * 0.4})`);
        bgGradient.addColorStop(1, `rgb(10, 12, 20)`);

        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, w, h);

        // 2. Draw Bokeh Lights in Background
        const bokehCount = 18;
        for (let i = 0; i < bokehCount; i++) {
            const bx = (Math.sin(i * 99 + animTime * 0.2) * 0.4 + 0.5) * w;
            const by = (Math.cos(i * 33 + animTime * 0.2) * 0.3 + 0.4) * h;
            const radius = (15 + (i % 5) * 12) * (1 + blurRadius * 0.08);

            ctx.beginPath();
            ctx.arc(bx, by, radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${200 + (i * 30) % 55}, ${180 + (i * 20) % 75}, 255, ${Math.min(0.35, 0.05 + blurRadius * 0.02)})`;
            ctx.fill();
        }

        // 3. Draw Portrait Subject (Studio Model Silhouette & Details)
        ctx.save();
        ctx.filter = `blur(${Math.min(blurRadius * 0.3, 8)}px)`;
        
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.38, 120, 0, Math.PI * 2);
        ctx.fillStyle = '#1c1524';
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.8, 260, 180, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#121622';
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(w * 0.48, h * 0.37, 75, 95, -0.1, 0, Math.PI * 2);
        const skinGrad = ctx.createLinearGradient(w * 0.4, h * 0.25, w * 0.6, h * 0.5);
        skinGrad.addColorStop(0, '#f5d6c6');
        skinGrad.addColorStop(1, '#b88974');
        ctx.fillStyle = skinGrad;
        ctx.fill();

        ctx.fillStyle = '#221612';
        ctx.beginPath();
        ctx.arc(w * 0.44, h * 0.35, 10, 0, Math.PI * 2);
        ctx.arc(w * 0.52, h * 0.35, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(w * 0.435, h * 0.345, 3.5, 0, Math.PI * 2);
        ctx.arc(w * 0.515, h * 0.345, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Simulator Overexposure / Underexposure simulation
        if (evExposureMultiplier < 0.8) {
            const darkAlpha = Math.min(0.95, (0.8 - evExposureMultiplier) * 0.8);
            ctx.fillStyle = `rgba(0, 0, 0, ${darkAlpha})`;
            ctx.fillRect(0, 0, w, h);
        } else if (evExposureMultiplier > 1.2) {
            const brightAlpha = Math.min(0.95, (evExposureMultiplier - 1.2) * 0.4);
            ctx.fillStyle = `rgba(255, 255, 255, ${brightAlpha})`;
            ctx.fillRect(0, 0, w, h);
        }
    }

    // 4. Picture Profile LUT Color Overlay
    if (state.pictureProfile === 'slog3') {
        ctx.fillStyle = 'rgba(180, 180, 180, 0.45)';
        ctx.fillRect(0, 0, w, h);
    } else if (state.pictureProfile === 'scinetone') {
        ctx.fillStyle = 'rgba(255, 200, 150, 0.08)';
        ctx.fillRect(0, 0, w, h);
    } else if (state.pictureProfile === 'vivid') {
        ctx.fillStyle = 'rgba(0, 50, 150, 0.05)';
        ctx.fillRect(0, 0, w, h);
    }

    // 5. Focus Peaking Overlay Highlight
    if (state.showPeaking) {
        ctx.strokeStyle = '#00f2fe';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(w * 0.44, h * 0.35, 12, 0, Math.PI * 2);
        ctx.arc(w * 0.52, h * 0.35, 12, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore();
}

// RGB Histogram & Waveform Monitor Renderer
function renderAnalytics() {
    const vCanvas = DOM.viewfinderCanvas;
    const vCtx = DOM.ctx;
    const w = vCanvas.width;
    const h = vCanvas.height;

    // Sample frame pixels
    const sampleWidth = 100;
    const sampleHeight = 60;
    const imgData = vCtx.getImageData(0, 0, w, h);
    const data = imgData.data;

    const rBins = new Array(256).fill(0);
    const gBins = new Array(256).fill(0);
    const bBins = new Array(256).fill(0);

    for (let i = 0; i < data.length; i += 32) {
        rBins[data[i]]++;
        gBins[data[i+1]]++;
        bBins[data[i+2]]++;
    }

    // Render Histogram Canvas
    const hCanvas = DOM.histogramCanvas;
    const hCtx = DOM.histCtx;
    const hw = hCanvas.width;
    const hh = hCanvas.height;

    hCtx.clearRect(0, 0, hw, hh);
    hCtx.fillStyle = '#0f121d';
    hCtx.fillRect(0, 0, hw, hh);

    const maxBin = Math.max(...rBins, ...gBins, ...bBins) || 1;

    // Red Channel
    hCtx.strokeStyle = 'rgba(255, 69, 0, 0.7)';
    hCtx.beginPath();
    for (let i = 0; i < 256; i++) {
        const x = (i / 255) * hw;
        const y = hh - (rBins[i] / maxBin) * hh;
        if (i === 0) hCtx.moveTo(x, y); else hCtx.lineTo(x, y);
    }
    hCtx.stroke();

    // Green Channel
    hCtx.strokeStyle = 'rgba(0, 230, 118, 0.7)';
    hCtx.beginPath();
    for (let i = 0; i < 256; i++) {
        const x = (i / 255) * hw;
        const y = hh - (gBins[i] / maxBin) * hh;
        if (i === 0) hCtx.moveTo(x, y); else hCtx.lineTo(x, y);
    }
    hCtx.stroke();

    // Blue Channel
    hCtx.strokeStyle = 'rgba(0, 242, 254, 0.7)';
    hCtx.beginPath();
    for (let i = 0; i < 256; i++) {
        const x = (i / 255) * hw;
        const y = hh - (bBins[i] / maxBin) * hh;
        if (i === 0) hCtx.moveTo(x, y); else hCtx.lineTo(x, y);
    }
    hCtx.stroke();

    // Waveform Monitor
    const wCanvas = DOM.waveformCanvas;
    const wCtx = DOM.waveCtx;
    const ww = wCanvas.width;
    const wh = wCanvas.height;

    wCtx.clearRect(0, 0, ww, wh);
    wCtx.fillStyle = '#0f121d';
    wCtx.fillRect(0, 0, ww, wh);

    wCtx.fillStyle = 'rgba(0, 230, 118, 0.15)';
    for (let i = 0; i < data.length; i += 64) {
        const lum = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
        const wx = (i / data.length) * ww;
        const wy = wh - (lum / 255) * wh;
        wCtx.fillRect(wx, wy, 2, 2);
    }
}

// Shutter Release & Tethered Capture
function triggerShutterRelease() {
    playShutterClickSound();

    // Visual Flash Feedback
    DOM.flashOverlay.style.opacity = '0.9';
    setTimeout(() => DOM.flashOverlay.style.opacity = '0', 120);

    // Save Capture to Gallery
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 640;
    tempCanvas.height = 426;
    const tCtx = tempCanvas.getContext('2d');
    if (state.useRealCamLinkStream && DOM.liveVideoFeed) {
        tCtx.drawImage(DOM.liveVideoFeed, 0, 0, 640, 426);
    } else {
        tCtx.drawImage(DOM.viewfinderCanvas, 0, 0, 640, 426);
    }

    const dataUrl = tempCanvas.toDataURL('image/jpeg', 0.9);
    const photoId = Date.now();
    const curAperture = PARAM_TABLES.aperture[state.apertureIndex].label;
    const curShutter = PARAM_TABLES.shutter[state.shutterIndex].label;
    const curIso = PARAM_TABLES.iso[state.isoIndex];

    const captureRecord = {
        id: photoId,
        url: dataUrl,
        camera: state.cameraModel,
        aperture: curAperture,
        shutter: curShutter,
        iso: `ISO ${curIso}`,
        lens: `${state.focalLength}mm FE F1.4 GM`,
        profile: state.pictureProfile.toUpperCase(),
        time: new Date().toLocaleTimeString('vi-VN')
    };

    state.gallery.unshift(captureRecord);
    state.cardRawRemaining = Math.max(0, state.cardRawRemaining - 1);
    document.getElementById('cardVal').textContent = `RAW ${state.cardRawRemaining.toLocaleString()} / 64GB`;

    renderGallery();
}

function renderGallery() {
    DOM.photoCount.textContent = state.gallery.length;
    if (state.gallery.length > 0) DOM.emptyGalleryMsg.style.display = 'none';

    DOM.galleryContainer.innerHTML = '';
    state.gallery.forEach(item => {
        const card = document.createElement('div');
        card.className = 'gallery-card';
        card.innerHTML = `
            <img src="${item.url}" alt="Capture">
            <div class="gallery-card-info">${item.aperture} | ${item.shutter}</div>
        `;
        card.addEventListener('click', () => openExifModal(item));
        DOM.galleryContainer.appendChild(card);
    });
}

function openExifModal(item) {
    DOM.exifModalImg.src = item.url;
    DOM.exifDetails.innerHTML = `
        <div class="exif-row"><span class="exif-label">Thiết bị (Camera):</span><span class="exif-val">${item.camera}</span></div>
        <div class="exif-row"><span class="exif-label">Ống kính (Lens):</span><span class="exif-val">${item.lens}</span></div>
        <div class="exif-row"><span class="exif-label">Khẩu độ (Aperture):</span><span class="exif-val">${item.aperture}</span></div>
        <div class="exif-row"><span class="exif-label">Tốc độ (Shutter Speed):</span><span class="exif-val">${item.shutter}</span></div>
        <div class="exif-row"><span class="exif-label">Độ nhạy ISO:</span><span class="exif-val">${item.iso}</span></div>
        <div class="exif-row"><span class="exif-label">Cấu hình màu:</span><span class="exif-val">${item.profile}</span></div>
        <div class="exif-row"><span class="exif-label">Thời gian chụp:</span><span class="exif-val">${item.time}</span></div>
    `;
    DOM.exifModal.classList.add('active');
}

// Video Recording Toggle
function toggleVideoRecording() {
    state.isRecording = !state.isRecording;
    if (state.isRecording) {
        DOM.recBadge.innerHTML = `<i class="fa-solid fa-circle text-orange"></i> REC [00:00]`;
        DOM.recBtnText.textContent = 'DỪNG QUAY (STOP)';
        DOM.btnVideoRec.style.background = '#d32f2f';
        state.recDurationSec = 0;
        state.recTimerId = setInterval(() => {
            state.recDurationSec++;
            const mins = String(Math.floor(state.recDurationSec / 60)).padStart(2, '0');
            const secs = String(state.recDurationSec % 60).padStart(2, '0');
            DOM.recBadge.innerHTML = `<i class="fa-solid fa-circle text-orange"></i> REC [${mins}:${secs}]`;
        }, 1000);
    } else {
        clearInterval(state.recTimerId);
        DOM.recBadge.innerHTML = `<i class="fa-solid fa-circle"></i> LIVE STREAM`;
        DOM.recBtnText.textContent = 'QUAY VIDEO (REC)';
        DOM.btnVideoRec.style.background = '';
    }
}

// SONY ALPHA AI ASSISTANT & TEMPLATE STUDIO ENGINE
document.addEventListener('DOMContentLoaded', () => {
    initAiAssistantEngine();
});

function initAiAssistantEngine() {
    DOM.aiAssistantModal = document.getElementById('aiAssistantModal');
    DOM.btnOpenAiAssistant = document.getElementById('btnOpenAiAssistant');
    DOM.btnCloseAiModal = document.getElementById('btnCloseAiModal');
    DOM.aiPromptInput = document.getElementById('aiPromptInput');
    DOM.btnAnalyzePrompt = document.getElementById('btnAnalyzePrompt');
    DOM.aiResultCard = document.getElementById('aiResultCard');
    DOM.aiResultGrid = document.getElementById('aiResultGrid');
    DOM.aiRationaleText = document.getElementById('aiRationaleText');

    if (DOM.btnOpenAiAssistant) {
        DOM.btnOpenAiAssistant.addEventListener('click', () => {
            DOM.aiAssistantModal.classList.add('active');
        });
    }

    if (DOM.btnCloseAiModal) {
        DOM.btnCloseAiModal.addEventListener('click', () => {
            DOM.aiAssistantModal.classList.remove('active');
        });
    }

    if (DOM.btnAnalyzePrompt) {
        DOM.btnAnalyzePrompt.addEventListener('click', () => {
            const prompt = DOM.aiPromptInput.value.trim();
            if (prompt) parseAiNaturalLanguagePrompt(prompt);
        });
    }

    if (DOM.aiPromptInput) {
        DOM.aiPromptInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const prompt = DOM.aiPromptInput.value.trim();
                if (prompt) parseAiNaturalLanguagePrompt(prompt);
            }
        });
    }

    // Quick Prompt Tags
    document.querySelectorAll('.prompt-tag-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            const prompt = btn.dataset.prompt;
            DOM.aiPromptInput.value = prompt;
            parseAiNaturalLanguagePrompt(prompt);
        });
    });

    // Template Cards Event Listeners
    const templates = [
        { id: 'tplStudioPortrait', ap: 0, sh: 8, iso: 1, kelvin: 5500, profile: 'standard', title: 'Studio Beauty & Portrait' },
        { id: 'tplCinematicMovie', ap: 3, sh: 6, iso: 2, kelvin: 4500, profile: 'scinetone', title: 'Cinematic Movie / Vlog' },
        { id: 'tplNightAstro', ap: 1, sh: 1, iso: 6, kelvin: 3800, profile: 'slog3', title: 'Night Astro & Galaxy' },
        { id: 'tplSportsAction', ap: 3, sh: 11, iso: 4, kelvin: 5600, profile: 'vivid', title: 'High-Speed Sports' },
        { id: 'tplCommercialFood', ap: 6, sh: 7, iso: 1, kelvin: 5200, profile: 'standard', title: 'Commercial Product & Food' },
        { id: 'tplGoldenLandscape', ap: 7, sh: 6, iso: 1, kelvin: 6500, profile: 'vivid', title: 'Golden Hour Landscape' },
        { id: 'tplLivePodcast', ap: 2, sh: 6, iso: 3, kelvin: 4800, profile: 'scinetone', title: 'Live Podcast & Sales Stream' },
        { id: 'tplStreetMonochrome', ap: 4, sh: 9, iso: 3, kelvin: 6000, profile: 'standard', title: 'Fine Art Monochrome' }
    ];

    templates.forEach(tpl => {
        const card = document.getElementById(tpl.id);
        if (card) {
            card.addEventListener('click', () => {
                applyPreset(tpl.ap, tpl.sh, tpl.iso, tpl.profile, tpl.kelvin);
                DOM.aiAssistantModal.classList.remove('active');
                playBeepSound();
                alert(`✨ Đã kích hoạt Template Studio: "${tpl.title}"!\nThông số phơi sáng đã được tối ưu hóa tự động.`);
            });
        }
    });
}

// Smart Natural Language Prompt Parser
function parseAiNaturalLanguagePrompt(promptText) {
    const txt = promptText.toLowerCase();
    
    let apIdx = 3; // f/2.8 default
    let shIdx = 8; // 1/250s default
    let isoIdx = 1; // ISO 100 default
    let kelvin = 5500;
    let profile = 'standard';
    let reasoning = [];

    // Analyze Keywords
    if (txt.includes('bài giảng') || txt.includes('chuyên gia') || txt.includes('giảng dạy') || txt.includes('khóa học') || txt.includes('masterclass') || txt.includes('talkshow')) {
        apIdx = 2; // f/2.0 (Xóa mờ phông nền vừa phải)
        shIdx = 6; // 1/60s (Chuẩn quay 30fps)
        isoIdx = 2; // ISO 200 (Sạch noise 100%)
        kelvin = 5000; // Tông màu da tự nhiên
        profile = 'scinetone'; // Tông màu da hồng hào Cinema
        reasoning.push('<b>Khẩu độ f/2.0 & S-Cinetone</b>: Xóa mờ nhẹ phông nền/kệ sách phía sau, tái tạo tông màu da da người hồng hào rạng rỡ, chuẩn phong cách Video Chuyên Gia Masterclass.');
        reasoning.push('<b>Tốc độ 1/60s & AF-C Eye AF</b>: Chuyển động cơ mặt & tay giảng bài mượt mượt 180 độ, tự động lấy nét căng vào mắt giảng viên.');
    } else if (txt.includes('chân dung') || txt.includes('xóa phông') || txt.includes('bokeh') || txt.includes('portrait')) {
        apIdx = 0; // f/1.4
        reasoning.push('<b>Khẩu độ f/1.4</b>: Mở khẩu tối đa tạo hiệu ứng bokeh xóa mờ phông nền studio quyến rũ.');
    } else if (txt.includes('sản phẩm') || txt.includes('món ăn') || txt.includes('thức ăn') || txt.includes('food') || txt.includes('product')) {
        apIdx = 6; // f/8.0
        shIdx = 7; // 1/125s
        reasoning.push('<b>Khẩu độ f/8.0</b>: Khép khẩu tối ưu độ nét rìa (sweet spot), chi tiết sản phẩm rõ nét 100%.');
    } else if (txt.includes('phong cảnh') || txt.includes('hoàng hôn') || txt.includes('bình minh') || txt.includes('landscape')) {
        apIdx = 7; // f/11
        shIdx = 6; // 1/60s
        profile = 'vivid';
        reasoning.push('<b>Khẩu độ f/11 & Profile Vivid</b>: Độ sâu trường ảnh cực rộng cho phong cảnh, màu sắc rực rỡ.');
    }

    if (txt.includes('thể thao') || txt.includes('chuyển động') || txt.includes('xe') || txt.includes('sports') || txt.includes('action')) {
        shIdx = 11; // 1/2000s
        isoIdx = 4; // ISO 800
        profile = 'vivid';
        reasoning.push('<b>Tốc độ màn trập 1/2000s</b>: Khóa băng mọi chuyển động siêu nhanh không bị nhòe vệt.');
    } else if (txt.includes('phơi sáng') || txt.includes('đêm') || txt.includes('sao') || txt.includes('astro') || txt.includes('night')) {
        apIdx = 1; // f/1.8
        shIdx = 1; // 15s
        isoIdx = 6; // ISO 3200
        kelvin = 3800;
        profile = 'slog3';
        reasoning.push('<b>Tốc độ 15s & ISO 3200</b>: Thu gom tối đa photon ánh sáng trong đêm tối, màu lạnh 3800K khử ám vàng.');
    } else if (txt.includes('quay') || txt.includes('phim') || txt.includes('cinematic') || txt.includes('vlog') || txt.includes('video')) {
        shIdx = 6; // 1/60s
        profile = 'scinetone';
        reasoning.push('<b>Chế độ S-Cinetone 24fps</b>: Tuân thủ quy tắc 180 độ shutter angle cho chuyển động mượt mượt điện ảnh.');
    }

    if (txt.includes('ánh sáng yếu') || txt.includes('trong nhà') || txt.includes('tối') || txt.includes('indoor')) {
        if (isoIdx < 3) isoIdx = 3; // ISO 1600
        reasoning.push('<b>ISO 1600+</b>: Nâng độ nhạy sáng cảm biến Full Frame chống rung nhiễu.');
    }

    if (txt.includes('ấm') || txt.includes('nắng')) kelvin = 6500;
    else if (txt.includes('lạnh') || txt.includes('mát')) kelvin = 4000;

    // Apply Parameters
    applyPreset(apIdx, shIdx, isoIdx, profile, kelvin);

    // Display AI Result & Rationale
    const curAperture = PARAM_TABLES.aperture[apIdx].label;
    const curShutter = PARAM_TABLES.shutter[shIdx].label;
    const curIso = PARAM_TABLES.iso[isoIdx];

    DOM.aiResultGrid.innerHTML = `
        <div class="ai-param-box"><span class="ai-param-label">Khẩu độ (f/):</span><span class="ai-param-val">${curAperture}</span></div>
        <div class="ai-param-box"><span class="ai-param-label">Tốc độ màn trập:</span><span class="ai-param-val">${curShutter}</span></div>
        <div class="ai-param-box"><span class="ai-param-label">Độ nhạy ISO:</span><span class="ai-param-val">ISO ${curIso}</span></div>
        <div class="ai-param-box"><span class="ai-param-label">Nhiệt độ Kelvin:</span><span class="ai-param-val">${kelvin}K</span></div>
    `;

    DOM.aiRationaleText.innerHTML = `
        🤖 <b>Phân Tích AI Studio Rationale:</b><br>
        ${reasoning.length > 0 ? reasoning.join('<br>') : 'Đã tự động cân bằng bộ ba phơi sáng tối ưu cho điều kiện ánh sáng chuẩn.'}
    `;

    DOM.aiResultCard.style.display = 'flex';
    playShutterClickSound();
}

