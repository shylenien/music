const $ = document.querySelector.bind(document);
const PLAYER_STORAGE_KEY = "HUNG_PHAM";
const DEFAULT_TITLE = "Hung Pham's Music Website";

const backdrop = $("#backdrop");
const player = $(".player");
const dashboard = $(".dashboard");
const timerBtn = $("#btn-timer");
const timerBadge = $("#timer-badge");
const shortcutsBtn = $("#btn-shortcuts");
const shortcutsModal = $("#shortcuts-modal");
const closeModalBtn = $("#btn-close-modal");
const themeBtn = $("#btn-theme");
const scrollTopBtn = $("#btn-scroll-top");
const toastEl = $("#toast");
const copyrightYearEl = $("#copyright-year");
const heading = $("#song-title");
const singerLabel = $("#song-singer");
const cd = $(".cd");
const cdWave = $("#cd-wave");
const cdThumb = $(".cd-thumb");
const audio = $("#audio");
const playBtn = $(".btn-toggle-play");
const nextBtn = $(".btn-next");
const prevBtn = $(".btn-prev");
const randomBtn = $(".btn-random");
const repeatBtn = $(".btn-repeat");
const progress = $("#progress");
const currentTimeEl = $("#current-time");
const durationTimeEl = $("#duration-time");
const volumeSlider = $("#volume");
const muteBtn = $("#btn-mute");
const searchInput = $("#search-input");
const searchClearBtn = $("#search-clear");
const tabAllBtn = $("#tab-all");
const tabFavBtn = $("#tab-fav");
const countAllEl = $("#count-all");
const countFavEl = $("#count-fav");
const playlist = $(".playlist");

function loadStoredConfig() {
  try {
    return JSON.parse(localStorage.getItem(PLAYER_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

const FALLBACK_COVER =
  window.DEFAULT_COVER || "./assets/img/covers/default-wizardrypro.jpg";

function getSongCover(song) {
  return (song && song.image) || FALLBACK_COVER;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

const app = {
  currentIndex: 0,
  isPlaying: false,
  isRandom: false,
  isRepeat: false,
  isSeeking: false,
  isDark: false,
  filterMode: "all",
  pendingSeekTime: null,
  lastSavedTime: 0,
  toastTimer: null,
  sleepInterval: null,
  sleepRemainingSec: 0,
  sleepStepIndex: 0,
  cdWaveBars: [],
  audioCtx: null,
  analyser: null,
  mediaSource: null,
  freqData: null,
  waveRafId: null,
  volume: 1,
  lastVolume: 1,
  searchQuery: "",
  playedIndexes: new Set(),
  favorites: new Set(),
  config: loadStoredConfig(),
  songs: Array.isArray(window.SONG_LIST) ? window.SONG_LIST : [],

  setConfig(key, value) {
    this.config[key] = value;
    try {
      localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(this.config));
    } catch {
      // Ignore storage quota errors
    }
  },

  defineProperties() {
    Object.defineProperty(this, "currentSong", {
      get() {
        return this.songs[this.currentIndex] || null;
      },
    });
  },

  syncPlaylistOffset() {
    if (!dashboard || !playlist) return;
    playlist.style.marginTop = `${dashboard.offsetHeight + 8}px`;
  },

  initCdWave() {
    if (!cdWave) return;
    const totalBars = 36;
    const fragment = document.createDocumentFragment();
    this.cdWaveBars = [];
    for (let i = 0; i < totalBars; i++) {
      const bar = document.createElement("span");
      bar.className = "cd-wave-bar";
      bar.style.setProperty("--deg", `${i * (360 / totalBars)}deg`);
      bar.style.setProperty("--delay", `${((i * 7) % 10) * 0.06}s`);
      bar.style.setProperty("--dur", `${0.28 + ((i * 5) % 6) * 0.05}s`);
      fragment.appendChild(bar);
      this.cdWaveBars.push(bar);
    }
    cdWave.appendChild(fragment);
  },

  initAudioAnalyser() {
    if (this.analyser || window.location.protocol === "file:") return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.audioCtx = new AudioCtx();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.58;
      this.mediaSource = this.audioCtx.createMediaElementSource(audio);
      this.mediaSource.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      player.classList.add("audio-reactive");
    } catch {
      this.analyser = null;
      player.classList.remove("audio-reactive");
    }
  },

  startCdWaveLoop() {
    if (!this.analyser || !this.freqData || this.cdWaveBars.length === 0) return;
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }

    const totalBars = this.cdWaveBars.length;
    const half = totalBars / 2;

    const tick = () => {
      if (!this.isPlaying || !this.analyser) return;
      this.analyser.getByteFrequencyData(this.freqData);

      let sum = 0;
      for (let i = 0; i < half; i++) {
        // Map 18 symmetrical bars across active music spectrum (bins 1..20)
        const binIndex = Math.min(this.freqData.length - 1, 1 + Math.floor((i * 20) / half));
        const raw = this.freqData[binIndex] / 255;
        sum += raw;

        // Boost dynamic contrast so piano & melodic tracks bounce clearly
        const boosted = Math.min(1, Math.pow(raw * 1.4, 1.25));
        const scale = (0.22 + boosted * 1.15).toFixed(2);
        const opacity = (0.5 + boosted * 0.5).toFixed(2);

        const leftBar = this.cdWaveBars[i];
        const rightBar = this.cdWaveBars[totalBars - 1 - i];
        leftBar.style.setProperty("--bar-scale", scale);
        leftBar.style.setProperty("--bar-opacity", opacity);
        rightBar.style.setProperty("--bar-scale", scale);
        rightBar.style.setProperty("--bar-opacity", opacity);
      }

      // If seeking or buffering, keep the loop alive without treating silence as an error
      if (!audio.seeking && audio.readyState >= 3 && sum > 0.01) {
        player.classList.add("audio-reactive");
      }

      const bass = Math.min(1, ((this.freqData[0] + this.freqData[1] + this.freqData[2]) / (3 * 255)) * 1.25);
      player.style.setProperty("--cd-beat", (1 + bass * 0.045).toFixed(3));
      player.style.setProperty("--bass-glow", `${Math.round(24 + bass * 34)}px`);
      player.style.setProperty("--bass-alpha", (0.3 + bass * 0.55).toFixed(2));

      this.waveRafId = requestAnimationFrame(tick);
    };

    this.stopCdWaveLoop();
    this.waveRafId = requestAnimationFrame(tick);
  },

  stopCdWaveLoop() {
    if (this.waveRafId !== null) {
      cancelAnimationFrame(this.waveRafId);
      this.waveRafId = null;
    }
    player.style.setProperty("--cd-beat", "1");
  },

  applyTheme(isDark) {
    this.isDark = Boolean(isDark);
    document.body.classList.toggle("dark", this.isDark);
    const icon = themeBtn.querySelector("i");
    if (icon) {
      icon.className = this.isDark ? "fas fa-sun" : "fas fa-moon";
    }
    this.setConfig("isDark", this.isDark);
  },

  showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("visible");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toastEl.classList.remove("visible");
    }, 2200);
  },

  updateSleepTimerUI() {
    if (!timerBtn || !timerBadge) return;
    const isActive = this.sleepRemainingSec > 0;
    timerBtn.classList.toggle("active", isActive);
    timerBadge.classList.toggle("visible", isActive);
    if (isActive) {
      const mins = Math.ceil(this.sleepRemainingSec / 60);
      timerBadge.textContent = `${mins}m`;
    } else {
      timerBadge.textContent = "";
    }
  },

  cycleSleepTimer() {
    const steps = [0, 15, 30, 45, 60];
    this.sleepStepIndex = (this.sleepStepIndex + 1) % steps.length;
    const minutes = steps[this.sleepStepIndex];

    clearInterval(this.sleepInterval);
    this.sleepInterval = null;

    if (minutes === 0) {
      this.sleepRemainingSec = 0;
      this.updateSleepTimerUI();
      this.showToast("Đã tắt hẹn giờ");
      return;
    }

    this.sleepRemainingSec = minutes * 60;
    this.updateSleepTimerUI();
    this.showToast(`Hẹn giờ tắt nhạc sau ${minutes} phút`);

    this.sleepInterval = setInterval(() => {
      this.sleepRemainingSec--;
      this.updateSleepTimerUI();
      if (this.sleepRemainingSec <= 0) {
        clearInterval(this.sleepInterval);
        this.sleepInterval = null;
        this.sleepStepIndex = 0;
        audio.pause();
        this.showToast("Đã hết giờ hẹn, tạm dừng phát nhạc");
      }
    }, 1000);
  },

  toggleShortcutsModal(open) {
    if (!shortcutsModal) return;
    const shouldOpen = typeof open === "boolean" ? open : !shortcutsModal.classList.contains("open");
    shortcutsModal.classList.toggle("open", shouldOpen);
    shortcutsModal.setAttribute("aria-hidden", String(!shouldOpen));
  },

  updateFilterCounts() {
    countAllEl.textContent = String(this.songs.length);
    const validFavCount = this.songs.filter((s) => this.favorites.has(s.path)).length;
    countFavEl.textContent = String(validFavCount);
  },

  toggleFavorite(songPath) {
    if (this.favorites.has(songPath)) {
      this.favorites.delete(songPath);
      this.showToast("Đã bỏ khỏi yêu thích");
    } else {
      this.favorites.add(songPath);
      this.showToast("Đã thêm vào yêu thích");
    }
    this.setConfig("favorites", Array.from(this.favorites));
    this.updateFilterCounts();
    this.render();
  },

  render() {
    const keyword = normalizeText(this.searchQuery.trim());
    const filtered = this.songs
      .map((song, index) => ({ song, index }))
      .filter(({ song }) => {
        if (this.filterMode === "favorites" && !this.favorites.has(song.path)) {
          return false;
        }
        if (!keyword) return true;
        return (
          normalizeText(song.name).includes(keyword) ||
          normalizeText(song.singer).includes(keyword)
        );
      });

    if (filtered.length === 0) {
      const emptyMsg =
        this.filterMode === "favorites" && !keyword
          ? "Chưa có bài hát yêu thích nào. Nhấn biểu tượng trái tim để thêm nhé!"
          : "Không tìm thấy bài hát phù hợp.";
      playlist.innerHTML = `<div class="empty-playlist">${emptyMsg}</div>`;
      return;
    }

    const htmls = filtered.map(({ song, index }) => {
      const isActive = index === this.currentIndex;
      const isFav = this.favorites.has(song.path);
      const coverUrl = escapeHtml(getSongCover(song));
      const safeName = escapeHtml(song.name);

      return `
        <div class="song ${isActive ? "active" : ""}" data-index="${index}">
          <div class="thumb-wrap">
            <img
              class="thumb"
              src="${coverUrl}"
              alt="${safeName}"
              loading="lazy"
              decoding="async"
              onerror="this.onerror=null;this.src='${escapeHtml(FALLBACK_COVER)}'"
            />
            <div class="eq-bars" aria-hidden="true">
              <span></span><span></span><span></span>
            </div>
          </div>
          <div class="body">
            <h3 class="title">${safeName}</h3>
            <p class="author">${escapeHtml(song.singer)}</p>
          </div>
          <div class="song-actions">
            <button
              class="btn-fav ${isFav ? "favorited" : ""}"
              data-fav-index="${index}"
              title="${isFav ? "Bỏ yêu thích" : "Thêm vào yêu thích"}"
              aria-label="${isFav ? "Bỏ yêu thích" : "Thêm vào yêu thích"} ${safeName}"
            >
              <i class="${isFav ? "fas" : "far"} fa-heart"></i>
            </button>
            <a
              class="option"
              href="${escapeHtml(song.path)}"
              download
              title="Tải bài hát"
              aria-label="Tải ${safeName}"
            >
              <i class="fas fa-download"></i>
            </a>
          </div>
        </div>
      `;
    });

    playlist.innerHTML = htmls.join("");
  },

  updateActiveSong() {
    const prevActive = playlist.querySelector(".song.active");
    if (prevActive) prevActive.classList.remove("active");

    const nextActive = playlist.querySelector(`.song[data-index="${this.currentIndex}"]`);
    if (nextActive) nextActive.classList.add("active");
  },

  playAudio() {
    this.initAudioAnalyser();
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Ignore AbortError when switching tracks rapidly or autoplay is blocked
      });
    }
  },

  updateProgressUI(percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    progress.value = clamped;
    progress.style.setProperty("--progress", `${clamped}%`);
  },

  updateVolumeUI() {
    const percent = Math.round(this.volume * 100);
    volumeSlider.value = percent;
    volumeSlider.style.setProperty("--volume", `${percent}%`);

    const icon = muteBtn.querySelector("i");
    if (!icon) return;
    if (this.volume === 0 || audio.muted) {
      icon.className = "fas fa-volume-mute";
    } else if (this.volume < 0.5) {
      icon.className = "fas fa-volume-down";
    } else {
      icon.className = "fas fa-volume-up";
    }
  },

  setVolume(value) {
    const clamped = Math.max(0, Math.min(1, value));
    this.volume = clamped;
    audio.volume = clamped;
    audio.muted = clamped === 0;
    if (clamped > 0) this.lastVolume = clamped;
    this.setConfig("volume", clamped);
    this.updateVolumeUI();
  },

  updateMediaSession() {
    if (!("mediaSession" in navigator) || !this.currentSong) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: this.currentSong.name,
      artist: this.currentSong.singer,
      artwork: [{ src: getSongCover(this.currentSong), sizes: "360x360", type: "image/jpeg" }],
    });
  },

  updateMediaPositionState() {
    if (
      !("mediaSession" in navigator) ||
      typeof navigator.mediaSession.setPositionState !== "function" ||
      !Number.isFinite(audio.duration) ||
      audio.duration <= 0
    ) {
      return;
    }
    try {
      navigator.mediaSession.setPositionState({
        duration: audio.duration,
        playbackRate: audio.playbackRate || 1,
        position: Math.min(audio.currentTime, audio.duration),
      });
    } catch {
      // Ignore unsupported browsers
    }
  },

  updateDocumentTitle() {
    if (!this.currentSong) {
      document.title = DEFAULT_TITLE;
      return;
    }
    document.title = this.isPlaying
      ? `▶ ${this.currentSong.name} - ${DEFAULT_TITLE}`
      : DEFAULT_TITLE;
  },

  savePlaybackTime(force = false) {
    const now = Date.now();
    if (!force && now - this.lastSavedTime < 2500) return;
    if (!Number.isFinite(audio.currentTime)) return;
    this.lastSavedTime = now;
    this.setConfig("currentTime", Math.floor(audio.currentTime));
  },

  loadCurrentSong(resetTime = true) {
    if (!this.currentSong) return;
    const coverUrl = getSongCover(this.currentSong);
    const trackNumber = `${this.currentIndex + 1}/${this.songs.length}`;

    heading.textContent = this.currentSong.name;
    singerLabel.textContent = `${this.currentSong.singer} • Bài ${trackNumber}`;
    cdThumb.style.backgroundImage = `url('${coverUrl}')`;
    if (backdrop) {
      backdrop.style.backgroundImage = `url('${coverUrl}')`;
    }
    audio.src = encodeURI(this.currentSong.path);

    if (resetTime) {
      this.pendingSeekTime = null;
      this.setConfig("currentTime", 0);
    }

    this.updateProgressUI(0);
    currentTimeEl.textContent = "00:00";
    durationTimeEl.textContent = "00:00";
    this.setConfig("currentIndex", this.currentIndex);
    this.updateMediaSession();
    this.updateDocumentTitle();
    this.syncPlaylistOffset();
  },

  switchToSong(index, autoPlay = true) {
    if (this.songs.length === 0) return;
    this.currentIndex = index;
    this.playedIndexes.add(index);
    this.loadCurrentSong(true);
    this.updateActiveSong();
    this.scrollToActiveSong();
    if (autoPlay) this.playAudio();
  },

  nextSong() {
    if (this.isRandom) {
      this.playRandomSong();
      return;
    }
    const nextIndex = (this.currentIndex + 1) % this.songs.length;
    this.switchToSong(nextIndex);
  },

  prevSong() {
    if (this.isRandom) {
      this.playRandomSong();
      return;
    }
    const prevIndex = (this.currentIndex - 1 + this.songs.length) % this.songs.length;
    this.switchToSong(prevIndex);
  },

  playRandomSong() {
    if (this.songs.length <= 1) {
      this.switchToSong(0);
      return;
    }

    if (this.playedIndexes.size >= this.songs.length) {
      this.playedIndexes.clear();
      this.playedIndexes.add(this.currentIndex);
    }

    const candidates = [];
    for (let i = 0; i < this.songs.length; i++) {
      if (!this.playedIndexes.has(i) && i !== this.currentIndex) {
        candidates.push(i);
      }
    }

    const pool = candidates.length > 0 ? candidates : [0];
    const randomIndex = pool[Math.floor(Math.random() * pool.length)];
    this.switchToSong(randomIndex);
  },

  scrollToActiveSong() {
    if (this.currentIndex === 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    requestAnimationFrame(() => {
      const activeEl = playlist.querySelector(".song.active");
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  },

  setFilterMode(mode) {
    this.filterMode = mode;
    const isAll = mode === "all";
    tabAllBtn.classList.toggle("active", isAll);
    tabFavBtn.classList.toggle("active", !isAll);
    tabAllBtn.setAttribute("aria-selected", String(isAll));
    tabFavBtn.setAttribute("aria-selected", String(!isAll));
    this.render();
  },

  handleEvents() {
    const baseCdWidth = cd.offsetWidth || 160;

    // CD rotation animation
    const cdThumbAnimate = cdThumb.animate([{ transform: "rotate(360deg)" }], {
      duration: 10000,
      iterations: Infinity,
    });
    cdThumbAnimate.pause();

    // Shrink CD on scroll & toggle scroll-to-top button
    window.addEventListener(
      "scroll",
      () => {
        const scrollTop = window.scrollY;
        const newCdWidth = Math.max(0, baseCdWidth - scrollTop);
        const ratio = newCdWidth / baseCdWidth;
        cd.style.width = `${newCdWidth}px`;
        cd.style.opacity = String(ratio);
        cd.style.marginTop = `${Math.round(20 * ratio)}px`;
        cd.style.marginBottom = `${Math.round(18 * ratio)}px`;
        if (scrollTopBtn) {
          scrollTopBtn.classList.toggle("visible", scrollTop > 220);
        }
      },
      { passive: true }
    );

    window.addEventListener("resize", () => this.syncPlaylistOffset());

    if (scrollTopBtn) {
      scrollTopBtn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // Sleep timer & Shortcuts modal
    if (timerBtn) {
      timerBtn.onclick = () => this.cycleSleepTimer();
    }
    if (shortcutsBtn) {
      shortcutsBtn.onclick = () => this.toggleShortcutsModal(true);
    }
    if (closeModalBtn) {
      closeModalBtn.onclick = () => this.toggleShortcutsModal(false);
    }
    if (shortcutsModal) {
      shortcutsModal.onclick = (e) => {
        if (e.target === shortcutsModal) this.toggleShortcutsModal(false);
      };
    }

    // Theme toggle
    themeBtn.onclick = () => {
      this.applyTheme(!this.isDark);
      this.showToast(this.isDark ? "Đã bật giao diện tối" : "Đã bật giao diện sáng");
    };

    // Filter tabs
    tabAllBtn.onclick = () => this.setFilterMode("all");
    tabFavBtn.onclick = () => this.setFilterMode("favorites");

    // Play / Pause
    playBtn.onclick = () => {
      if (this.isPlaying) {
        audio.pause();
      } else {
        this.playAudio();
      }
    };

    audio.onplay = () => {
      this.isPlaying = true;
      player.classList.add("playing");
      cdThumbAnimate.play();
      this.startCdWaveLoop();
      this.updateDocumentTitle();
      this.updateMediaPositionState();
    };

    audio.onseeked = () => {
      if (this.isPlaying && this.analyser && this.waveRafId === null) {
        this.startCdWaveLoop();
      }
    };

    audio.onpause = () => {
      this.isPlaying = false;
      player.classList.remove("playing");
      cdThumbAnimate.pause();
      this.stopCdWaveLoop();
      this.updateDocumentTitle();
      this.savePlaybackTime(true);
    };

    audio.onloadedmetadata = () => {
      durationTimeEl.textContent = formatTime(audio.duration);
      if (
        this.pendingSeekTime !== null &&
        Number.isFinite(audio.duration) &&
        audio.duration > 0
      ) {
        const restored = Math.min(this.pendingSeekTime, Math.max(0, audio.duration - 1));
        audio.currentTime = restored;
        this.updateProgressUI((restored / audio.duration) * 100);
        currentTimeEl.textContent = formatTime(restored);
        this.pendingSeekTime = null;
      }
      this.updateMediaPositionState();
    };

    audio.ontimeupdate = () => {
      if (this.isSeeking || !Number.isFinite(audio.duration) || audio.duration <= 0) {
        return;
      }
      const percent = (audio.currentTime / audio.duration) * 100;
      this.updateProgressUI(percent);
      currentTimeEl.textContent = formatTime(audio.currentTime);
      this.savePlaybackTime();
    };

    audio.onerror = () => {
      this.isPlaying = false;
      player.classList.remove("playing");
      cdThumbAnimate.pause();
      this.updateDocumentTitle();
      if (this.currentSong) {
        singerLabel.textContent = `${this.currentSong.singer} • Không thể tải tệp âm thanh`;
      }
    };

    // Smooth seeking without jitter or stuck state
    const finishSeek = () => {
      this.isSeeking = false;
    };

    progress.oninput = (e) => {
      this.isSeeking = true;
      const percent = Number(e.target.value);
      this.updateProgressUI(percent);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        currentTimeEl.textContent = formatTime((audio.duration / 100) * percent);
      }
    };

    progress.onchange = (e) => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (audio.duration / 100) * Number(e.target.value);
        this.savePlaybackTime(true);
        this.updateMediaPositionState();
      }
      finishSeek();
    };

    progress.addEventListener("pointerup", finishSeek);
    progress.addEventListener("blur", finishSeek);
    window.addEventListener("beforeunload", () => this.savePlaybackTime(true));

    nextBtn.onclick = () => this.nextSong();
    prevBtn.onclick = () => this.prevSong();

    randomBtn.onclick = () => {
      this.isRandom = !this.isRandom;
      this.setConfig("isRandom", this.isRandom);
      randomBtn.classList.toggle("active", this.isRandom);
      this.showToast(this.isRandom ? "Đã bật phát ngẫu nhiên" : "Đã tắt phát ngẫu nhiên");
    };

    repeatBtn.onclick = () => {
      this.isRepeat = !this.isRepeat;
      this.setConfig("isRepeat", this.isRepeat);
      repeatBtn.classList.toggle("active", this.isRepeat);
      this.showToast(this.isRepeat ? "Đã bật lặp lại bài hát" : "Đã tắt lặp lại bài hát");
    };

    audio.onended = () => {
      if (this.isRepeat) {
        audio.currentTime = 0;
        this.playAudio();
      } else {
        this.nextSong();
      }
    };

    // Volume
    volumeSlider.oninput = (e) => {
      this.setVolume(Number(e.target.value) / 100);
    };

    muteBtn.onclick = () => {
      if (this.volume > 0 && !audio.muted) {
        this.lastVolume = this.volume;
        this.setVolume(0);
      } else {
        this.setVolume(this.lastVolume > 0 ? this.lastVolume : 1);
      }
    };

    // Search
    searchInput.oninput = (e) => {
      this.searchQuery = e.target.value;
      searchClearBtn.classList.toggle("visible", this.searchQuery.length > 0);
      this.render();
    };

    searchClearBtn.onclick = () => {
      this.searchQuery = "";
      searchInput.value = "";
      searchClearBtn.classList.remove("visible");
      this.render();
      searchInput.focus();
    };

    // Playlist click
    playlist.onclick = (e) => {
      const favBtn = e.target.closest(".btn-fav");
      if (favBtn) {
        e.stopPropagation();
        const favIndex = Number(favBtn.dataset.favIndex);
        const targetSong = this.songs[favIndex];
        if (targetSong) this.toggleFavorite(targetSong.path);
        return;
      }

      if (e.target.closest(".option")) {
        e.stopPropagation();
        return;
      }

      const songNode = e.target.closest(".song");
      if (!songNode) return;

      const clickedIndex = Number(songNode.dataset.index);
      if (clickedIndex === this.currentIndex) {
        playBtn.click();
      } else {
        this.switchToSong(clickedIndex);
      }
    };

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && shortcutsModal && shortcutsModal.classList.contains("open")) {
        this.toggleShortcutsModal(false);
        return;
      }

      if (document.activeElement === searchInput) {
        if (e.key === "Escape") searchInput.blur();
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        this.toggleShortcutsModal();
        return;
      }

      switch (e.code) {
        case "Space":
          e.preventDefault();
          playBtn.click();
          break;
        case "ArrowRight":
          if (Number.isFinite(audio.duration)) {
            audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
          }
          break;
        case "ArrowLeft":
          audio.currentTime = Math.max(0, audio.currentTime - 5);
          break;
        case "ArrowUp":
          e.preventDefault();
          this.setVolume(this.volume + 0.05);
          break;
        case "ArrowDown":
          e.preventDefault();
          this.setVolume(this.volume - 0.05);
          break;
        case "KeyN":
          this.nextSong();
          break;
        case "KeyP":
          this.prevSong();
          break;
        case "KeyR":
          repeatBtn.click();
          break;
        case "KeyS":
          randomBtn.click();
          break;
        case "KeyM":
          muteBtn.click();
          break;
        case "KeyT":
          themeBtn.click();
          break;
      }
    });

    // System media controls
    if ("mediaSession" in navigator) {
      navigator.mediaSession.setActionHandler("play", () => this.playAudio());
      navigator.mediaSession.setActionHandler("pause", () => audio.pause());
      navigator.mediaSession.setActionHandler("previoustrack", () => this.prevSong());
      navigator.mediaSession.setActionHandler("nexttrack", () => this.nextSong());
      try {
        navigator.mediaSession.setActionHandler("seekto", (details) => {
          if (typeof details.seekTime === "number" && Number.isFinite(audio.duration)) {
            audio.currentTime = Math.max(0, Math.min(audio.duration, details.seekTime));
            this.updateMediaPositionState();
          }
        });
      } catch {
        // Ignore if seekto is unsupported
      }
    }
  },

  loadConfig() {
    this.isRandom = Boolean(this.config.isRandom);
    this.isRepeat = Boolean(this.config.isRepeat);

    if (Array.isArray(this.config.favorites)) {
      this.favorites = new Set(this.config.favorites);
    }

    this.applyTheme(Boolean(this.config.isDark));

    const savedIndex = Number(this.config.currentIndex);
    if (Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < this.songs.length) {
      this.currentIndex = savedIndex;
    }

    const savedTime = Number(this.config.currentTime);
    if (Number.isFinite(savedTime) && savedTime > 0) {
      this.pendingSeekTime = savedTime;
    }

    const savedVolume = typeof this.config.volume === "number" ? this.config.volume : 1;
    this.setVolume(savedVolume);
  },

  start() {
    if (copyrightYearEl) {
      copyrightYearEl.textContent = String(new Date().getFullYear());
    }
    this.defineProperties();
    this.initCdWave();
    this.loadConfig();
    this.handleEvents();
    this.updateFilterCounts();
    this.loadCurrentSong(false);
    this.render();
    this.playedIndexes.add(this.currentIndex);

    randomBtn.classList.toggle("active", this.isRandom);
    repeatBtn.classList.toggle("active", this.isRepeat);
  },
};

app.start();
