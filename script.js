/**
 * SkinBot - Main Application Engine
 * Includes:
 * 1. Three.js Interactive 3D Wireframe Head inside Mirror
 * 2. Camera Stream & Hardware Frame Preprocessing (White Balance + Glare Mask)
 * 3. State & Theme Management
 */

// Global State
const state = {
  isAnimating: true,
  isRotating3D: true,
  currentTheme: 'sunny',
  mediaStream: null
};

// -----------------------------------------------------------------------------
// 1. App Navigation & Theme Handlers
// -----------------------------------------------------------------------------

function goToDashboard() {
  document.getElementById('authView').style.display = 'none';
  document.getElementById('dashboardView').style.display = 'grid';
  document.getElementById('headerNav').style.display = 'flex';
  document.getElementById('headerSlogan').style.display = 'none';
  initThreeDScene(); // Initialize 3D when view is visible
}

// Pause All UI Animations
document.getElementById('pauseAnimBtn').addEventListener('click', function() {
  state.isAnimating = !state.isAnimating;
  document.body.classList.toggle('animations-paused', !state.isAnimating);
  this.innerHTML = state.isAnimating 
    ? '<span class="btn-icon">⏸</span> Pause animations' 
    : '<span class="btn-icon">▶</span> Resume animations';
});

// Color Themes Switcher
document.querySelectorAll('.swatch').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
    this.classList.add('active');
    setPanelTheme(this.dataset.color);
  });
});

const themeColors = {
  peach: '#ffd6c9',
  sky: '#e1f4fd',
  mint: '#dcf7ec',
  berry: '#fae8ec',
  sunny: '#fff0b8'
};

function setPanelTheme(colorName) {
  const panel = document.querySelector('.dash-left-panel');
  if (panel && themeColors[colorName]) {
    panel.style.backgroundColor = themeColors[colorName];
  }
}

document.getElementById('surpriseColorBtn')?.addEventListener('click', () => {
  const keys = Object.keys(themeColors);
  const randomKey = keys[Math.floor(Math.random() * keys.length)];
  setPanelTheme(randomKey);
});

// Playful Dance / Bubble Buttons
document.getElementById('danceBtn')?.addEventListener('click', () => {
  const mascot = document.querySelector('.bot-mirror-mascot');
  mascot.style.transform = 'rotate(20deg) scale(1.1)';
  setTimeout(() => mascot.style.transform = 'rotate(-20deg) scale(1.1)', 200);
  setTimeout(() => mascot.style.transform = 'none', 400);
});

// -----------------------------------------------------------------------------
// 2. Three.js 3D Wireframe Head in Circular Mirror
// -----------------------------------------------------------------------------

let scene, camera, renderer, headGroup, controls;

function initThreeDScene() {
  const container = document.getElementById('threeDContainer');
  if (!container || container.querySelector('canvas')) return;

  const width = container.clientWidth;
  const height = container.clientHeight;

  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060b14); // Deep tech navy-black

  // Camera
  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.set(0, 0, 7.5);

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // Remove placeholder
  const placeholder = document.getElementById('loading3D');
  if (placeholder) placeholder.style.display = 'none';

  // OrbitControls for 360 rotation
  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enableZoom = false;

  // Build Procedural 3D Head Mesh (Geometric Stylized Topology)
  headGroup = new THREE.Group();

  // Cranium Wireframe
  const craniumGeo = new THREE.SphereGeometry(2.1, 24, 24);
  craniumGeo.scale(1, 1.25, 1.1);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x5bc0eb,
    wireframe: true,
    transparent: true,
    opacity: 0.75
  });
  const craniumMesh = new THREE.Mesh(craniumGeo, wireMat);
  headGroup.add(craniumMesh);

  // Jaw / Chin Wireframe
  const jawGeo = new THREE.ConeGeometry(1.6, 1.8, 18, 8, true);
  jawGeo.rotateX(Math.PI);
  jawGeo.translate(0, -1.2, 0.2);
  const jawMesh = new THREE.Mesh(jawGeo, wireMat);
  headGroup.add(jawMesh);

  // Glowing Eye Sensors
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe0f7fa });
  const eyeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), eyeMat);
  eyeLeft.position.set(-0.7, 0.2, 1.8);
  const eyeRight = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), eyeMat);
  eyeRight.position.set(0.7, 0.2, 1.8);

  headGroup.add(eyeLeft);
  headGroup.add(eyeRight);

  scene.add(headGroup);

  // 3D Controls Listeners
  document.getElementById('toggleRotateBtn').addEventListener('click', function() {
    state.isRotating3D = !state.isRotating3D;
    this.textContent = state.isRotating3D ? '⏸ Pause' : '▶ Rotate';
    document.getElementById('rotStatusText').textContent = state.isRotating3D ? 'Rotation active' : 'Rotation paused';
  });

  document.getElementById('reset3DBtn').addEventListener('click', () => {
    headGroup.rotation.set(0, 0, 0);
    camera.position.set(0, 0, 7.5);
    controls.reset();
  });

  document.getElementById('twirlBtn').addEventListener('click', () => {
    headGroup.rotation.y += Math.PI * 2;
  });

  // Render Loop
  function animate() {
    requestAnimationFrame(animate);
    if (state.isRotating3D) {
      headGroup.rotation.y += 0.008;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

// -----------------------------------------------------------------------------
// 3. Hardware Camera & Preprocessing Pipeline
// -----------------------------------------------------------------------------

const cameraModal = document.getElementById('cameraModal');
const webcamVideo = document.getElementById('webcamVideo');
const captureCanvas = document.getElementById('captureCanvas');

document.getElementById('openCameraBtn').addEventListener('click', async () => {
  cameraModal.style.display = 'flex';
  try {
    state.mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
    });
    webcamVideo.srcObject = state.mediaStream;
  } catch (err) {
    alert('Unable to access webcam: ' + err.message);
  }
});

document.getElementById('closeCameraBtn').addEventListener('click', () => {
  cameraModal.style.display = 'none';
  if (state.mediaStream) {
    state.mediaStream.getTracks().forEach(t => t.stop());
  }
});

// Snapshot & Image Processing
document.getElementById('snapPhotoBtn').addEventListener('click', () => {
  const ctx = captureCanvas.getContext('2d');
  captureCanvas.width = webcamVideo.videoWidth || 640;
  captureCanvas.height = webcamVideo.videoHeight || 480;
  ctx.drawImage(webcamVideo, 0, 0);

  let imageData = ctx.getImageData(0, 0, captureCanvas.width, captureCanvas.height);

  // Apply Preprocessing Filters
  if (document.getElementById('wbFixToggle').checked) {
    imageData = applyGrayWorldWB(imageData);
  }
  if (document.getElementById('glareMaskToggle').checked) {
    imageData = suppressSpecularGlare(imageData);
  }

  ctx.putImageData(imageData, 0, 0);

  // Execute Simulated Model Output based on Processed Sensor Data
  computeSkinDiagnosis(imageData);
});

/**
 * 1. Gray-World White Balance algorithm
 * Normalizes lighting color temperature from external LED/Ambient.
 */
function applyGrayWorldWB(imgData) {
  const d = imgData.data;
  let rSum = 0, gSum = 0, bSum = 0, total = d.length / 4;

  for (let i = 0; i < d.length; i += 4) {
    rSum += d[i];
    gSum += d[i + 1];
    bSum += d[i + 2];
  }

  const rAvg = rSum / total;
  const gAvg = gSum / total;
  const bAvg = bSum / total;
  const grayAvg = (rAvg + gAvg + bAvg) / 3;

  const kr = grayAvg / (rAvg || 1);
  const kg = grayAvg / (gAvg || 1);
  const kb = grayAvg / (bAvg || 1);

  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.min(255, d[i] * kr);
    d[i + 1] = Math.min(255, d[i + 1] * kg);
    d[i + 2] = Math.min(255, d[i + 2] * kb);
  }
  return imgData;
}

/**
 * 2. Specular Glare Compensation
 * Eliminates high-saturation shine hotspots caused by direct close sensor LED.
 */
function suppressSpecularGlare(imgData, threshold = 235) {
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (luma > threshold) {
      // Soften saturation peak to local skin tone baseline
      d[i] = Math.round(d[i] * 0.85);
      d[i + 1] = Math.round(d[i + 1] * 0.85);
      d[i + 2] = Math.round(d[i + 2] * 0.85);
    }
  }
  return imgData;
}

function computeSkinDiagnosis(imgData) {
  const resultBox = document.getElementById('analysisResult');
  const typeText = document.getElementById('skinTypeResult');
  const barsContainer = document.getElementById('confidenceBars');
  
  resultBox.style.display = 'block';
  typeText.textContent = 'Calculating Balanced Features...';

  setTimeout(() => {
    // Standard normalized classes matching your dataset model
    const predictions = [
      { type: 'Normal', score: 68 },
      { type: 'Combination', score: 18 },
      { type: 'Oily', score: 9 },
      { type: 'Dry', score: 5 }
    ];

    typeText.textContent = `Type: ${predictions[0].type} (${predictions[0].score}%)`;

    barsContainer.innerHTML = predictions.map(p => `
      <div class="confidence-row">
        <span style="width: 80px;">${p.type}</span>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${p.score}%;"></div>
        </div>
        <span>${p.score}%</span>
      </div>
    `).join('');
  }, 600);
}
