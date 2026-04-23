// 钢琴应用核心逻辑

// 音频上下文
let audioContext = null;

// 音符频率表 (C4到B5)
const NOTE_FREQUENCIES = {
    'C4': 261.63,
    'C#4': 277.18,
    'D4': 293.66,
    'D#4': 311.13,
    'E4': 329.63,
    'F4': 349.23,
    'F#4': 369.99,
    'G4': 392.00,
    'G#4': 415.30,
    'A4': 440.00,
    'A#4': 466.16,
    'B4': 493.88,
    'C5': 523.25,
    'C#5': 554.37,
    'D5': 587.33,
    'D#5': 622.25,
    'E5': 659.25,
    'F5': 698.46,
    'F#5': 739.99,
    'G5': 783.99,
    'G#5': 830.61,
    'A5': 880.00,
    'A#5': 932.33,
    'B5': 987.77
};

// 键盘按键映射
const KEYBOARD_MAP = {
    'a': 'C4',
    'w': 'C#4',
    's': 'D4',
    'e': 'D#4',
    'd': 'E4',
    'f': 'F4',
    'r': 'F#4',
    'g': 'G4',
    't': 'G#4',
    'h': 'A4',
    'y': 'A#4',
    'j': 'B4',
    'k': 'C5',
    'u': 'C#5',
    'l': 'D5',
    'i': 'D#5',
    ';': 'E5',
    '\'': 'F5',
    'o': 'F#5',
    '[': 'G5',
    'p': 'G#5',
    '\\': 'A5'
};

// 琴键配置
const KEYS = [
    { note: 'C4', type: 'white', label: 'a' },
    { note: 'C#4', type: 'black', label: 'w' },
    { note: 'D4', type: 'white', label: 's' },
    { note: 'D#4', type: 'black', label: 'e' },
    { note: 'E4', type: 'white', label: 'd' },
    { note: 'F4', type: 'white', label: 'f' },
    { note: 'F#4', type: 'black', label: 'r' },
    { note: 'G4', type: 'white', label: 'g' },
    { note: 'G#4', type: 'black', label: 't' },
    { note: 'A4', type: 'white', label: 'h' },
    { note: 'A#4', type: 'black', label: 'y' },
    { note: 'B4', type: 'white', label: 'j' },
    { note: 'C5', type: 'white', label: 'k' },
    { note: 'C#5', type: 'black', label: 'u' },
    { note: 'D5', type: 'white', label: 'l' },
    { note: 'D#5', type: 'black', label: 'i' },
    { note: 'E5', type: 'white', label: ';' },
    { note: 'F5', type: 'white', label: '\'' },
    { note: 'F#5', type: 'black', label: 'o' },
    { note: 'G5', type: 'white', label: '[' },
    { note: 'G#5', type: 'black', label: 'p' },
    { note: 'A5', type: 'white', label: '\\' }
];

// 示例谱子：小星星
const TWINKLE_TWINKLE = [
    { note: 'C4', duration: 0.5 },
    { note: 'C4', duration: 0.5 },
    { note: 'G4', duration: 0.5 },
    { note: 'G4', duration: 0.5 },
    { note: 'A4', duration: 0.5 },
    { note: 'A4', duration: 0.5 },
    { note: 'G4', duration: 1.0 },
    { note: 'F4', duration: 0.5 },
    { note: 'F4', duration: 0.5 },
    { note: 'E4', duration: 0.5 },
    { note: 'E4', duration: 0.5 },
    { note: 'D4', duration: 0.5 },
    { note: 'D4', duration: 0.5 },
    { note: 'C4', duration: 1.0 }
];

// 全局变量
let isPlaying = false;
let playInterval = null;
let pianoElement = null;
let playBtn = null;
let stopBtn = null;
let notesElements = null;

// 初始化音频上下文
function initAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

// 播放音符
function playNote(note, duration = 0.5) {
    initAudioContext();
    
    const frequency = NOTE_FREQUENCIES[note];
    if (!frequency) return;
    
    // 创建振荡器
    const oscillator = audioContext.createOscillator();
    // 创建增益节点（控制音量）
    const gainNode = audioContext.createGain();
    
    // 连接节点
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // 设置音色（使用正弦波）
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    
    // 音量包络
    const now = audioContext.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.7, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    // 开始播放
    oscillator.start(now);
    oscillator.stop(now + duration);
    
    // 高亮对应的琴键
    highlightKey(note);
}

// 高亮琴键
function highlightKey(note) {
    const keyElement = document.querySelector(`[data-note="${note}"]`);
    if (keyElement) {
        keyElement.classList.add('active');
        setTimeout(() => {
            keyElement.classList.remove('active');
        }, 300);
    }
}

// 创建钢琴键盘
function createPiano() {
    pianoElement = document.querySelector('.piano');
    
    // 白键宽度和黑键宽度
    const whiteKeyWidth = 60;
    const blackKeyWidth = 40;
    
    // 记录每个白键的位置，用于计算黑键位置
    const whiteKeyPositions = [];
    let whiteKeyPosition = 0;
    
    // 先计算所有白键的位置
    KEYS.forEach(keyConfig => {
        if (keyConfig.type === 'white') {
            whiteKeyPositions.push(whiteKeyPosition);
            whiteKeyPosition += whiteKeyWidth;
        }
    });
    
    // 跟踪已经处理的白键数量
    let whiteKeyCount = 0;
    
    KEYS.forEach((keyConfig, index) => {
        const keyElement = document.createElement('div');
        keyElement.className = `${keyConfig.type}-key`;
        keyElement.setAttribute('data-note', keyConfig.note);
        
        // 添加按键标签
        const labelElement = document.createElement('span');
        labelElement.className = 'key-label';
        labelElement.textContent = keyConfig.label;
        keyElement.appendChild(labelElement);
        
        // 设置位置
        if (keyConfig.type === 'white') {
            // 白键使用默认的flex布局，不需要手动设置位置
            // 记录已经处理的白键数量
            whiteKeyCount++;
        } else {
            // 黑键需要绝对定位
            // 黑键位于前一个白键的右侧
            // 位置 = 前一个白键位置 + 白键宽度 - 黑键宽度/2
            // 使用 whiteKeyCount - 1 来获取前一个白键的索引
            const previousWhiteKeyIndex = whiteKeyCount - 1;
            const blackKeyPosition = whiteKeyPositions[previousWhiteKeyIndex] + whiteKeyWidth - (blackKeyWidth / 2);
            keyElement.style.left = `${blackKeyPosition}px`;
        }
        
        // 鼠标事件
        keyElement.addEventListener('mousedown', () => {
            playNote(keyConfig.note);
        });
        
        keyElement.addEventListener('touchstart', (e) => {
            e.preventDefault();
            playNote(keyConfig.note);
        });
        
        pianoElement.appendChild(keyElement);
    });
}

// 键盘事件处理
function setupKeyboardEvents() {
    document.addEventListener('keydown', (e) => {
        // 防止按键重复
        if (e.repeat) return;
        
        const note = KEYBOARD_MAP[e.key.toLowerCase()];
        if (note) {
            playNote(note);
        }
    });
}

// 播放示例谱子
function playSheetMusic() {
    if (isPlaying) return;
    
    isPlaying = true;
    playBtn.disabled = true;
    stopBtn.disabled = false;
    
    let currentNoteIndex = 0;
    
    function playNextNote() {
        if (!isPlaying || currentNoteIndex >= TWINKLE_TWINKLE.length) {
            stopPlaying();
            return;
        }
        
        const noteData = TWINKLE_TWINKLE[currentNoteIndex];
        
        // 播放音符
        playNote(noteData.note, noteData.duration);
        
        // 高亮谱子中的音符
        if (notesElements && notesElements[currentNoteIndex]) {
            notesElements.forEach(el => el.classList.remove('active'));
            notesElements[currentNoteIndex].classList.add('active');
        }
        
        // 计算下一个音符的播放时间
        const nextNoteTime = noteData.duration * 1000 + 100; // 添加100ms的间隔
        currentNoteIndex++;
        
        playInterval = setTimeout(playNextNote, nextNoteTime);
    }
    
    playNextNote();
}

// 停止播放
function stopPlaying() {
    isPlaying = false;
    playBtn.disabled = false;
    stopBtn.disabled = true;
    
    if (playInterval) {
        clearTimeout(playInterval);
        playInterval = null;
    }
    
    // 移除所有高亮
    if (notesElements) {
        notesElements.forEach(el => el.classList.remove('active'));
    }
}

// 设置教学功能
function setupTeachingSection() {
    playBtn = document.getElementById('playBtn');
    stopBtn = document.getElementById('stopBtn');
    notesElements = document.querySelectorAll('.note');
    
    // 初始状态
    stopBtn.disabled = true;
    
    // 按钮事件
    playBtn.addEventListener('click', () => {
        initAudioContext();
        playSheetMusic();
    });
    
    stopBtn.addEventListener('click', stopPlaying);
    
    // 点击谱子中的音符直接播放
    notesElements.forEach(noteElement => {
        noteElement.addEventListener('click', () => {
            const note = noteElement.getAttribute('data-note');
            if (note) {
                initAudioContext();
                playNote(note);
            }
        });
    });
}

// 初始化应用
function init() {
    createPiano();
    setupKeyboardEvents();
    setupTeachingSection();
    
    // 页面点击时初始化音频上下文（解决浏览器自动播放限制）
    document.addEventListener('click', () => {
        initAudioContext();
    }, { once: true });
    
    console.log('在线钢琴应用已初始化');
}

// 页面加载完成后初始化
window.addEventListener('load', init);

// 导出一些函数供全局使用（方便调试）
window.pianoApp = {
    playNote,
    playSheetMusic,
    stopPlaying
};