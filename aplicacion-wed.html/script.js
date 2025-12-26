
const AZURE_CONFIG = {
    endpoint: 'https://standards0saec-prediction.cognitiveservices.azure.com/customvision/v3.0/Prediction/9b2f25ed-eb27-40e9-9716-17badae5f09a/classify/iterations/Iteration2/image',
    predictionKey: '3MLPuQYeb84sRQhQOGnGLAvCDpsjLY1ohjg0quyTvzy6bu6TjLEKJQQJ99BLACYeBjFXJ3w3AAAIACOG5PMO'
};


const elements = {
   
    tabButtons: document.querySelectorAll('.tab-btn'),
    tabContents: document.querySelectorAll('.tab-content'),
    
    
    uploadArea: document.getElementById('uploadArea'),
    fileInput: document.getElementById('fileInput'),

    urlInput: document.getElementById('urlInput'),
    loadUrlBtn: document.getElementById('loadUrlBtn'),
    

    previewContainer: document.getElementById('previewContainer'),
    previewImage: document.getElementById('previewImage'),
    removeBtn: document.getElementById('removeBtn'),
 
    analyzeBtn: document.getElementById('analyzeBtn'),
    
   
    resultsPlaceholder: document.getElementById('resultsPlaceholder'),
    loadingContainer: document.getElementById('loadingContainer'),
    resultsContainer: document.getElementById('resultsContainer'),
    predictionsGrid: document.getElementById('predictionsGrid'),
    errorContainer: document.getElementById('errorContainer'),
    errorMessage: document.getElementById('errorMessage')
};


let currentImageFile = null;
let currentImageUrl = null;


document.addEventListener('DOMContentLoaded', () => {
    initializeTabs();
    initializeFileUpload();
    initializeUrlUpload();
    initializeAnalysis();
});

function initializeTabs() {
    elements.tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabName = button.getAttribute('data-tab');
            switchTab(tabName);
        });
    });
}

function switchTab(tabName) {
   
    elements.tabButtons.forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-tab') === tabName) {
            btn.classList.add('active');
        }
    });
    
 
    elements.tabContents.forEach(content => {
        content.classList.remove('active');
        if (content.id === `${tabName}-tab`) {
            content.classList.add('active');
        }
    });
  
    resetUpload();
}


function initializeFileUpload() {
    
    elements.uploadArea.addEventListener('click', () => {
        elements.fileInput.click();
    });
    
 
    elements.fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleFileSelect(file);
        }
    });
    

    elements.uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.uploadArea.classList.add('dragover');
    });
    
    elements.uploadArea.addEventListener('dragleave', () => {
        elements.uploadArea.classList.remove('dragover');
    });
    
    elements.uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.uploadArea.classList.remove('dragover');
        
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            handleFileSelect(file);
        } else {
            showError('Por favor, arrastra una imagen válida (JPG, PNG, GIF)');
        }
    });
    
    
    elements.removeBtn.addEventListener('click', resetUpload);
}

function handleFileSelect(file) {
    
    if (file.size > 5 * 1024 * 1024) {
        showError('La imagen es demasiado grande. Tamaño máximo: 5MB');
        return;
    }
    
 
    if (!file.type.startsWith('image/')) {
        showError('Por favor, selecciona una imagen válida');
        return;
    }
    
    currentImageFile = file;
    currentImageUrl = null;
    
    
    const reader = new FileReader();
    reader.onload = (e) => {
        showPreview(e.target.result);
    };
    reader.readAsDataURL(file);
}


function initializeUrlUpload() {
    const clearUrlBtn = document.getElementById('clearUrlBtn');
    
   
    elements.loadUrlBtn.addEventListener('click', handleUrlLoad);
   
    elements.urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleUrlLoad();
        }
    });

    elements.urlInput.addEventListener('input', (e) => {
        if (e.target.value.trim().length > 0) {
            clearUrlBtn.style.display = 'flex';
        } else {
            clearUrlBtn.style.display = 'none';
        }
    });
    
    clearUrlBtn.addEventListener('click', () => {
        elements.urlInput.value = '';
        clearUrlBtn.style.display = 'none';
        elements.urlInput.focus();
    });
}

async function handleUrlLoad() {
    const url = elements.urlInput.value.trim();
    
    if (!url) {
        showError('Por favor, ingresa una URL válida');
        return;
    }
    
  
    try {
        new URL(url);
    } catch {
        showError('URL no válida. Asegúrate de incluir http:// o https://');
        return;
    }
    

    elements.loadUrlBtn.textContent = 'Cargando...';
    elements.loadUrlBtn.disabled = true;
    
    try {
     
        const response = await fetch(url);
        const blob = await response.blob();
        
        
        if (!blob.type.startsWith('image/')) {
            throw new Error('La URL no apunta a una imagen válida');
        }
        
        
        const file = new File([blob], 'image.jpg', { type: blob.type });
        currentImageFile = file;
        currentImageUrl = url;
        
     
        showPreview(url);
        
    } catch (error) {
        showError('Error al cargar la imagen desde la URL: ' + error.message);
    } finally {
        elements.loadUrlBtn.textContent = 'Cargar imagen';
        elements.loadUrlBtn.disabled = false;
    }
}


function showPreview(imageSrc) {
    elements.previewImage.src = imageSrc;
    elements.previewContainer.classList.add('active');
    elements.analyzeBtn.disabled = false;
    
   
    hideAllResults();
    elements.resultsPlaceholder.classList.remove('hidden');
}

function resetUpload() {
    currentImageFile = null;
    currentImageUrl = null;
    elements.fileInput.value = '';
    elements.urlInput.value = '';
    elements.previewContainer.classList.remove('active');
    elements.analyzeBtn.disabled = true;
    hideAllResults();
    elements.resultsPlaceholder.classList.remove('hidden');
}

function initializeAnalysis() {
    elements.analyzeBtn.addEventListener('click', analyzeImage);
}

async function analyzeImage() {
    if (!currentImageFile) {
        showError('Por favor, selecciona una imagen primero');
        return;
    }
    
   
    showLoading();
    
    try {
    
        const imageData = await currentImageFile.arrayBuffer();
        
       
        const response = await fetch(AZURE_CONFIG.endpoint, {
            method: 'POST',
            headers: {
                'Prediction-Key': AZURE_CONFIG.predictionKey,
                'Content-Type': 'application/octet-stream'
            },
            body: imageData
        });
        
        if (!response.ok) {
            throw new Error(`Error del servidor: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        
        
        displayResults(data);
        
    } catch (error) {
        console.error('Error al analizar la imagen:', error);
        showError('Error al analizar la imagen: ' + error.message);
    }
}


function displayResults(data) {
    
    if (!data.predictions || data.predictions.length === 0) {
        showError('No se pudo identificar ninguna raza de perro en la imagen');
        return;
    }
    
    
    const predictions = data.predictions.sort((a, b) => b.probability - a.probability);
    
    
    elements.predictionsGrid.innerHTML = '';
    
    
    predictions.forEach((prediction, index) => {
        const card = createPredictionCard(prediction, index);
        elements.predictionsGrid.appendChild(card);
    });
    
    
    hideAllResults();
    elements.resultsContainer.classList.add('active');
    
    
    setTimeout(() => {
        animateProgressBars();
    }, 100);
}

function createPredictionCard(prediction, index) {
    const percentage = (prediction.probability * 100).toFixed(1);
    
    const card = document.createElement('div');
    card.className = 'prediction-card';
    card.style.animationDelay = `${index * 0.1}s`;
    
    card.innerHTML = `
        <div class="prediction-header">
            <h3 class="prediction-name">${formatBreedName(prediction.tagName)}</h3>
            <span class="prediction-percentage">${percentage}%</span>
        </div>
        <div class="progress-bar-container">
            <div class="progress-bar" data-percentage="${percentage}" style="width: 0%"></div>
        </div>
    `;
    
    return card;
}

function formatBreedName(tagName) {
    let words = tagName.split(/[-_]/);
    
    if (words.length === 1) {
        words = tagName.split(/(?=[A-Z])/);
    }
    
    return words
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
}

function animateProgressBars() {
    const bars = document.querySelectorAll('.progress-bar');
    bars.forEach((bar, index) => {
        const percentage = bar.getAttribute('data-percentage');
        setTimeout(() => {
            bar.style.width = `${percentage}%`;
        }, index * 100);
    });
}

function showLoading() {
    hideAllResults();
    elements.loadingContainer.classList.add('active');
}

function showError(message) {
    hideAllResults();
    elements.errorMessage.textContent = message;
    elements.errorContainer.classList.add('active');
}

function hideAllResults() {
    elements.resultsPlaceholder.classList.add('hidden');
    elements.loadingContainer.classList.remove('active');
    elements.resultsContainer.classList.remove('active');
    elements.errorContainer.classList.remove('active');
}

window.resetApp = function() {
    resetUpload();
};


window.addEventListener('error', (e) => {
    console.error('Error global:', e.error);
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Promise rechazada:', e.reason);
});

console.log('%c🐕 DogVision AI inicializado correctamente', 
    'color: #2563eb; font-size: 16px; font-weight: bold;');
console.log('%cPowered by Azure Custom Vision', 
    'color: #64748b; font-size: 12px;');