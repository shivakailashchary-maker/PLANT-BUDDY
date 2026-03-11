// DOM Elements
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('imgInp');
const analyzeBtn = document.getElementById('analyzeBtn');
const loading = document.getElementById('loading');
const imagePreview = document.getElementById('imagePreview');
const resultsCard = document.getElementById('resultsCard');
const plantStatus = document.getElementById('plantStatus');
const diseaseName = document.getElementById('diseaseName');
const confidenceBar = document.getElementById('confidenceBar');
const confidenceValue = document.getElementById('confidenceValue');
const healthBar = document.getElementById('healthBar');
const healthScore = document.getElementById('healthScore');
const recommendationsList = document.getElementById('recommendationsList');
const analysisDetails = document.getElementById('analysisDetails');
const detailsContent = document.getElementById('detailsContent');

// File handling
let selectedFile = null;

// Upload area event listeners
uploadArea.addEventListener('click', () => fileInput.click());

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFileSelect(files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
    }
});

function handleFileSelect(file) {
    if (!file.type.startsWith('image/')) {
        showError('Please select a valid image file.');
        return;
    }

    selectedFile = file;
    analyzeBtn.disabled = false;

    // Show image preview
    const reader = new FileReader();
    reader.onload = (e) => {
        imagePreview.src = e.target.result;
        imagePreview.style.display = 'block';
    };
    reader.readAsDataURL(file);

    // Update upload area text
    uploadArea.innerHTML = `
        <i class="fas fa-check-circle text-success"></i>
        <h4 class="text-success">${file.name}</h4>
        <p class="text-white-50">Click "Analyze Plant" to get results</p>
    `;
}

function showError(message) {
    // Create a temporary error message
    const errorDiv = document.createElement('div');
    errorDiv.className = 'alert alert-danger alert-dismissible fade show position-fixed';
    errorDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-triangle me-2"></i>${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(errorDiv);

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.remove();
        }
    }, 5000);
}

async function submit() {
    if (!selectedFile) {
        showError('Please select an image first.');
        return;
    }

    // Show loading state
    loading.style.display = 'block';
    analyzeBtn.disabled = true;
    resultsCard.style.display = 'none';

    const data = new FormData();
    data.append("image", selectedFile);

    try {
        const res = await fetch("http://127.0.0.1:5000/predict", {
            method: "POST",
            body: data,
        });

        if (!res.ok) {
            throw new Error(`Server error: ${res.status}`);
        }

        const resData = await res.json();
        displayResults(resData);

    } catch (err) {
        console.error('Error:', err);
        showError(`Analysis failed: ${err.message}`);
    } finally {
        loading.style.display = 'none';
        analyzeBtn.disabled = false;
    }
}

function displayResults(data) {
    // Update plant status
    const isHealthy = data.diseaseName === 'Healthy' || !data.diseaseName;
    plantStatus.textContent = isHealthy ? 'Healthy' : 'Diseased';
    plantStatus.className = `status-badge ${isHealthy ? 'status-healthy' : 'status-diseased'}`;

    // Update disease name
    diseaseName.textContent = data.diseaseName || 'None detected';

    // Update confidence
    const confidence = data.confidence || 0;
    confidenceBar.style.width = `${confidence}%`;
    confidenceValue.textContent = `${confidence}%`;

    // Update health score
    const health = data.healthScore || 0;
    healthScore.textContent = `${health}%`;

    // Health bar color based on score
    let healthColor = '#dc3545'; // red
    if (health >= 70) healthColor = '#28a745'; // green
    else if (health >= 50) healthColor = '#ffc107'; // yellow
    else if (health >= 30) healthColor = '#fd7e14'; // orange

    healthBar.style.width = `${health}%`;
    healthBar.style.backgroundColor = healthColor;

    // Update recommendations
    recommendationsList.innerHTML = '';
    if (data.recommendations && data.recommendations.length > 0) {
        data.recommendations.forEach(rec => {
            const li = document.createElement('li');
            li.innerHTML = `<i class="fas fa-check-circle"></i>${rec}`;
            recommendationsList.appendChild(li);
        });
    } else {
        const li = document.createElement('li');
        li.innerHTML = `<i class="fas fa-info-circle"></i>No specific recommendations available.`;
        recommendationsList.appendChild(li);
    }

    // Show analysis details if available
    if (data.analysisDetails) {
        detailsContent.textContent = data.analysisDetails;
        analysisDetails.style.display = 'block';
    } else {
        analysisDetails.style.display = 'none';
    }

    // Show results card
    resultsCard.style.display = 'block';

    // Scroll to results
    resultsCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Make submit function globally available
window.submit = submit;
