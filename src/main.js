/**
 * Main game logic for the VR Classroom Quiz Experience.
 */

// Sound Synthesizer using Web Audio API
const Synth = {
  ctx: null,
  enabled: true,

  init() {
    // AudioContext will be initialized on first user interaction (browser policy)
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  },

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  },

  playTick() {
    if (!this.enabled) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.05);
    
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  },

  playChime() {
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    
    const playNote = (freq, delay, duration) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);
      
      gain.gain.setValueAtTime(0, now + delay);
      gain.gain.linearRampToValueAtTime(0.1, now + delay + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
      
      osc.start(now + delay);
      osc.stop(now + delay + duration);
    };

    playNote(523.25, 0, 0.4); // C5
    playNote(659.25, 0.08, 0.4); // E5
    playNote(783.99, 0.16, 0.4); // G5
    playNote(1046.50, 0.24, 0.6); // C6
  },

  playCorrect() {
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc1.type = 'sine';
    osc2.type = 'triangle';
    
    osc1.frequency.setValueAtTime(659.25, now); // E5
    osc1.frequency.setValueAtTime(880, now + 0.1); // A5
    
    osc2.frequency.setValueAtTime(1318.5, now); // E6
    osc2.frequency.setValueAtTime(1760, now + 0.1); // A6
    
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    
    osc1.start();
    osc2.start();
    osc1.stop(now + 0.4);
    osc2.stop(now + 0.4);
  },

  playIncorrect() {
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now); // A3
    osc.frequency.linearRampToValueAtTime(110, now + 0.3); // A2
    
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    
    osc.start();
    osc.stop(now + 0.4);
  },

  playHover() {
    if (!this.enabled) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(0.02, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }
};

// Quiz Question Data (supports English & Indonesian input aliases)
const QUIZ_DATA = {
  ai: {
    title: "AI & Robotics",
    questions: [
      {
        q: "Pertanyaan 1:\nApa singkatan dari istilah AI dalam bahasa Inggris?",
        placeholder: "Tulis singkatan...",
        answers: ["artificial intelligence", "artificial intelligence."],
        hint: "Kecerdasan Buatan dalam bahasa Inggris."
      },
      {
        q: "Pertanyaan 2:\nApa nama pengujian terkenal untuk menentukan apakah komputer memiliki kecerdasan setara manusia?",
        placeholder: "Nama tes...",
        answers: ["turing", "turing test", "tes turing"],
        hint: "Dinamai dari matematikawan Alan Turing."
      },
      {
        q: "Pertanyaan 3:\nArsitektur neural network apa yang menjadi dasar bagi model bahasa besar seperti GPT?",
        placeholder: "Nama arsitektur...",
        answers: ["transformer", "transformers"],
        hint: "Diperkenalkan oleh Google dalam paper 'Attention Is All You Need'."
      }
    ]
  },
  space: {
    title: "Space & Universe",
    questions: [
      {
        q: "Pertanyaan 1:\nApa nama planet yang paling dekat dengan Matahari di tata surya kita?",
        placeholder: "Nama planet...",
        answers: ["merkurius", "mercury"],
        hint: "Planet kecil berbatu dengan suhu ekstrem."
      },
      {
        q: "Pertanyaan 2:\nGaya fisika apa yang membuat planet-planet tetap mengorbit mengelilingi Matahari?",
        placeholder: "Gaya...",
        answers: ["gravitasi", "gaya gravitasi", "gravity"],
        hint: "Gaya tarik-menarik antara benda bermassa."
      },
      {
        q: "Pertanyaan 3:\nApa nama galaksi tempat tata surya bumi kita berada?",
        placeholder: "Nama galaksi...",
        answers: ["bima sakti", "milky way", "galaksi bima sakti"],
        hint: "Galaksi spiral tempat kita tinggal."
      }
    ]
  },
  tech: {
    title: "Web Development",
    questions: [
      {
        q: "Pertanyaan 1:\nApa kepanjangan dari HTML, bahasa markup dasar web?",
        placeholder: "Kepanjangan HTML...",
        answers: ["hypertext markup language", "hyper text markup language"],
        hint: "Hyper... Markup Language."
      },
      {
        q: "Pertanyaan 2:\nBahasa pemrograman apa yang dinobatkan sebagai bahasa pemrograman web utama yang berjalan di sisi klien?",
        placeholder: "Nama bahasa...",
        answers: ["javascript", "js"],
        hint: "Sering disingkat JS."
      },
      {
        q: "Pertanyaan 3:\nStruktur data apa yang menggunakan prinsip FIFO (First-In, First-Out)?",
        placeholder: "Nama struktur...",
        answers: ["queue", "antrean", "antrian"],
        hint: "Seperti barisan orang yang mengantre."
      }
    ]
  }
};

// Game State Engine
const Game = {
  state: 'START', // START, WELCOME, TOPICS, QUESTION, FEEDBACK, END
  currentTopic: null,
  currentQuestionIndex: 0,
  score: 0,
  activeTopicData: null,
  isTypingText: false,
  typingSpeed: 25, // ms per character

  // DOM Elements
  elements: {
    dialogueOverlay: null,
    dialogueText: null,
    choicesContainer: null,
    inputForm: null,
    textInput: null,
    submitBtn: null,
    scoreVal: null,
    topicVal: null,
    activeTopicBadge: null,
    soundToggle: null,
    startScreen: null,
    startBtn: null,
    closeBtn: null
  },

  // 3D Scene Elements
  sceneElements: {
    boardTitle: null,
    boardText: null,
    tabletTitle: null,
    tabletText: null,
    tabletInput: null,
    teacher: null,
    robotAnims: null
  },

  init() {
    this.cacheElements();
    this.bindEvents();
    this.update3DTexts();
  },

  cacheElements() {
    // HUD & Overlays
    this.elements.dialogueOverlay = document.querySelector('#dialogue-overlay');
    this.elements.dialogueText = document.querySelector('#dialogue-text');
    this.elements.choicesContainer = document.querySelector('#choices-container');
    this.elements.inputForm = document.querySelector('#input-form');
    this.elements.textInput = document.querySelector('#text-input');
    this.elements.submitBtn = document.querySelector('#submit-btn');
    this.elements.scoreVal = document.querySelector('#score-val');
    this.elements.topicVal = document.querySelector('#topic-val');
    this.elements.activeTopicBadge = document.querySelector('#active-topic-badge');
    this.elements.soundToggle = document.querySelector('#sound-toggle');
    this.elements.startScreen = document.querySelector('#start-screen');
    this.elements.startBtn = document.querySelector('#start-btn');
    this.elements.closeBtn = document.querySelector('#close-btn');

    // 3D entities
    this.sceneElements.boardTitle = document.querySelector('#board-title');
    this.sceneElements.boardText = document.querySelector('#board-text');
    this.sceneElements.tabletTitle = document.querySelector('#tablet-title');
    this.sceneElements.tabletText = document.querySelector('#tablet-text');
    this.sceneElements.tabletInput = document.querySelector('#tablet-input');
    this.sceneElements.teacher = document.querySelector('#teacher');
    this.sceneElements.robotAnims = document.querySelector('#teacher-robot');
  },

  bindEvents() {
    // Click events
    this.elements.startBtn.addEventListener('click', () => this.startExperience());
    this.elements.closeBtn.addEventListener('click', () => this.closeDialogue());
    this.elements.soundToggle.addEventListener('click', () => this.toggleSound());
    this.elements.inputForm.addEventListener('submit', (e) => this.handleSubmitAnswer(e));

    // Monitor overlay typing and mirror it in 3D in real-time
    this.elements.textInput.addEventListener('input', (e) => {
      this.mirrorTypingIn3D(e.target.value);
    });

    // Listen for teacher interaction event
    if (this.sceneElements.teacher) {
      this.sceneElements.teacher.addEventListener('teacher-interact', () => {
        if (this.state === 'START' || this.state === 'END') {
          this.enterWelcomeState();
        } else if (this.state === 'WELCOME') {
          // If dialogue was closed/interrupted mid-typing during welcome,
          // re-enter welcome state so the full sequence replays properly
          this.enterWelcomeState();
        } else if (this.state === 'QUESTION' && this.activeTopicData) {
          // Re-show the current question if dialogue was closed mid-question
          this.openDialogue();
          this.showQuestion();
        } else {
          this.openDialogue();
        }
      });
    }

    // Audio ticks for typing
    this.elements.textInput.addEventListener('keypress', () => {
      Synth.playTick();
    });
  },

  toggleSound() {
    const isEnabled = Synth.toggle();
    const icon = this.elements.soundToggle.querySelector('i');
    if (icon) {
      icon.className = isEnabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    }
  },

  startExperience() {
    Synth.init();
    Synth.playChime();
    
    // Fade out start screen
    this.elements.startScreen.style.opacity = '0';
    setTimeout(() => {
      this.elements.startScreen.style.display = 'none';
    }, 500);

    // Initial 3D instruction on board
    this.updateBoard(
      "NEBULA ACADEMY - ONLINE",
      "Selamat Datang!\n\nSilakan jalan mendekati Dosen/Robot Guru\ndi depan meja dan klik/tekan 'E' untuk berinteraksi."
    );
  },

  enterWelcomeState() {
    this.state = 'WELCOME';
    this.openDialogue();
    Synth.playChime();
    
    this.setRobotState('speaking');
    this.typeMessage(
      "Halo! Selamat datang di Nebula Academy. Saya Profesor Nova, asisten dosen virtual Anda di kelas ini.\n\nHari ini kita akan mengadakan sesi kuis interaktif. Topik apa yang ingin Anda pelajari hari ini? Atau ketik pertanyaan Anda secara langsung!",
      () => {
        this.showTopicChoices();
        this.setRobotState('idle');
      }
    );
  },

  showTopicChoices() {
    this.elements.choicesContainer.innerHTML = '';
    this.elements.choicesContainer.style.display = 'flex';
    
    // Always enable the free chat input when in welcome screen
    this.elements.inputForm.style.display = 'flex';
    this.elements.textInput.placeholder = "Tanya Profesor Nova tentang materi kelas...";
    this.elements.textInput.value = '';
    this.mirrorTypingIn3D('');
    this.elements.textInput.focus();
    
    Object.keys(QUIZ_DATA).forEach(key => {
      const topic = QUIZ_DATA[key];
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.innerHTML = `<i class="fas fa-book"></i> ${topic.title}`;
      btn.addEventListener('click', () => {
        Synth.playTick();
        this.selectTopic(key);
      });
      btn.addEventListener('mouseenter', () => Synth.playHover());
      this.elements.choicesContainer.appendChild(btn);
    });
  },

  selectTopic(topicKey) {
    this.currentTopic = topicKey;
    this.activeTopicData = QUIZ_DATA[topicKey];
    this.currentQuestionIndex = 0;
    this.score = 0;

    // Update HUD
    this.elements.topicVal.textContent = this.activeTopicData.title;
    this.elements.activeTopicBadge.textContent = this.activeTopicData.title;
    this.elements.scoreVal.textContent = `0 / 3`;

    this.setRobotState('happy');
    this.typeMessage(
      `Bagus sekali! Kita akan mulai kuis mengenai "${this.activeTopicData.title}".\nAda 3 pertanyaan yang harus Anda jawab dengan mengetik jawabannya. Siap?`,
      () => {
        this.showQuestion();
      }
    );
  },

  showQuestion() {
    this.state = 'QUESTION';
    const qData = this.activeTopicData.questions[this.currentQuestionIndex];
    
    // Clear keyboard input
    this.elements.textInput.value = '';
    this.mirrorTypingIn3D('');
    
    // Prepare input box
    this.elements.choicesContainer.style.display = 'none';
    this.elements.inputForm.style.display = 'flex';
    this.elements.textInput.placeholder = qData.placeholder;
    this.elements.textInput.focus();

    // Update 3D Blackboard
    this.updateBoard(
      `TOPIK: ${this.activeTopicData.title.toUpperCase()}`,
      `Pertanyaan ke-${this.currentQuestionIndex + 1} dari 3:\n\n${qData.q}\n\n[Silakan ketik jawaban Anda di popup]`
    );

    this.setRobotState('speaking');
    this.typeMessage(qData.q, () => {
      this.setRobotState('idle');
    });
  },

  handleSubmitAnswer(e) {
    if (e) e.preventDefault();
    if (this.isTypingText) return;

    if (this.state === 'QUESTION') {
      const userAnswer = this.elements.textInput.value.trim().toLowerCase();
      if (!userAnswer) return;

      const qData = this.activeTopicData.questions[this.currentQuestionIndex];
      const isCorrect = qData.answers.some(ans => userAnswer === ans);

      this.elements.inputForm.style.display = 'none';
      this.state = 'FEEDBACK';

      if (isCorrect) {
        this.score++;
        this.elements.scoreVal.textContent = `${this.score} / 3`;
        Synth.playCorrect();
        this.setRobotState('correct');
        
        this.typeMessage(
          `Hebat! Jawaban Anda BENAR. Jawabannya memang "${qData.answers[0]}". Mari kita lanjutkan.`,
          () => {
            this.showNextButton();
          }
        );
      } else {
        Synth.playIncorrect();
        this.setRobotState('incorrect');
        
        this.typeMessage(
          `Kurang tepat. Jawaban yang benar adalah: "${qData.answers[0]}".\n\nPetunjuk tadi: ${qData.hint}\n\nJangan berkecil hati, mari coba lagi.`,
          () => {
            this.showNextButton();
          }
        );
      }
    } else {
      this.handleFreeChat();
    }
  },

  handleFreeChat() {
    const question = this.elements.textInput.value.trim().toLowerCase();
    if (!question) return;

    this.elements.textInput.value = '';
    this.mirrorTypingIn3D('');
    
    Synth.playTick();
    this.setRobotState('thinking');

    // Query simple keyword chatbot
    const response = this.getChatbotResponse(question);

    // Update 3D Blackboard with the free chat dialogue
    this.updateBoard(
      "KONSULTASI AI",
      `Mahasiswa bertanya:\n"${question.substring(0, 40)}${question.length > 40 ? '...' : ''}"\n\nProf. Nova menjawab:\n${response.text}`
    );

    this.typeMessage(response.text, () => {
      this.setRobotState(response.anim || 'idle');
    });
  },

  getChatbotResponse(q) {
    let text = "";
    let anim = "idle";

    if (q.includes("halo") || q.includes("hi") || q.includes("hello") || q.includes("siang") || q.includes("pagi") || q.includes("sore")) {
      text = "Halo! Saya Profesor Nova. Senang sekali bisa mengobrol dengan Anda. Ada yang bisa saya bantu jelaskan tentang pelajaran hari ini?";
      anim = "happy";
    }
    else if (q.includes("apa kabar") || q.includes("kabarmu") || q.includes("how are you")) {
      text = "Kabar saya sangat baik! Sebagai AI, saya selalu siap 100% untuk mengajar di kelas Nebula Academy ini. Bagaimana dengan Anda?";
      anim = "happy";
    }
    else if (q.includes("siapa kamu") || q.includes("siapa anda") || q.includes("profesor nova")) {
      text = "Saya adalah Profesor Nova, asisten dosen AI di kelas Nebula Academy ini. Tugas saya adalah membantu mahasiswa mempelajari topik-topik sains terdepan seperti AI, luar angkasa, dan web development!";
      anim = "speaking";
    }
    else if (q.includes("ai") || q.includes("kecerdasan buatan") || q.includes("artificial intelligence") || q.includes("robot")) {
      text = "Kecerdasan Buatan (AI) adalah teknologi yang memungkinkan komputer untuk berpikir, belajar, dan memecahkan masalah layaknya manusia. Di kelas ini, kita bisa menguji pemahaman Anda lewat kuis AI!";
      anim = "speaking";
    }
    else if (q.includes("tata surya") || q.includes("planet") || q.includes("bintang") || q.includes("angkasa") || q.includes("galaxy") || q.includes("galaksi") || q.includes("luar angkasa")) {
      text = "Luar angkasa sangat luas! Tata surya kita terdiri dari Matahari dan 8 planet yang mengorbitnya (termasuk Bumi). Gravitasi adalah gaya utama yang menahan semuanya tetap berada di jalurnya.";
      anim = "speaking";
    }
    else if (q.includes("web") || q.includes("html") || q.includes("javascript") || q.includes("css") || q.includes("programming") || q.includes("coding") || q.includes("pemrograman")) {
      text = "Web Development adalah seni membangun website. HTML digunakan untuk kerangka dasar, CSS untuk memperindah tampilan visual, dan JavaScript untuk memberikan logika interaktif seperti aplikasi ruang kelas VR ini!";
      anim = "happy";
    }
    else if (q.includes("duduk") || q.includes("kursi") || q.includes("bangku")) {
      text = "Untuk duduk di salah satu kursi siswa, dekati kursi tersebut lalu klik pada bagian kursinya. Untuk berdiri kembali, cukup tekan tombol SPACE di keyboard Anda.";
      anim = "speaking";
    }
    else if (q.includes("kuis") || q.includes("belajar") || q.includes("mulai kuis")) {
      text = "Tentu! Untuk memulai kuis interaktif, silakan klik salah satu tombol topik kuis yang ada di bagian bawah panel dialog ini (AI & Robotics, Space, atau Web Dev).";
      anim = "happy";
    }
    else if (q.includes("keren") || q.includes("bagus") || q.includes("hebat")) {
      text = "Terima kasih banyak atas apresiasinya! Saya dirancang untuk memberikan pengalaman belajar VR yang terbaik bagi Anda.";
      anim = "correct";
    }
    else {
      text = "Pertanyaan yang sangat menarik! Sebagai asisten dosen AI, saya paling ahli dalam bidang AI & Robotics, Tata Surya, dan Web Development. Coba tanyakan hal-sehal tersebut, atau klik salah satu tombol materi di bawah!";
      anim = "thinking";
    }

    return { text, anim };
  },

  showNextButton() {
    this.elements.choicesContainer.innerHTML = '';
    this.elements.choicesContainer.style.display = 'flex';
    
    const nextBtn = document.createElement('button');
    nextBtn.className = 'choice-btn';
    
    const isLastQuestion = this.currentQuestionIndex >= 2;
    nextBtn.innerHTML = isLastQuestion ? 
      `<i class="fas fa-award"></i> Lihat Hasil Akhir` : 
      `<i class="fas fa-arrow-right"></i> Lanjut ke Pertanyaan Berikutnya`;
      
    nextBtn.addEventListener('click', () => {
      Synth.playTick();
      if (isLastQuestion) {
        this.showFinalScore();
      } else {
        this.currentQuestionIndex++;
        this.showQuestion();
      }
    });
    
    nextBtn.addEventListener('mouseenter', () => Synth.playHover());
    this.elements.choicesContainer.appendChild(nextBtn);
  },

  showFinalScore() {
    this.state = 'END';
    this.elements.choicesContainer.innerHTML = '';
    
    let evaluation = "";
    if (this.score === 3) {
      evaluation = "Luar biasa sempurna! Anda menguasai materi ini dengan sangat baik. 🎓";
      this.setRobotState('happy');
    } else if (this.score >= 1) {
      evaluation = "Kerja bagus! Anda sudah memahami sebagian besar konsep dasar. Teruslah berlatih! 👍";
      this.setRobotState('speaking');
    } else {
      evaluation = "Sepertinya Anda perlu mempelajari materi ini kembali. Jangan menyerah, Anda pasti bisa! 📚";
      this.setRobotState('incorrect');
    }

    const message = `Kuis Selesai!\nSkor Akhir Anda: ${this.score} dari 3.\n\n${evaluation}\n\nSilakan pilih opsi di bawah jika ingin mengulang kelas atau mencoba materi lain.`;
    
    // Update 3D Blackboard
    this.updateBoard(
      `HASIL AKHIR: ${this.activeTopicData.title.toUpperCase()}`,
      `Kuis Selesai!\nSkor Anda: ${this.score} / 3\n\n${evaluation}\n\nTerima kasih telah berpartisipasi di kelas Profesor Nova.`
    );

    this.typeMessage(message, () => {
      // Show End Game Options
      this.elements.choicesContainer.innerHTML = '';
      this.elements.choicesContainer.style.display = 'flex';
      
      this.elements.inputForm.style.display = 'flex';
      this.elements.textInput.placeholder = "Tanya sesuatu atau pilih opsi kuis...";
      this.elements.textInput.value = '';
      this.mirrorTypingIn3D('');
      this.elements.textInput.focus();
      
      const restartTopicBtn = document.createElement('button');
      restartTopicBtn.className = 'choice-btn';
      restartTopicBtn.innerHTML = `<i class="fas fa-redo"></i> Ulang Topik Ini`;
      restartTopicBtn.addEventListener('click', () => {
        Synth.playTick();
        this.selectTopic(this.currentTopic);
      });
      
      const changeTopicBtn = document.createElement('button');
      changeTopicBtn.className = 'choice-btn';
      changeTopicBtn.innerHTML = `<i class="fas fa-graduation-cap"></i> Ganti Topik Lain`;
      changeTopicBtn.addEventListener('click', () => {
        Synth.playTick();
        this.enterWelcomeState();
      });

      restartTopicBtn.addEventListener('mouseenter', () => Synth.playHover());
      changeTopicBtn.addEventListener('mouseenter', () => Synth.playHover());
      
      this.elements.choicesContainer.appendChild(restartTopicBtn);
      this.elements.choicesContainer.appendChild(changeTopicBtn);
    });
  },

  // Helper: typewriter text effect + 3D Mirroring
  typeMessage(text, callback) {
    // If a previous typewriter is still running, kill it cleanly
    if (this.isTypingText) {
      clearInterval(this.typingInterval);
      this.isTypingText = false;
    }
    // Clear any stale pending callback from a previous interrupted session
    this._pendingTypingCallback = null;
    
    this.isTypingText = true;
    this._pendingTypingCallback = callback; // Store callback for recovery
    this.elements.dialogueText.innerHTML = '';
    const span = document.createElement('span');
    span.className = 'typing-animation';
    this.elements.dialogueText.appendChild(span);
    
    let index = 0;
    
    // Clear 3D tablet text for new dialogue
    this.updateTabletText('', '');

    this.typingInterval = setInterval(() => {
      if (index < text.length) {
        // Append char
        span.textContent += text.charAt(index);
        
        // Mirror in 3D tablet
        this.updateTabletText(
          this.activeTopicData ? this.activeTopicData.title : "Nebula Academy",
          span.textContent
        );

        // Clicky sound every few characters
        if (index % 3 === 0) {
          Synth.playTick();
        }
        index++;
      } else {
        clearInterval(this.typingInterval);
        this.isTypingText = false;
        this._pendingTypingCallback = null; // Callback fulfilled
        // Remove blink animation line by removing class
        span.className = '';
        if (callback) callback();
      }
    }, this.typingSpeed);
  },

  // UI Control
  openDialogue() {
    this.elements.dialogueOverlay.classList.add('open');
    // Lock character controls if needed, but in VR we allow looking around
  },

  closeDialogue() {
    this.elements.dialogueOverlay.classList.remove('open');
    if (this.isTypingText) {
      clearInterval(this.typingInterval);
      this.isTypingText = false;
      // Note: _pendingTypingCallback is intentionally NOT cleared here.
      // It stays so that re-entering the state knows the sequence was interrupted.
    }
  },

  // 3D Update Helpers
  update3DTexts() {
    this.updateBoard(
      "NEBULA ACADEMY",
      "Selamat datang di Kelas Masa Depan.\n\nDekati Profesor Guru Nova untuk memulai pelajaran."
    );
    this.updateTabletText(
      "Prof. Nova",
      "Status: Siap Melayani Mahasiswa.\n\nKlik pada robot atau dekati dan tekan 'E' untuk berbicara."
    );
  },

  updateBoard(title, content) {
    if (this.sceneElements.boardTitle) {
      this.sceneElements.boardTitle.setAttribute('value', title);
    }
    if (this.sceneElements.boardText) {
      this.sceneElements.boardText.setAttribute('value', content);
    }
  },

  updateTabletText(title, content) {
    if (this.sceneElements.tabletTitle) {
      this.sceneElements.tabletTitle.setAttribute('value', title.toUpperCase());
    }
    if (this.sceneElements.tabletText) {
      this.sceneElements.tabletText.setAttribute('value', content);
    }
  },

  mirrorTypingIn3D(value) {
    if (this.sceneElements.tabletInput) {
      if (value) {
        this.sceneElements.tabletInput.setAttribute('value', `Jawaban Anda:\n> ${value}_`);
        this.sceneElements.tabletInput.setAttribute('color', '#00f3ff');
      } else {
        this.sceneElements.tabletInput.setAttribute('value', '[Menunggu input ketik...]');
        this.sceneElements.tabletInput.setAttribute('color', '#8fa0b5');
      }
    }
  },

  setRobotState(state) {
    if (this.sceneElements.robotAnims) {
      this.sceneElements.robotAnims.emit('state-change', { state: state });
    }
  }
};

// Initialize after document is ready
document.addEventListener('DOMContentLoaded', () => {
  Game.init();
});
