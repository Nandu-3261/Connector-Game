/**
 * Connect Four - Cyberpunk Edition
 * Core Game Engine, Web Audio Synthesizer, Canvas Particle Background, and Minimax AI.
 */

/* ==========================================================================
   WEB AUDIO API RETRO SYNTHESIZER
   ========================================================================== */
class AudioController {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
  }

  init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      this.ctx = new AudioContextClass();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  playClick() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.05);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  playDrop(row) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const duration = 0.15 + row * 0.07; // longer slide for deeper rows

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const startFreq = 460 - row * 18;
    const endFreq = 160 - row * 12;
    
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);

    // Audio physical "thump" impact on hitting the bottom
    setTimeout(() => {
      if (this.isMuted || !this.ctx) return;
      const thumpNow = this.ctx.currentTime;
      const thumpOsc = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();

      thumpOsc.type = 'sine';
      thumpOsc.frequency.setValueAtTime(85 - row * 4, thumpNow);
      thumpOsc.frequency.exponentialRampToValueAtTime(25, thumpNow + 0.08);

      thumpGain.gain.setValueAtTime(0.18, thumpNow);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, thumpNow + 0.08);

      thumpOsc.connect(thumpGain);
      thumpGain.connect(this.ctx.destination);

      thumpOsc.start(thumpNow);
      thumpOsc.stop(thumpNow + 0.08);
    }, duration * 1000);
  }

  playWin() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Cyber synth pentatonic arpeggio
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50, 1318.51];
    const noteDuration = 0.07;

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const noteTime = now + idx * noteDuration;

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, noteTime);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq * 1.4, noteTime);
      filter.Q.setValueAtTime(1.2, noteTime);

      gain.gain.setValueAtTime(0.05, noteTime);
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.35);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(noteTime);
      osc.stop(noteTime + 0.35);
    });
  }

  playError() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(120, now);
    
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(124, now); // slightly detuned buzz

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.18);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.18);
    osc2.stop(now + 0.18);
  }
}

/* ==========================================================================
   CANVAS PARTICLE BACKGROUND & EXPLOSIONS
   ========================================================================== */
class ParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.explosions = [];
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.initParticles(35);
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  initParticles(count) {
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push(this.createAmbientParticle(true));
    }
  }

  createAmbientParticle(randomY = false) {
    return {
      x: Math.random() * this.canvas.width,
      y: randomY ? Math.random() * this.canvas.height : this.canvas.height + 10,
      size: Math.random() * 2.2 + 0.6,
      speedX: (Math.random() - 0.5) * 0.3,
      speedY: -(Math.random() * 0.4 + 0.2),
      alpha: Math.random() * 0.35 + 0.1,
      color: Math.random() > 0.55 ? '#00f3ff' : '#ff0055',
      wobbleSpeed: Math.random() * 0.015,
      wobbleRange: Math.random() * 12,
      wobbleVal: Math.random() * Math.PI * 2
    };
  }

  spawnWinBurst(x, y, color) {
    // Win particle explosion disabled in clean styling
  }

  update() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Update and draw floating ambient dust
    this.particles.forEach(p => {
      p.y += p.speedY;
      p.wobbleVal += p.wobbleSpeed;
      p.x += p.speedX + Math.sin(p.wobbleVal) * 0.18;

      if (p.y < -10) {
        // Recycle to the bottom
        Object.assign(p, this.createAmbientParticle(false));
      }

      this.ctx.save();
      this.ctx.globalAlpha = p.alpha;
      this.ctx.shadowBlur = 6;
      this.ctx.shadowColor = p.color;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    });

    // Update and draw explosion particles
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const p = this.explosions[i];
      p.x += p.speedX;
      p.y += p.speedY;
      p.speedY += p.gravity; // Gravity pull downwards
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        this.explosions.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.globalAlpha = p.alpha;
      this.ctx.shadowBlur = 8;
      this.ctx.shadowColor = p.color;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }
  }

  start() {
    // Animation loop disabled in clean styling
  }
}

/* ==========================================================================
   AI MIND SYSTEM (MINIMAX CORE)
   ========================================================================== */
class ConnectFourAI {
  constructor(aiPlayer = 2) {
    this.aiPlayer = aiPlayer;
    this.oppPlayer = aiPlayer === 2 ? 1 : 2;
  }

  getValidMoves(board) {
    const valid = [];
    for (let col = 0; col < 7; col++) {
      if (board[0][col] === 0) {
        valid.push(col);
      }
    }
    return valid;
  }

  makeMove(board, col, player) {
    const copy = board.map(row => [...row]);
    for (let r = 5; r >= 0; r--) {
      if (copy[r][col] === 0) {
        copy[r][col] = player;
        break;
      }
    }
    return copy;
  }

  checkWinningMove(board, player) {
    // Quick win detection helper
    const checkLine = (a, b, c, d) => a !== 0 && a === b && a === c && a === d;
    
    // Horizontal
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        if (checkLine(board[r][c], board[r][c+1], board[r][c+2], board[r][c+3])) return board[r][c] === player;
      }
    }
    // Vertical
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 7; c++) {
        if (checkLine(board[r][c], board[r+1][c], board[r+2][c], board[r+3][c])) return board[r][c] === player;
      }
    }
    // Diagonal down
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        if (checkLine(board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3])) return board[r][c] === player;
      }
    }
    // Diagonal up
    for (let r = 3; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        if (checkLine(board[r][c], board[r-1][c+1], board[r-2][c+2], board[r-3][c+3])) return board[r][c] === player;
      }
    }
    return false;
  }

  evaluateWindow(window, player) {
    const opp = player === 2 ? 1 : 2;
    let score = 0;
    
    const countPlayer = window.filter(cell => cell === player).length;
    const countOpp = window.filter(cell => cell === opp).length;
    const countEmpty = window.filter(cell => cell === 0).length;

    if (countPlayer === 4) {
      score += 100000;
    } else if (countPlayer === 3 && countEmpty === 1) {
      score += 100;
    } else if (countPlayer === 2 && countEmpty === 2) {
      score += 10;
    }

    if (countOpp === 3 && countEmpty === 1) {
      score -= 750; // Prioritize blocking human wins
    } else if (countOpp === 2 && countEmpty === 2) {
      score -= 8;
    } else if (countOpp === 4) {
      score -= 100000;
    }

    return score;
  }

  evaluateBoard(board, player) {
    let score = 0;

    // Favor holding the center column (tactically key in Connect Four)
    const centerCol = 3;
    let centerCount = 0;
    for (let r = 0; r < 6; r++) {
      if (board[r][centerCol] === player) centerCount++;
    }
    score += centerCount * 12;

    // Scan Horizontal
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        const window = [board[r][c], board[r][c+1], board[r][c+2], board[r][c+3]];
        score += this.evaluateWindow(window, player);
      }
    }

    // Scan Vertical
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 7; c++) {
        const window = [board[r][c], board[r+1][c], board[r+2][c], board[r+3][c]];
        score += this.evaluateWindow(window, player);
      }
    }

    // Scan Diagonal Down-Right
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const window = [board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3]];
        score += this.evaluateWindow(window, player);
      }
    }

    // Scan Diagonal Up-Right
    for (let r = 3; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        const window = [board[r][c], board[r-1][c+1], board[r-2][c+2], board[r-3][c+3]];
        score += this.evaluateWindow(window, player);
      }
    }

    return score;
  }

  minimax(board, depth, alpha, beta, maximizingPlayer) {
    const validMoves = this.getValidMoves(board);
    const hasAiWon = this.checkWinningMove(board, this.aiPlayer);
    const hasOppWon = this.checkWinningMove(board, this.oppPlayer);
    const isTerminal = hasAiWon || hasOppWon || validMoves.length === 0;

    if (depth === 0 || isTerminal) {
      if (isTerminal) {
        if (hasAiWon) return 10000000 + depth;
        if (hasOppWon) return -10000000 - depth;
        return 0; // Draw
      }
      return this.evaluateBoard(board, this.aiPlayer);
    }

    if (maximizingPlayer) {
      let maxEval = -Infinity;
      // Sort valid moves to check center column first (Alpha-Beta optimization)
      const centerOrder = [3, 2, 4, 1, 5, 0, 6];
      const orderedMoves = validMoves.sort((x, y) => centerOrder.indexOf(x) - centerOrder.indexOf(y));

      for (let col of orderedMoves) {
        const nextBoard = this.makeMove(board, col, this.aiPlayer);
        const evaluation = this.minimax(nextBoard, depth - 1, alpha, beta, false);
        maxEval = Math.max(maxEval, evaluation);
        alpha = Math.max(alpha, evaluation);
        if (beta <= alpha) break; // Beta cutoff
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      const centerOrder = [3, 2, 4, 1, 5, 0, 6];
      const orderedMoves = validMoves.sort((x, y) => centerOrder.indexOf(x) - centerOrder.indexOf(y));

      for (let col of orderedMoves) {
        const nextBoard = this.makeMove(board, col, this.oppPlayer);
        const evaluation = this.minimax(nextBoard, depth - 1, alpha, beta, true);
        minEval = Math.min(minEval, evaluation);
        beta = Math.min(beta, evaluation);
        if (beta <= alpha) break; // Alpha cutoff
      }
      return minEval;
    }
  }

  // Principal decision controller
  computeBestMove(board, difficulty) {
    const validMoves = this.getValidMoves(board);
    if (validMoves.length === 0) return null;

    // Difficulty: EASY
    if (difficulty === 'easy') {
      // 35% chance to check and block immediate wins, otherwise random
      if (Math.random() < 0.35) {
        for (let col of validMoves) {
          const checkOpp = this.makeMove(board, col, this.oppPlayer);
          if (this.checkWinningMove(checkOpp, this.oppPlayer)) {
            return col;
          }
        }
      }
      return validMoves[Math.floor(Math.random() * validMoves.length)];
    }

    // Difficulty: MEDIUM (Heuristic Check, immediate block, immediate win, else 1-ply search)
    if (difficulty === 'medium') {
      // 1. Can win?
      for (let col of validMoves) {
        const checkSelf = this.makeMove(board, col, this.aiPlayer);
        if (this.checkWinningMove(checkSelf, this.aiPlayer)) return col;
      }
      // 2. Must block?
      for (let col of validMoves) {
        const checkOpp = this.makeMove(board, col, this.oppPlayer);
        if (this.checkWinningMove(checkOpp, this.oppPlayer)) return col;
      }
      // 3. Score adjacent options
      let bestCol = validMoves[0];
      let bestScore = -Infinity;
      for (let col of validMoves) {
        const nextBoard = this.makeMove(board, col, this.aiPlayer);
        const score = this.evaluateBoard(nextBoard, this.aiPlayer);
        if (score > bestScore) {
          bestScore = score;
          bestCol = col;
        }
      }
      return bestCol;
    }

    // Difficulty: HARD (Deep Minimax Search, depth = 5)
    let bestCol = validMoves[0];
    let bestScore = -Infinity;
    
    // Sort moves to speed up alpha-beta cutoff
    const centerOrder = [3, 2, 4, 1, 5, 0, 6];
    const orderedMoves = validMoves.sort((x, y) => centerOrder.indexOf(x) - centerOrder.indexOf(y));

    for (let col of orderedMoves) {
      const nextBoard = this.makeMove(board, col, this.aiPlayer);
      // depth 5 search
      const score = this.minimax(nextBoard, 5, -Infinity, Infinity, false);
      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
    }
    return bestCol;
  }
}

/* ==========================================================================
   MAIN GAME CONTROLLER
   ========================================================================== */
class ConnectFourGame {
  constructor() {
    this.board = Array(6).fill().map(() => Array(7).fill(0));
    this.currentPlayer = 1; // 1 = Red, 2 = Yellow/AI
    this.startingPlayer = 1; // Alternates between rounds
    
    this.scores = {
      p1: 0,
      p2: 0
    };
    
    this.gameMode = 'pvp'; // 'pvp' or 'pve'
    this.aiDifficulty = 'hard';
    this.isGameActive = true;
    this.isAnimating = false;
    this.isAiThinking = false;
    this.hoveredCol = null;

    // Controllers
    this.audio = new AudioController();
    this.particles = new ParticleSystem(document.getElementById('bg-canvas'));
    this.aiMind = new ConnectFourAI(2);

    // Initializations
    this.loadScores();
    this.initDOM();
    this.particles.start();
  }

  loadScores() {
    const s1 = localStorage.getItem('c4_glow_score_p1');
    const s2 = localStorage.getItem('c4_glow_score_p2');
    if (s1 !== null) this.scores.p1 = parseInt(s1, 10);
    if (s2 !== null) this.scores.p2 = parseInt(s2, 10);
  }

  saveScores() {
    localStorage.setItem('c4_glow_score_p1', this.scores.p1);
    localStorage.setItem('c4_glow_score_p2', this.scores.p2);
  }

  initDOM() {
    // Generate Cells
    const boardPlate = document.getElementById('board-plate');
    boardPlate.innerHTML = '';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 7; c++) {
        const cell = document.createElement('div');
        cell.classList.add('board-cell');
        cell.dataset.row = r;
        cell.dataset.col = c;
        boardPlate.appendChild(cell);
      }
    }

    this.updateScoreboardDisplay();
    this.updateTurnDisplay();
    this.setupListeners();
  }

  setupListeners() {
    // Column hover & click interactions (on the mask plate cells)
    const boardPlate = document.getElementById('board-plate');
    
    boardPlate.addEventListener('mousemove', (e) => {
      const cell = e.target.closest('.board-cell');
      if (!cell || !this.isGameActive || this.isAnimating || this.isAiThinking) {
        this.clearHoverIndicators();
        return;
      }
      
      const col = parseInt(cell.dataset.col, 10);
      this.setHoverIndicator(col);
    });

    boardPlate.addEventListener('mouseleave', () => {
      this.clearHoverIndicators();
    });

    boardPlate.addEventListener('click', (e) => {
      const cell = e.target.closest('.board-cell');
      if (!cell) return;
      const col = parseInt(cell.dataset.col, 10);
      this.handleUserDropSelection(col);
    });

    // Mirror indicator hover for column header indicators
    const colIndicators = document.querySelectorAll('.col-indicator');
    colIndicators.forEach(indicator => {
      indicator.addEventListener('mouseenter', (e) => {
        if (!this.isGameActive || this.isAnimating || this.isAiThinking) return;
        const col = parseInt(e.currentTarget.dataset.col, 10);
        this.setHoverIndicator(col);
      });

      indicator.addEventListener('mouseleave', () => {
        this.clearHoverIndicators();
      });

      indicator.addEventListener('click', (e) => {
        const col = parseInt(e.currentTarget.dataset.col, 10);
        this.handleUserDropSelection(col);
      });
    });

    // Control Buttons
    document.getElementById('restart-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.resetRound();
    });

    document.getElementById('reset-scores-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.resetScores();
    });

    document.getElementById('overlay-restart').addEventListener('click', () => {
      this.audio.playClick();
      this.resetRound();
    });

    // Sound Toggle
    const soundBtn = document.getElementById('sound-btn');
    soundBtn.addEventListener('click', () => {
      const isMuted = this.audio.toggleMute();
      this.audio.playClick(); // will play if just unmuted!
      
      const iconOn = document.getElementById('sound-icon-on');
      const iconOff = document.getElementById('sound-icon-off');
      
      if (isMuted) {
        iconOn.classList.add('hidden');
        iconOff.classList.remove('hidden');
      } else {
        iconOn.classList.remove('hidden');
        iconOff.classList.add('hidden');
      }
    });

    // Modal Interaction
    const rulesBtn = document.getElementById('rules-btn');
    const modal = document.getElementById('instructions-modal');
    const closeBtn = document.getElementById('modal-close-btn');
    const ackBtn = document.getElementById('modal-ack-btn');

    const showModal = () => {
      this.audio.playClick();
      modal.classList.remove('hidden');
    };

    const hideModal = () => {
      this.audio.playClick();
      modal.classList.add('hidden');
    };

    rulesBtn.addEventListener('click', showModal);
    closeBtn.addEventListener('click', hideModal);
    ackBtn.addEventListener('click', hideModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) hideModal();
    });

    // Game Mode Toggles
    const modePvp = document.getElementById('mode-pvp');
    const modePve = document.getElementById('mode-pve');
    const difficultyGroup = document.getElementById('difficulty-group');
    const difficultySelect = document.getElementById('ai-difficulty');

    modePvp.addEventListener('click', () => {
      if (this.gameMode === 'pvp') return;
      this.audio.playClick();
      this.gameMode = 'pvp';
      modePvp.classList.add('active');
      modePve.classList.remove('active');
      difficultyGroup.classList.add('disabled');
      difficultySelect.disabled = true;
      
      // Update label
      document.getElementById('p2-label').textContent = 'P2 (YELLOW)';
      this.resetScores();
    });

    modePve.addEventListener('click', () => {
      if (this.gameMode === 'pve') return;
      this.audio.playClick();
      this.gameMode = 'pve';
      modePve.classList.add('active');
      modePvp.classList.remove('active');
      difficultyGroup.classList.remove('disabled');
      difficultySelect.disabled = false;
      
      // Update label
      document.getElementById('p2-label').textContent = 'CYBER AI';
      this.resetScores();
    });

    difficultySelect.addEventListener('change', (e) => {
      this.audio.playClick();
      this.aiDifficulty = e.target.value;
      this.resetRound();
    });
  }

  setHoverIndicator(col) {
    this.hoveredCol = col;
    
    // 1. Cell highlight inside board columns
    const cells = document.querySelectorAll('.board-cell');
    cells.forEach(cell => {
      if (parseInt(cell.dataset.col, 10) === col) {
        cell.classList.add('hovered-column');
      } else {
        cell.classList.remove('hovered-column');
      }
    });

    // 2. Ghost preview disk styling
    const isColFull = this.board[0][col] !== 0;
    const ghost = this.getOrCreateGhostDisc();
    
    if (isColFull || !this.isGameActive) {
      ghost.classList.remove('visible');
    } else {
      // Calculate responsive spacing matching column offset
      ghost.style.left = `calc((${col} + 0.1) * (100% / 7))`;
      
      ghost.className = 'ghost-disc visible';
      if (this.currentPlayer === 1) {
        ghost.classList.add('p1-ghost');
      } else {
        ghost.classList.add('p2-ghost');
      }
    }
  }

  clearHoverIndicators() {
    this.hoveredCol = null;
    const cells = document.querySelectorAll('.board-cell');
    cells.forEach(cell => cell.classList.remove('hovered-column'));
    
    const ghost = document.querySelector('.ghost-disc');
    if (ghost) ghost.classList.remove('visible');
  }

  getOrCreateGhostDisc() {
    let ghost = document.querySelector('.ghost-disc');
    if (!ghost) {
      ghost = document.createElement('div');
      ghost.classList.add('ghost-disc');
      // Append to indicators wrapper so it absolute-positions above columns
      document.querySelector('.board-column-indicators').appendChild(ghost);
    }
    return ghost;
  }

  handleUserDropSelection(col) {
    if (!this.isGameActive || this.isAnimating || this.isAiThinking) return;
    
    // In PvE mode, do not allow user to click on AI's turn
    if (this.gameMode === 'pve' && this.currentPlayer === 2) return;

    this.dropDiscInColumn(col);
  }

  dropDiscInColumn(col) {
    // Find lowest empty slot
    let targetRow = -1;
    for (let r = 5; r >= 0; r--) {
      if (this.board[r][col] === 0) {
        targetRow = r;
        break;
      }
    }

    // Column is full, invalid selection
    if (targetRow === -1) {
      this.audio.playError();
      const boardContainer = document.getElementById('game-board');
      boardContainer.classList.remove('shake');
      // trigger reflow to reset CSS animation
      void boardContainer.offsetWidth; 
      boardContainer.classList.add('shake');
      setTimeout(() => boardContainer.classList.remove('shake'), 320);
      return;
    }

    // Lock board input during falling animation
    this.isAnimating = true;
    this.clearHoverIndicators();

    // Commit to internal state array
    this.board[targetRow][col] = this.currentPlayer;

    // Synthesize physical sweep sound
    this.audio.playDrop(targetRow);

    // Create physical disc markup
    const discsContainer = document.getElementById('discs-container');
    const disc = document.createElement('div');
    disc.classList.add('disc');
    disc.classList.add(this.currentPlayer === 1 ? 'player1' : 'player2');
    
    // Assign dataset variables for win tracing
    disc.dataset.row = targetRow;
    disc.dataset.col = col;
    
    disc.style.setProperty('--col', col);
    disc.style.setProperty('--row', targetRow);
    
    // Transition duration scales with height
    const dropDuration = 0.25 + targetRow * 0.075;
    disc.style.setProperty('--drop-duration', `${dropDuration}s`);
    
    discsContainer.appendChild(disc);

    // Handle post-fall landing tasks after bounce finishes
    const totalWaitTime = (dropDuration + 0.32) * 1000;
    setTimeout(() => {
      this.evaluateTurnResult(targetRow, col);
    }, totalWaitTime);
  }

  evaluateTurnResult(row, col) {
    const winResult = this.checkWinCondition(this.board);
    
    if (winResult) {
      this.handleGameWon(winResult);
      return;
    }

    if (this.checkDrawCondition()) {
      this.handleGameDraw();
      return;
    }

    // Pass turn
    this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
    this.isAnimating = false;
    
    this.updateTurnDisplay();
    this.updateScoreboardDisplay();

    // Trigger AI response if necessary
    if (this.gameMode === 'pve' && this.currentPlayer === 2 && this.isGameActive) {
      this.triggerAiDecisionProcess();
    }
  }

  triggerAiDecisionProcess() {
    this.isAiThinking = true;
    
    // Set UI to computing status
    const statusText = document.getElementById('turn-status-text');
    statusText.textContent = 'AI COMPUTING PROTOCOLS...';
    statusText.className = 'status-glow-text draw-glow'; // neutral glow

    // Let the user feel a thinking buffer (600ms - 900ms)
    const thinkingBuffer = 650 + Math.random() * 250;
    
    setTimeout(() => {
      if (!this.isGameActive) {
        this.isAiThinking = false;
        return;
      }
      
      const bestCol = this.aiMind.computeBestMove(this.board, this.aiDifficulty);
      this.isAiThinking = false;
      
      if (bestCol !== null) {
        this.dropDiscInColumn(bestCol);
      }
    }, thinkingBuffer);
  }

  checkWinCondition(b) {
    // Scans for 4-in-a-row connections
    const checkLine = (a, b, c, d) => a !== 0 && a === b && a === c && a === d;
    
    // 1. Horizontal
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        if (checkLine(b[r][c], b[r][c+1], b[r][c+2], b[r][c+3])) {
          return { winner: b[r][c], cells: [[r, c], [r, c+1], [r, c+2], [r, c+3]] };
        }
      }
    }
    
    // 2. Vertical
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 7; c++) {
        if (checkLine(b[r][c], b[r+1][c], b[r+2][c], b[r+3][c])) {
          return { winner: b[r][c], cells: [[r, c], [r+1, c], [r+2, c], [r+3, c]] };
        }
      }
    }

    // 3. Diagonal Down-Right
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        if (checkLine(b[r][c], b[r+1][c+1], b[r+2][c+2], b[r+3][c+3])) {
          return { winner: b[r][c], cells: [[r, c], [r+1, c+1], [r+2, c+2], [r+3, c+3]] };
        }
      }
    }

    // 4. Diagonal Up-Right
    for (let r = 3; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        if (checkLine(b[r][c], b[r-1][c+1], b[r-2][c+2], b[r-3][c+3])) {
          return { winner: b[r][c], cells: [[r, c], [r-1, c+1], [r-2, c+2], [r-3, c+3]] };
        }
      }
    }

    return null;
  }

  checkDrawCondition() {
    // If top row of every column is blocked, it's a draw
    for (let c = 0; c < 7; c++) {
      if (this.board[0][c] === 0) return false;
    }
    return true;
  }

  handleGameWon(result) {
    this.isGameActive = false;
    this.audio.playWin();

    const winnerColor = result.winner === 1 ? '#ff0055' : '#ffd700';

    // Highlight winning discs, generate bursts
    result.cells.forEach(([r, c]) => {
      const disc = document.querySelector(`.disc[data-row="${r}"][data-col="${c}"]`);
      if (disc) {
        disc.classList.add('winner-disc');
        disc.style.color = winnerColor; // sets currentColor for animations

        // Fetch client coords to trigger localized canvas particle burst
        const rect = disc.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        // Spawn particle blast
        this.particles.spawnWinBurst(centerX, centerY, winnerColor);
      }
    });

    // Update Scores
    if (result.winner === 1) {
      this.scores.p1++;
    } else {
      this.scores.p2++;
    }
    this.saveScores();
    this.updateScoreboardDisplay();

    // Trigger Overlay Show
    setTimeout(() => {
      const overlay = document.getElementById('board-overlay');
      const title = document.getElementById('overlay-title');
      const subtitle = document.getElementById('overlay-subtitle');

      title.className = 'overlay-title';
      
      if (result.winner === 1) {
        title.textContent = 'VICTORY';
        title.classList.add('winner-p1');
        subtitle.textContent = 'PLAYER 1 DOMINATES THE SECTOR!';
      } else {
        if (this.gameMode === 'pve') {
          title.textContent = 'DEFEAT';
          title.classList.add('winner-p2');
          subtitle.textContent = 'THE CYBER-BRAIN HAS OVERRUN THE CORE!';
        } else {
          title.textContent = 'VICTORY';
          title.classList.add('winner-p2');
          subtitle.textContent = 'PLAYER 2 DOMINATES THE SECTOR!';
        }
      }

      overlay.classList.add('visible');
    }, 900);
  }

  handleGameDraw() {
    this.isGameActive = false;
    this.audio.playError(); // draw hums

    setTimeout(() => {
      const overlay = document.getElementById('board-overlay');
      const title = document.getElementById('overlay-title');
      const subtitle = document.getElementById('overlay-subtitle');

      title.className = 'overlay-title winner-draw';
      title.textContent = 'GRID LOCK';
      subtitle.textContent = 'TACTICAL ENCOUNTER RESULTED IN A TIE!';

      overlay.classList.add('visible');
    }, 800);
  }

  resetRound() {
    this.board = Array(6).fill().map(() => Array(7).fill(0));
    
    // Clear elements from board container
    const discsContainer = document.getElementById('discs-container');
    discsContainer.innerHTML = '';

    // Hide overlays
    document.getElementById('board-overlay').classList.remove('visible');
    
    this.isGameActive = true;
    this.isAnimating = false;
    this.isAiThinking = false;
    this.clearHoverIndicators();

    // Alternate starting turn sequence
    this.startingPlayer = this.startingPlayer === 1 ? 2 : 1;
    this.currentPlayer = this.startingPlayer;

    this.updateTurnDisplay();
    this.updateScoreboardDisplay();

    // If AI starts round, trigger AI decision loop
    if (this.gameMode === 'pve' && this.currentPlayer === 2) {
      this.triggerAiDecisionProcess();
    }
  }

  resetScores() {
    this.scores.p1 = 0;
    this.scores.p2 = 0;
    this.saveScores();
    this.resetRound();
  }

  updateScoreboardDisplay() {
    document.getElementById('p1-score').textContent = this.scores.p1;
    document.getElementById('p2-score').textContent = this.scores.p2;

    const card1 = document.getElementById('p1-score-card');
    const card2 = document.getElementById('p2-score-card');

    if (this.currentPlayer === 1) {
      card1.classList.add('active');
      card2.classList.remove('active');
    } else {
      card2.classList.add('active');
      card1.classList.remove('active');
    }
  }

  updateTurnDisplay() {
    const statusText = document.getElementById('turn-status-text');
    
    if (this.currentPlayer === 1) {
      statusText.textContent = 'PLAYER 1\'S TURN';
      statusText.className = 'status-glow-text p1-glow';
    } else {
      if (this.gameMode === 'pve') {
        statusText.textContent = 'AI\'S TURN';
        statusText.className = 'status-glow-text p2-glow';
      } else {
        statusText.textContent = 'PLAYER 2\'S TURN';
        statusText.className = 'status-glow-text p2-glow';
      }
    }
  }
}

// Initialise core game engine once content loads
window.addEventListener('DOMContentLoaded', () => {
  window.GameTerminal = new ConnectFourGame();
});
