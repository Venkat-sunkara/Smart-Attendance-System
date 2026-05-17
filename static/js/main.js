document.addEventListener('DOMContentLoaded', () => {
    // --- Navigation & UI ---
    const navDashboard = document.getElementById('nav-dashboard');
    const navRegister = document.getElementById('nav-register');
    const dashboardView = document.getElementById('dashboard-view');
    const registerView = document.getElementById('register-view');
    const pageTitle = document.getElementById('page-title');
    const currentDateEl = document.getElementById('current-date');

    // Set Date
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);

    navDashboard.addEventListener('click', (e) => {
        e.preventDefault();
        navDashboard.parentElement.classList.add('active');
        navRegister.parentElement.classList.remove('active');
        dashboardView.classList.add('active');
        registerView.classList.remove('active');
        pageTitle.textContent = 'Dashboard';
        
        // Stop registration camera if running
        stopCamera(regVideoElement);
    });

    navRegister.addEventListener('click', (e) => {
        e.preventDefault();
        navRegister.parentElement.classList.add('active');
        navDashboard.parentElement.classList.remove('active');
        registerView.classList.add('active');
        dashboardView.classList.remove('active');
        pageTitle.textContent = 'Register Student';
        
        // Stop main camera and auto-attendance if running
        stopCamera(videoElement);
        if (isRecognizing) toggleRecognition();
        
        // Start registration camera
        startCamera(regVideoElement);
    });

    function showToast(message, isError = false) {
        const toast = document.getElementById('toast');
        const icon = toast.querySelector('i');
        toast.querySelector('span').textContent = message;
        
        if (isError) {
            toast.style.background = 'var(--danger)';
            icon.className = 'fa-solid fa-circle-exclamation';
        } else {
            toast.style.background = 'var(--success)';
            icon.className = 'fa-solid fa-circle-check';
        }
        
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // --- Camera Utility ---
    let mainStream = null;
    let regStream = null;

    async function startCamera(videoElement) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
            videoElement.srcObject = stream;
            if (videoElement.id === 'videoElement') {
                mainStream = stream;
                document.getElementById('toggle-recognition').disabled = false;
            } else {
                regStream = stream;
            }
        } catch (err) {
            console.error("Error accessing camera:", err);
            showToast("Could not access camera. Please allow permissions.", true);
        }
    }

    function stopCamera(videoElement) {
        const stream = videoElement.srcObject;
        if (stream) {
            const tracks = stream.getTracks();
            tracks.forEach(track => track.stop());
            videoElement.srcObject = null;
        }
        if (videoElement.id === 'videoElement') {
            mainStream = null;
            document.getElementById('toggle-recognition').disabled = true;
        } else {
            regStream = null;
        }
    }

    // --- Dashboard / Recognition ---
    const videoElement = document.getElementById('videoElement');
    const processedFrame = document.getElementById('processedFrame');
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    const toggleCameraBtn = document.getElementById('toggle-camera');
    const toggleRecognitionBtn = document.getElementById('toggle-recognition');
    
    let isCameraRunning = false;
    let isRecognizing = false;
    let recognitionInterval = null;

    toggleCameraBtn.addEventListener('click', () => {
        if (!isCameraRunning) {
            startCamera(videoElement);
            toggleCameraBtn.innerHTML = '<i class="fa-solid fa-video-slash"></i> Stop Camera';
            toggleCameraBtn.classList.replace('btn-primary', 'btn-secondary');
            videoElement.style.display = 'block';
            processedFrame.style.display = 'none';
        } else {
            stopCamera(videoElement);
            if (isRecognizing) toggleRecognition();
            toggleCameraBtn.innerHTML = '<i class="fa-solid fa-video"></i> Start Camera';
            toggleCameraBtn.classList.replace('btn-secondary', 'btn-primary');
            videoElement.style.display = 'block';
            processedFrame.style.display = 'none';
        }
        isCameraRunning = !isCameraRunning;
    });

    function toggleRecognition() {
        isRecognizing = !isRecognizing;
        const indicator = document.querySelector('.status-indicator');
        
        if (isRecognizing) {
            toggleRecognitionBtn.innerHTML = '<i class="fa-solid fa-stop"></i> Stop Auto-Attendance';
            toggleRecognitionBtn.classList.replace('btn-secondary', 'btn-primary');
            indicator.classList.add('live');
            
            // Setup canvas
            canvas.width = videoElement.videoWidth;
            canvas.height = videoElement.videoHeight;
            
            videoElement.style.display = 'none';
            processedFrame.style.display = 'block';
            
            recognitionInterval = setInterval(processFrame, 1000); // 1 FPS to save backend processing
        } else {
            toggleRecognitionBtn.innerHTML = '<i class="fa-solid fa-bolt"></i> Start Auto-Attendance';
            toggleRecognitionBtn.classList.replace('btn-primary', 'btn-secondary');
            indicator.classList.remove('live');
            
            clearInterval(recognitionInterval);
            videoElement.style.display = 'block';
            processedFrame.style.display = 'none';
        }
    }

    toggleRecognitionBtn.addEventListener('click', toggleRecognition);

    async function processFrame() {
        if (!videoElement.videoWidth) return;
        
        ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        
        try {
            const res = await fetch('/api/recognize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ image: imageData })
            });
            
            const data = await res.json();
            if (data.success) {
                // Update image with bounding boxes
                processedFrame.src = data.frame;
                
                if (data.newly_marked && data.newly_marked.length > 0) {
                    showToast(`Attendance marked for: ${data.newly_marked.join(', ')}`);
                    fetchStats(); // Update table
                }
            }
        } catch (err) {
            console.error("Error recognizing face:", err);
        }
    }

    // --- Statistics ---
    async function fetchStats() {
        try {
            const res = await fetch('/api/stats');
            const data = await res.json();
            
            document.getElementById('total-registered').textContent = data.total_registered;
            document.getElementById('total-present').textContent = data.total_present;
            
            const tbody = document.getElementById('attendance-tbody');
            tbody.innerHTML = '';
            
            data.recent_logs.forEach(log => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${log.Name}</td>
                    <td>${log.Time}</td>
                    <td><span class="status-badge">${log.Status}</span></td>
                `;
                tbody.appendChild(tr);
            });
        } catch (err) {
            console.error("Error fetching stats:", err);
        }
    }

    // Fetch initially and then every 5 seconds
    fetchStats();
    setInterval(fetchStats, 5000);

    // --- Registration ---
    const regVideoElement = document.getElementById('regVideoElement');
    const regCanvas = document.getElementById('regCanvas');
    const regCtx = regCanvas.getContext('2d');
    const startCaptureBtn = document.getElementById('start-capture-btn');
    const submitRegBtn = document.getElementById('submit-registration-btn');
    const captureCountEl = document.getElementById('capture-count');
    const captureProgressEl = document.getElementById('capture-progress');
    const studentNameInput = document.getElementById('student-name');
    
    let capturedImages = [];
    let isCapturing = false;

    startCaptureBtn.addEventListener('click', async () => {
        const name = studentNameInput.value.trim();
        if (!name) {
            showToast("Please enter a name first", true);
            return;
        }

        if (!regStream) {
            showToast("Camera not ready", true);
            return;
        }

        isCapturing = true;
        startCaptureBtn.disabled = true;
        capturedImages = [];
        updateCaptureProgress(0);
        
        regCanvas.width = regVideoElement.videoWidth;
        regCanvas.height = regVideoElement.videoHeight;

        // Capture 5 frames over a short period
        let count = 0;
        const captureInterval = setInterval(() => {
            regCtx.drawImage(regVideoElement, 0, 0, regCanvas.width, regCanvas.height);
            capturedImages.push(regCanvas.toDataURL('image/jpeg', 0.9));
            count++;
            
            updateCaptureProgress(count);
            
            if (count >= 5) {
                clearInterval(captureInterval);
                isCapturing = false;
                startCaptureBtn.disabled = false;
                submitRegBtn.disabled = false;
                showToast("Images captured successfully!");
            }
        }, 500); // capture a frame every 500ms
    });

    function updateCaptureProgress(count) {
        captureCountEl.textContent = count;
        captureProgressEl.style.width = `${(count / 5) * 100}%`;
    }

    submitRegBtn.addEventListener('click', async () => {
        const name = studentNameInput.value.trim();
        
        submitRegBtn.disabled = true;
        submitRegBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Training...';
        
        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name, images: capturedImages })
            });
            
            const data = await res.json();
            
            if (data.success) {
                showToast(data.message);
                // Reset form
                studentNameInput.value = '';
                capturedImages = [];
                updateCaptureProgress(0);
                submitRegBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save & Train Model';
                fetchStats(); // Update registered count
            } else {
                showToast(data.message, true);
                submitRegBtn.disabled = false;
                submitRegBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save & Train Model';
            }
        } catch (err) {
            console.error("Error registering user:", err);
            showToast("An error occurred during registration", true);
            submitRegBtn.disabled = false;
            submitRegBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Save & Train Model';
        }
    });
});
