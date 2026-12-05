(() => {
  const cfg = window.SURPRISE_CONFIG;
  if (!cfg) return;

  // Populate config text
  document.getElementById("hero-date").textContent = cfg.weddingDate;
  document.getElementById("hero-bride").textContent = cfg.brideName;
  document.getElementById("hero-subtitle").textContent = cfg.heroSubtitle;
  document.getElementById("highlight-title").textContent = cfg.highlightVideo.title;
  document.getElementById("highlight-subtitle").textContent = cfg.highlightVideo.subtitle;
  document.getElementById("highlight-duration").textContent = cfg.highlightVideo.durationLabel;

  // ==================== SOFT AMBIENT MELODY (WEB AUDIO) ====================
  let audioCtx = null;
  let musicTimer = null;
  let isMusicPlaying = false;
  const musicBtn = document.getElementById("music-toggle-btn");
  const musicText = musicBtn.querySelector(".music-text");

  // Warm dreamy major7 progression frequencies (C4, E4, G4, B4 -> F4, A4, C5, E5 -> G4, B4, D5)
  const chords = [
    [261.63, 329.63, 392.0, 493.88],
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 392.0]
  ];
  let chordIndex = 0;

  function playGentleArpeggio() {
    if (!audioCtx || !isMusicPlaying) return;
    const notes = chords[chordIndex % chords.length];
    chordIndex++;
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;

      const start = audioCtx.currentTime + i * 0.42;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.032, start + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.8);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 2.9);
    });
  }

  function startMusic() {
    try {
      if (!audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      isMusicPlaying = true;
      musicBtn.classList.add("is-playing");
      musicBtn.setAttribute("aria-pressed", "true");
      musicText.textContent = "Soft Melody: On";
      playGentleArpeggio();
      clearInterval(musicTimer);
      musicTimer = setInterval(playGentleArpeggio, 3400);
    } catch (_) {
      // Ignore Web Audio errors on restricted browsers
    }
  }

  function stopMusic() {
    isMusicPlaying = false;
    clearInterval(musicTimer);
    musicBtn.classList.remove("is-playing");
    musicBtn.setAttribute("aria-pressed", "false");
    musicText.textContent = "Soft Melody: Off";
  }

  musicBtn.addEventListener("click", () => {
    if (isMusicPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  });

  // ==================== ENVELOPE GATE ====================
  const gate = document.getElementById("envelope-gate");
  const openBtn = document.getElementById("open-surprise-btn");
  openBtn.addEventListener("click", () => {
    gate.classList.add("is-opened");
    startMusic();
    spawnBurstPetals();
  });

  // ==================== HIGHLIGHT VIDEO FALLBACK ====================
  const highlightVideo = document.getElementById("highlight-video");
  const highlightFallback = document.getElementById("highlight-fallback");

  highlightVideo.addEventListener("play", () => {
    if (isMusicPlaying) stopMusic();
  });

  const highlightSource = highlightVideo.querySelector("source");
  if (highlightSource) {
    highlightSource.addEventListener("error", () => {
      highlightFallback.hidden = false;
    });
  }
  highlightVideo.addEventListener("error", () => {
    highlightFallback.hidden = false;
  });

  // Pause background melody if the keepsake reel plays
  const reelVideo = document.querySelector(".reel-video");
  if (reelVideo) {
    reelVideo.addEventListener("play", () => {
      if (isMusicPlaying) stopMusic();
    });
  }

  // ==================== WATCHED PROGRESS TRACKER ====================
  const STORAGE_KEY = "mahima_watched_letters_v1";
  let watchedSet = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    watchedSet = new Set(saved);
  } catch (_) {
    watchedSet = new Set();
  }

  function updateCounter() {
    const total = cfg.friends.length;
    document.getElementById("watched-counter").textContent =
      `${watchedSet.size} / ${total} Letters Watched`;
  }

  function markWatched(friendId) {
    watchedSet.add(friendId);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...watchedSet]));
    } catch (_) {}
    const card = document.querySelector(`.friend-card[data-id="${friendId}"]`);
    if (card) card.classList.add("is-watched");
    updateCounter();
  }

  // ==================== RENDER 7 FRIEND CARDS ====================
  const grid = document.getElementById("friends-grid");
  cfg.friends.forEach((friend, index) => {
    const card = document.createElement("article");
    card.className = "friend-card" + (watchedSet.has(friend.id) ? " is-watched" : "");
    card.dataset.id = friend.id;
    card.style.setProperty("--card-tilt", friend.tilt || "0deg");

    card.innerHTML = `
      <div class="washi-tape tape-center ${friend.tapeColor || "blush"}"></div>
      <div class="friend-thumb-wrap">
        <img src="${friend.thumbnail}" alt="${friend.name}" loading="lazy" />
        <span class="letter-tag">Letter #${friend.number}</span>
        <span class="watched-stamp">Watched &#10084;&#65039;</span>
        <span class="play-pill">&#9654; ${friend.duration}</span>
      </div>
      <div class="friend-meta">
        <h3 class="friend-name">${friend.name}</h3>
      </div>
      <p class="friend-relation">${friend.relation}</p>
      <p class="friend-quote">&ldquo;${friend.quote}&rdquo;</p>
      <button class="open-letter-btn" type="button">Open Video Letter &rarr;</button>
    `;

    card.addEventListener("click", () => openModal(index));
    grid.appendChild(card);
  });
  updateCounter();

  // ==================== VIDEO LETTER MODAL ====================
  const modal = document.getElementById("letter-modal");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalVideo = document.getElementById("modal-video");
  const modalFallback = document.getElementById("modal-video-fallback");
  const modalPrevBtn = document.getElementById("modal-prev-btn");
  const modalNextBtn = document.getElementById("modal-next-btn");

  let activeIndex = 0;

  modalVideo.addEventListener("error", () => {
    modalFallback.hidden = false;
  });

  modalVideo.addEventListener("play", () => {
    if (isMusicPlaying) stopMusic();
    const current = cfg.friends[activeIndex];
    if (current) markWatched(current.id);
  });

  function openModal(index) {
    activeIndex = (index + cfg.friends.length) % cfg.friends.length;
    const friend = cfg.friends[activeIndex];

    document.getElementById("modal-letter-num").textContent = `Letter #${friend.number}`;
    document.getElementById("modal-friend-name").textContent = friend.name;
    document.getElementById("modal-friend-relation").textContent = `${friend.relation} • ${friend.duration}`;
    document.getElementById("modal-full-note").textContent = friend.fullNote;
    document.getElementById("modal-fallback-title").textContent = `${friend.name}'s Video Slot Ready`;
    document.getElementById("modal-fallback-path").innerHTML =
      `Once you place their clip at <code>${friend.videoSrc}</code>, it will play right here.`;

    modalFallback.hidden = true;
    modalVideo.pause();
    modalVideo.src = friend.videoSrc;
    modalVideo.poster = friend.thumbnail;
    modalVideo.load();

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    markWatched(friend.id);
  }

  function closeModal() {
    modalVideo.pause();
    modalVideo.removeAttribute("src");
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  modalCloseBtn.addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", closeModal);
  modalPrevBtn.addEventListener("click", () => openModal(activeIndex - 1));
  modalNextBtn.addEventListener("click", () => openModal(activeIndex + 1));

  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft") openModal(activeIndex - 1);
    if (e.key === "ArrowRight") openModal(activeIndex + 1);
  });

  // ==================== FALLING PETALS CANVAS ====================
  const canvas = document.getElementById("petals-canvas");
  const ctx = canvas.getContext("2d");
  let petals = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function createPetal(yOverride = null) {
    const colors = [
      "rgba(231, 156, 162, 0.55)",
      "rgba(235, 195, 130, 0.5)",
      "rgba(244, 210, 212, 0.6)",
      "rgba(196, 120, 128, 0.45)"
    ];
    return {
      x: Math.random() * canvas.width,
      y: yOverride !== null ? yOverride : -20,
      size: 6 + Math.random() * 8,
      speedY: 0.6 + Math.random() * 1.1,
      speedX: -0.4 + Math.random() * 0.8,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: -0.02 + Math.random() * 0.04,
      color: colors[Math.floor(Math.random() * colors.length)]
    };
  }

  for (let i = 0; i < 22; i++) {
    petals.push(createPetal(Math.random() * canvas.height));
  }

  function spawnBurstPetals() {
    for (let i = 0; i < 24; i++) {
      petals.push(createPetal(Math.random() * (canvas.height * 0.4)));
    }
  }

  function animatePetals() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    petals.forEach((p, idx) => {
      p.y += p.speedY;
      p.x += p.speedX + Math.sin(p.y * 0.015) * 0.35;
      p.rot += p.rotSpeed;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p.y > canvas.height + 20) {
        if (petals.length > 26) {
          petals.splice(idx, 1);
        } else {
          petals[idx] = createPetal(-15);
        }
      }
    });
    requestAnimationFrame(animatePetals);
  }
  animatePetals();
})();
