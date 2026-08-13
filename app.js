const textInput = document.getElementById('textInput');
const voiceSelect = document.getElementById('voiceSelect');
const rateRange = document.getElementById('rateRange');
const pitchRange = document.getElementById('pitchRange');
const volumeRange = document.getElementById('volumeRange');
const rateValue = document.getElementById('rateValue');
const pitchValue = document.getElementById('pitchValue');
const volumeValue = document.getElementById('volumeValue');
const playBtn = document.getElementById('playBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');
const statusBox = document.getElementById('statusBox');
const statusText = document.getElementById('statusText');
const wordCount = document.getElementById('wordCount');

let voices = [];
let currentUtterance = null;
let isPaused = false;
let isSpeaking = false;

// Initialize
function init() {
    loadVoices();
    if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = loadVoices;
    }
    updateWordCount();
}

// Load available voices
function loadVoices() {
    voices = speechSynthesis.getVoices();
    voiceSelect.innerHTML = '';

    // Filter for English voices and sort by quality
    const englishVoices = voices.filter(v => v.lang.startsWith('en'));
    
    if (englishVoices.length === 0) {
        showStatus('No English voices found. Using default voice.', 'info');
        voices.forEach(v => addVoiceOption(v));
    } else {
        englishVoices.forEach(v => addVoiceOption(v));
    }

    // Prefer Google US English or Microsoft voices
    const preferred = englishVoices.find(v => 
        v.name.includes('Google US English') || 
        v.name.includes('Microsoft David') ||
        v.name.includes('Samantha')
    );
    if (preferred) voiceSelect.value = preferred.name;
}

function addVoiceOption(voice) {
    const option = document.createElement('option');
    option.value = voice.name;
    option.textContent = `${voice.name} (${voice.lang})`;
    voiceSelect.appendChild(option);
}

// Update range displays
rateRange.addEventListener('input', () => rateValue.textContent = rateRange.value + 'x');
pitchRange.addEventListener('input', () => pitchValue.textContent = pitchRange.value);
volumeRange.addEventListener('input', () => volumeValue.textContent = Math.round(volumeRange.value * 100) + '%');

// Word count
textInput.addEventListener('input', updateWordCount);
function updateWordCount() {
    const text = textInput.value.trim();
    const count = text ? text.split(/\s+/).length : 0;
    wordCount.textContent = count + ' word' + (count !== 1 ? 's' : '');
}

// Show status
function showStatus(message, type) {
    statusBox.className = 'status ' + type;
    statusText.textContent = message;
}

function hideStatus() {
    statusBox.className = 'status';
}

// Main speak function
function speak() {
    const text = textInput.value.trim();
    if (!text) {
        showStatus('Please enter some text first!', 'error');
        return;
    }

    // Cancel any ongoing speech
    speechSynthesis.cancel();
    isPaused = false;

    const utterance = new SpeechSynthesisUtterance(text);
    const selectedVoice = voices.find(v => v.name === voiceSelect.value);
    if (selectedVoice) utterance.voice = selectedVoice;

    utterance.rate = parseFloat(rateRange.value);
    utterance.pitch = parseFloat(pitchRange.value);
    utterance.volume = parseFloat(volumeRange.value);

    utterance.onstart = () => {
        isSpeaking = true;
        showStatus('Reading aloud...', 'active');
        playBtn.disabled = true;
        pauseBtn.disabled = false;
        stopBtn.disabled = false;
    };

    utterance.onend = () => {
        isSpeaking = false;
        isPaused = false;
        hideStatus();
        playBtn.disabled = false;
        pauseBtn.disabled = true;
        stopBtn.disabled = true;
        pauseBtn.innerHTML = '<span>⏸</span> Pause';
    };

    utterance.onerror = (e) => {
        if (e.error !== 'canceled' && e.error !== 'interrupted') {
            showStatus('Error: ' + e.error, 'error');
        }
        isSpeaking = false;
        playBtn.disabled = false;
        pauseBtn.disabled = true;
        stopBtn.disabled = true;
    };

    utterance.onpause = () => {
        showStatus('Paused', 'info');
    };

    utterance.onresume = () => {
        showStatus('Reading aloud...', 'active');
    };

    currentUtterance = utterance;
    speechSynthesis.speak(utterance);
}

// Pause/Resume
function pauseSpeech() {
    if (!isSpeaking) return;

    if (isPaused) {
        speechSynthesis.resume();
        isPaused = false;
        pauseBtn.innerHTML = '<span>⏸</span> Pause';
    } else {
        speechSynthesis.pause();
        isPaused = true;
        pauseBtn.innerHTML = '<span>▶</span> Resume';
    }
}

// Stop
function stopSpeech() {
    speechSynthesis.cancel();
    isSpeaking = false;
    isPaused = false;
    hideStatus();
    playBtn.disabled = false;
    pauseBtn.disabled = true;
    stopBtn.disabled = true;
    pauseBtn.innerHTML = '<span>⏸</span> Pause';
}

// Clear text
function clearText() {
    if (confirm('Are you sure you want to clear all text?')) {
        textInput.value = '';
        updateWordCount();
        stopSpeech();
    }
}

// Handle page unload
window.addEventListener('beforeunload', () => {
    if (isSpeaking) speechSynthesis.cancel();
});

// Chrome bug fix: keep speech alive
setInterval(() => {
    if (isSpeaking && !isPaused && speechSynthesis.paused) {
        speechSynthesis.resume();
    }
}, 5000);

init();

