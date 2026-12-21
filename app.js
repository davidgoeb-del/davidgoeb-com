const TRACKS = [
  {
    id: "marigold",
    title: "Marigold — Lowfi Remix",
    src: "public/audio/marigold-lofi.mp3",
  },
  {
    id: "not-my-sun",
    title: "Not My Sun — Lowfi Remix",
    src: "public/audio/not-my-sun-osaka.mp3",
  },
];

// Add more photos to public/photos/ and list them here
const PHOTOS = [
  { src: "public/photos/photo-03.jpg", caption: "DSCF3446" },
  { src: "public/photos/photo-04.jpg", caption: "DSCF3539" },
  { src: "public/photos/photo-05.jpg", caption: "DSCF3627" },
  { src: "public/photos/photo-06.jpg", caption: "DSCF3817" },
  { src: "public/photos/photo-07.jpg", caption: "DSCF3889" },
  { src: "public/photos/photo-09.jpg", caption: "DSCF9333" },
  { src: "public/photos/photo-10.jpg", caption: "DSCF9496" },
  { src: "public/photos/photo-11.jpg", caption: "DSCF9633" },
  { src: "public/photos/photo-01.jpg?v=2", caption: "Bridge Run" },
  { src: "public/photos/photo-02.jpg", caption: "DSCF3161" },
  { src: "public/photos/photo-12.jpg?v=2", caption: "Overpass Sunflare" },
  { src: "public/photos/photo-08.jpg", caption: "DSCF4746" },
];

const plates = document.querySelectorAll(".room-plate");
const skylightBtn = document.getElementById("skylightBtn");
const lampButtons = document.querySelectorAll("[data-lamp]");
const audioPlayer = document.getElementById("audioPlayer");
const cdPlayerBtn = document.getElementById("cdPlayerBtn");
const cdSleeve = document.getElementById("cdSleeve");
const cdSleeveClose = document.getElementById("cdSleeveClose");
const trackListEl = document.getElementById("trackList");
const fanBtn = document.getElementById("fanBtn");

let activeTrackIndex = -1;
// Deterministic non-repeating deck so all 3 wall prints are always unique
// and every photo gets a turn before cycling again
function shuffleDeck(length, seed) {
  const arr = Array.from({ length }, (_, i) => i);
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const daySeed = Math.floor(Date.now() / 86400000);
let deck = shuffleDeck(PHOTOS.length, daySeed + 1);
let deckCursor = 0;

function nextTriple() {
  const picked = [];
  for (let i = 0; i < 3; i++) {
    if (deckCursor >= deck.length) {
      deck = shuffleDeck(PHOTOS.length, daySeed + Math.floor(Math.random() * 10000));
      deckCursor = 0;
      // Avoid repeating any photo already shown on the wall right now
      if (picked.includes(deck[deckCursor]) && deck.length > 3) {
        deck.push(deck.shift());
      }
    }
    picked.push(deck[deckCursor++]);
  }
  return picked;
}

// Floor 1 Hero Pair (identical on desktop & mobile; portrait tile opens About)
const desktopLeftIdx = PHOTOS.findIndex((p) => p.src.includes("photo-02.jpg")); // B&W old man in window
const desktopMidIdx = PHOTOS.findIndex((p) => p.src.includes("photo-08.jpg")); // Umeda Sky mist shot

let leftIndex = desktopLeftIdx >= 0 ? desktopLeftIdx : 0;
let middleIndex = desktopMidIdx >= 0 ? desktopMidIdx : 1;
let currentMood = "day";
let lastNaturalMood = "day";

function getNaturalMoodForClock() {
  const hour = new Date().getHours();
  if (hour >= 16 && hour < 19) return "amber";
  if (hour >= 19 || hour < 6) return "night";
  return "day";
}

function setMood(mood) {
  currentMood = mood;
  if (mood === "day" || mood === "amber") {
    lastNaturalMood = mood;
  }
  const stage = document.getElementById("roomStage");
  if (stage) stage.dataset.activeMood = mood;
  const mobileRoom = document.getElementById("mobileRoom");
  if (mobileRoom) mobileRoom.dataset.activeMood = mood;
  const mobileScroll = document.getElementById("mobileScroll");
  if (mobileScroll) mobileScroll.dataset.activeMood = mood;
  plates.forEach((plate) => {
    plate.classList.toggle("is-active", plate.dataset.mood === mood);
  });
  document.querySelectorAll(".mobile-plate, .studio-room-plate, .desktop-room-plate").forEach((plate) => {
    if (!plate.dataset.mood) return; // single-plate rooms stay visible and shift via CSS mood tint
    plate.classList.toggle("is-active", plate.dataset.mood === mood);
  });
  document.querySelectorAll(".desktop-room").forEach((room) => {
    room.dataset.activeMood = mood;
  });
}

// Match the visitor's real local time of day on load
setMood(getNaturalMoodForClock());

const MOOD_ORDER = ["day", "amber", "night"];

function cycleMood() {
  const next = MOOD_ORDER[(MOOD_ORDER.indexOf(currentMood) + 1) % MOOD_ORDER.length];
  setMood(next);
}

// Click skylight, any overhead pendant lamp, or the wall switch to cycle day -> amber -> night
skylightBtn.addEventListener("click", cycleMood);
lampButtons.forEach((btn) => {
  btn.addEventListener("click", cycleMood);
});

// Wall prints: slow, calm rotation (~25s) + click to step closer (lightbox)
const frameLeftBtn = document.getElementById("frameLeft");
const frameLeftImg = document.getElementById("frameLeftImg");
const frameMiddleBtn = document.getElementById("frameMiddle");
const frameMiddleImg = document.getElementById("frameMiddleImg");
const frameRightBtn = document.getElementById("frameRight");
const frameRightImg = document.getElementById("frameRightImg");

function setWallImage(imgEl, idx, fade = false) {
  const item = PHOTOS[idx];
  if (!item || !item.src) return;
  if (!fade) {
    imgEl.src = item.src;
    imgEl.alt = "Photograph by David Goeb";
    return;
  }
  imgEl.style.opacity = "0";
  setTimeout(() => {
    imgEl.src = item.src;
    imgEl.alt = "Photograph by David Goeb";
    imgEl.style.opacity = "1";
  }, 450);
}

// Desktop Room 1 prints are calm and permanent — click any print to step closer in lightbox
setWallImage(frameLeftImg, leftIndex, false);
setWallImage(frameMiddleImg, middleIndex, false);
if (frameRightImg) setWallImage(frameRightImg, leftIndex, false);

// Clicking any wall print opens it big in the foreground (never stops the music)
frameLeftBtn.addEventListener("click", () => openLightbox(leftIndex));
frameMiddleBtn.addEventListener("click", () => openLightbox(middleIndex));
if (frameRightBtn) frameRightBtn.addEventListener("click", () => openLightbox(leftIndex));

// Shared 6-floor sequence for BOTH desktop and mobile (exact same room order & photo pairs):
// Floor 1: Listening Room (Umeda girl, portrait, old man in window)
// Floor 2: Whitewashed Concrete Loft (mobile crops right: guitar case + speaker)
// Floor 3: Aged Timber & Plaster Studio (mobile crops right-center: MUJI table, Fuji camera, lamp, chair)
// Floor 4: Kyoto Tatami Room (mobile crops center: low cedar table, cushions, lantern, shoji)
// Floor 5: Whitewashed Concrete Loft (mobile crops left: olive tree + MUJI bench w/ throw & book)
// Floor 6: Main Listening Room bookend (mobile crops right: hanging plant, brick, chair, coffee table, fan; real day/amber/night plates)
const LOWER_ROOM_SEQUENCE = [
  { type: "single", src: "public/room/room-white-concrete.jpg?v=2", cls: "room-white", label: "Whitewashed Concrete Loft" },
  { type: "single", src: "public/room/room-timber-plaster.jpg?v=2", cls: "room-timber", label: "Aged Timber & Plaster Studio" },
  { type: "single", src: "public/room/room-tatami-kyoto.jpg?v=2", cls: "room-tatami", label: "Kyoto Tatami Room" },
  { type: "single", src: "public/room/room-white-concrete.jpg?v=2", cls: "room-white-left", label: "Whitewashed Concrete Loft — Olive Tree & Bench" },
  { type: "orig", cls: "room-orig-right", label: "Main Studio — Reading Corner" },
];

// Build lower Desktop Studio Rooms (exact same order & photo pairs as mobile)
const desktopRoomsEl = document.getElementById("desktopRooms");
if (desktopRoomsEl) {
  const desktopHomeIds = new Set([leftIndex, middleIndex]);
  const desktopRest = PHOTOS.map((photo, idx) => ({ photo, idx })).filter(
    (entry) => entry.photo.src && !desktopHomeIds.has(entry.idx)
  );
  const desktopChunks = [];
  for (let i = 0; i < desktopRest.length; i += 2) {
    desktopChunks.push(desktopRest.slice(i, i + 2));
  }
  const totalDesktopRooms = Math.max(LOWER_ROOM_SEQUENCE.length, desktopChunks.length);
  for (let roomNum = 0; roomNum < totalDesktopRooms; roomNum++) {
    const roomDef = LOWER_ROOM_SEQUENCE[roomNum % LOWER_ROOM_SEQUENCE.length];
    const group = desktopChunks[roomNum] || [];
    const section = document.createElement("section");
    section.className = `desktop-room ${roomDef.cls}` + (roomDef.type === "single" ? " room-single" : "");
    section.dataset.activeMood = currentMood;
    section.setAttribute("aria-label", roomDef.label);

    const inner = document.createElement("div");
    inner.className = "desktop-room-inner";

    if (roomDef.type === "orig") {
      ["day", "amber", "night"].forEach((mood) => {
        const plate = document.createElement("img");
        plate.src = `public/room/room-${mood}.jpg?v=2`;
        plate.alt = "";
        plate.dataset.mood = mood;
        plate.setAttribute("aria-hidden", "true");
        plate.loading = "lazy";
        plate.className = "desktop-room-plate" + (mood === currentMood ? " is-active" : "");
        inner.appendChild(plate);
      });
    } else {
      const plate = document.createElement("img");
      plate.src = roomDef.src;
      plate.alt = "";
      plate.setAttribute("aria-hidden", "true");
      plate.loading = "lazy";
      plate.className = "desktop-room-plate is-active";
      inner.appendChild(plate);
    }

    const grain = document.createElement("div");
    grain.className = "film-grain";
    grain.setAttribute("aria-hidden", "true");

    if (group.length > 0) {
      const wall = document.createElement("div");
      wall.className = "desktop-room-wall";
      group.forEach((entry) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "desktop-room-print-btn";
        btn.setAttribute("aria-label", "View photograph");
        btn.innerHTML = `<img class="desktop-room-img" src="${entry.photo.src}" alt="Photograph by David Goeb" loading="lazy" />`;
        btn.addEventListener("click", () => openLightbox(entry.idx));
        wall.appendChild(btn);
      });
      inner.appendChild(wall);
    }
    inner.appendChild(grain);

    const topBtn = document.createElement("button");
    topBtn.type = "button";
    topBtn.className = "desktop-room-top";
    topBtn.textContent = "↑ listening room";
    topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    if (roomNum === totalDesktopRooms - 1) {
      const bar = document.createElement("div");
      bar.className = "room-footer-bar desktop-room-footer-bar";
      bar.innerHTML = `<a href="https://www.instagram.com/davidjohngoeb" target="_blank" rel="noopener noreferrer">instagram</a>`;
      bar.appendChild(topBtn);
      const rightLink = document.createElement("a");
      rightLink.href = "https://velumestudios.com";
      rightLink.target = "_blank";
      rightLink.rel = "noopener noreferrer";
      rightLink.textContent = "velume studios";
      bar.appendChild(rightLink);
      topBtn.classList.add("is-inline");
      inner.appendChild(bar);
    } else {
      inner.appendChild(topBtn);
    }

    section.appendChild(inner);
    desktopRoomsEl.appendChild(section);
  }
}

// Portrait tile + wall title open About card
const desktopPortraitBtn = document.getElementById("desktopPortraitBtn");
const postcardBtn = document.getElementById("postcardBtn");
const brandBtn = document.getElementById("brandBtn");
const aboutOverlay = document.getElementById("aboutOverlay");
const aboutClose = document.getElementById("aboutClose");

function openAbout() {
  aboutOverlay.classList.add("is-open");
  aboutOverlay.setAttribute("aria-hidden", "false");
}

function closeAbout() {
  aboutOverlay.classList.remove("is-open");
  aboutOverlay.setAttribute("aria-hidden", "true");
}

if (desktopPortraitBtn) desktopPortraitBtn.addEventListener("click", openAbout);
if (postcardBtn) postcardBtn.addEventListener("click", openAbout);
brandBtn.addEventListener("click", openAbout);
aboutClose.addEventListener("click", closeAbout);
aboutOverlay.addEventListener("click", (e) => {
  if (e.target === aboutOverlay) closeAbout();
});

// CD Player, Turntable & Sleek Mini-CD Sleeve
const turntableBtn = document.getElementById("turntableBtn");
const miniDisc = document.getElementById("miniDisc");
const cdNowTitle = document.getElementById("cdNowTitle");
const cdNowTime = document.getElementById("cdNowTime");
const cdProgress = document.getElementById("cdProgress");
const cdProgressFill = document.getElementById("cdProgressFill");
const cdPrevBtn = document.getElementById("cdPrevBtn");
const cdPlayBtn = document.getElementById("cdPlayBtn");
const cdNextBtn = document.getElementById("cdNextBtn");
const audioGlow = document.getElementById("audioGlow");
const hudPlaying = document.getElementById("hudPlaying");
const hudPlayingText = document.getElementById("hudPlayingText");

function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function updatePlayerUI() {
  const isPlaying = !audioPlayer.paused && activeTrackIndex >= 0;
  cdPlayerBtn.classList.toggle("is-playing", isPlaying);
  audioGlow.classList.toggle("is-playing", isPlaying);
  miniDisc.classList.toggle("is-spinning", isPlaying);
  cdPlayBtn.innerHTML = isPlaying ? "&#10074;&#10074;" : "&#9654;";
  const current = TRACKS[activeTrackIndex >= 0 ? activeTrackIndex : 0];
  cdNowTitle.textContent = current.title;
  hudPlaying.classList.toggle("is-playing", isPlaying);
  hudPlayingText.textContent = isPlaying ? current.title : "listen";
  const mobileListenBtn = document.getElementById("mobileListenBtn");
  const mobileListenText = document.getElementById("mobileListenText");
  if (mobileListenBtn && mobileListenText) {
    mobileListenBtn.classList.toggle("is-playing", isPlaying);
    mobileListenText.textContent = isPlaying ? current.title : "listen";
  }
  renderTrackList();
}

hudPlaying.addEventListener("click", () => {
  if (activeTrackIndex < 0) {
    playTrack(0);
    return;
  }
  const isOpen = cdSleeve.classList.toggle("is-open");
  cdSleeve.setAttribute("aria-hidden", String(!isOpen));
  cdPlayerBtn.setAttribute("aria-expanded", String(isOpen));
});

function renderTrackList() {
  trackListEl.innerHTML = "";
  TRACKS.forEach((track, idx) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    const active = idx === activeTrackIndex && !audioPlayer.paused;
    btn.className = "track-btn" + (active ? " is-active" : "");
    btn.innerHTML = `<span>${track.title}</span><span class="track-num">0${idx + 1}</span>`;
    btn.addEventListener("click", () => toggleTrack(idx));
    li.appendChild(btn);
    trackListEl.appendChild(li);
  });
}

function playTrack(idx) {
  activeTrackIndex = (idx + TRACKS.length) % TRACKS.length;
  audioPlayer.src = TRACKS[activeTrackIndex].src;
  audioPlayer.play().catch(() => {});
  updatePlayerUI();
}

function toggleTrack(idx) {
  if (activeTrackIndex === idx && !audioPlayer.paused) {
    audioPlayer.pause();
    updatePlayerUI();
  } else if (activeTrackIndex === idx) {
    audioPlayer.play().catch(() => {});
    updatePlayerUI();
  } else {
    playTrack(idx);
  }
}

function togglePlayPause() {
  if (activeTrackIndex < 0) playTrack(0);
  else if (audioPlayer.paused) {
    audioPlayer.play().catch(() => {});
    updatePlayerUI();
  } else {
    audioPlayer.pause();
    updatePlayerUI();
  }
}

audioPlayer.addEventListener("timeupdate", () => {
  const pct = audioPlayer.duration ? (audioPlayer.currentTime / audioPlayer.duration) * 100 : 0;
  cdProgressFill.style.width = `calc(${pct}% - ${pct * 0.32}px)`;
  cdNowTime.textContent = `${formatTime(audioPlayer.currentTime)} / ${formatTime(audioPlayer.duration)}`;
});

audioPlayer.addEventListener("loadedmetadata", () => {
  cdNowTime.textContent = `0:00 / ${formatTime(audioPlayer.duration)}`;
});

audioPlayer.addEventListener("ended", () => {
  playTrack(activeTrackIndex + 1);
});

cdProgress.addEventListener("click", (e) => {
  if (!audioPlayer.duration) return;
  const rect = cdProgress.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  audioPlayer.currentTime = ratio * audioPlayer.duration;
});

cdPlayBtn.addEventListener("click", togglePlayPause);
cdPrevBtn.addEventListener("click", () => playTrack((activeTrackIndex < 0 ? 0 : activeTrackIndex) - 1));
cdNextBtn.addEventListener("click", () => playTrack((activeTrackIndex < 0 ? 0 : activeTrackIndex) + 1));

// Turntable plays/pauses immediately AND gently opens the mini-CD sleeve
turntableBtn.addEventListener("click", () => {
  togglePlayPause();
  cdSleeve.classList.add("is-open");
  cdSleeve.setAttribute("aria-hidden", "false");
  cdPlayerBtn.setAttribute("aria-expanded", "true");
});

cdPlayerBtn.addEventListener("click", () => {
  const isOpen = cdSleeve.classList.toggle("is-open");
  cdSleeve.setAttribute("aria-hidden", String(!isOpen));
  cdPlayerBtn.setAttribute("aria-expanded", String(isOpen));
});

cdSleeveClose.addEventListener("click", () => {
  cdSleeve.classList.remove("is-open");
  cdSleeve.setAttribute("aria-hidden", "true");
  cdPlayerBtn.setAttribute("aria-expanded", "false");
});

updatePlayerUI();

// Wall Fan + subtle Web Audio room tone (ON by default)
let fanCtx = null;
let fanGain = null;
let fanOn = true;

function startFanAudio() {
  if (!fanOn) return;
  if (!fanCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    fanCtx = new AudioCtx();
    const bufferSize = fanCtx.sampleRate * 2;
    const buffer = fanCtx.createBuffer(1, bufferSize, fanCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = fanCtx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = fanCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 180;

    fanGain = fanCtx.createGain();
    fanGain.gain.value = 0;

    noise.connect(filter);
    filter.connect(fanGain);
    fanGain.connect(fanCtx.destination);
    noise.start();
  } else if (fanCtx.state === "suspended") {
    fanCtx.resume();
  }
  if (fanGain) fanGain.gain.setTargetAtTime(0.035, fanCtx.currentTime, 0.25);
}

function setFanState(on) {
  fanOn = on;
  fanBtn.classList.toggle("is-spinning", fanOn);
  fanBtn.setAttribute("aria-pressed", String(fanOn));
  if (fanOn) {
    startFanAudio();
  } else if (fanGain && fanCtx) {
    fanGain.gain.setTargetAtTime(0, fanCtx.currentTime, 0.2);
  }
}

// Start visual fan spin immediately on load
fanBtn.classList.add("is-spinning");
fanBtn.setAttribute("aria-pressed", "true");

// Gently fade in the faint fan room tone on first user gesture (browser autoplay rule)
document.addEventListener("pointerdown", () => startFanAudio(), { once: true });

fanBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  setFanState(!fanOn);
});

// Photobook Gallery / Contact Sheet & Lightbox (music keeps playing uninterrupted)
const bookBtn = document.getElementById("bookBtn");
const galleryOverlay = document.getElementById("galleryOverlay");
const galleryClose = document.getElementById("galleryClose");
const galleryGrid = document.getElementById("galleryGrid");
const lightbox = document.getElementById("lightbox");
const lightboxClose = document.getElementById("lightboxClose");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxPrev = document.getElementById("lightboxPrev");
const lightboxNext = document.getElementById("lightboxNext");

const GALLERY_PHOTOS = PHOTOS.filter((p) => p.src);
let lightboxIndex = 0;

function renderGalleryGrid() {
  galleryGrid.innerHTML = "";
  if (!GALLERY_PHOTOS.length) {
    galleryGrid.innerHTML = `<p style="color: var(--ink-muted); font-size: 13px;">More photos coming soon.</p>`;
    return;
  }
  GALLERY_PHOTOS.forEach((photo, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gallery-item";
    btn.innerHTML = `<img src="${photo.src}" alt="Photograph by David Goeb" loading="lazy" />`;
    btn.addEventListener("click", () => openLightbox(idx));
    galleryGrid.appendChild(btn);
  });
}

function openGallery() {
  renderGalleryGrid();
  galleryOverlay.classList.add("is-open");
  galleryOverlay.setAttribute("aria-hidden", "false");
}

function closeGallery() {
  galleryOverlay.classList.remove("is-open");
  galleryOverlay.setAttribute("aria-hidden", "true");
}

function showLightboxPhoto(idx) {
  if (!GALLERY_PHOTOS.length) return;
  lightboxIndex = (idx + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length;
  const photo = GALLERY_PHOTOS[lightboxIndex];
  lightboxImg.src = photo.src;
  lightboxImg.alt = "Photograph by David Goeb";
  lightboxCaption.textContent = "";
}

function openLightbox(idx) {
  showLightboxPhoto(idx);
  lightbox.classList.add("is-open");
  lightbox.setAttribute("aria-hidden", "false");
}

function closeLightbox() {
  lightbox.classList.remove("is-open");
  lightbox.setAttribute("aria-hidden", "true");
}

bookBtn.addEventListener("click", openGallery);
galleryClose.addEventListener("click", closeGallery);
galleryOverlay.addEventListener("click", (e) => {
  if (e.target === galleryOverlay) closeGallery();
});

lightboxClose.addEventListener("click", closeLightbox);
lightboxPrev.addEventListener("click", () => showLightboxPhoto(lightboxIndex - 1));
lightboxNext.addEventListener("click", () => showLightboxPhoto(lightboxIndex + 1));
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (lightbox.classList.contains("is-open")) closeLightbox();
    else if (aboutOverlay.classList.contains("is-open")) closeAbout();
    else if (galleryOverlay.classList.contains("is-open")) closeGallery();
  } else if (lightbox.classList.contains("is-open")) {
    if (e.key === "ArrowLeft") showLightboxPhoto(lightboxIndex - 1);
    if (e.key === "ArrowRight") showLightboxPhoto(lightboxIndex + 1);
  }
});

// Deter casual right-click / long-press saving and dragging of gallery photographs
document.addEventListener("contextmenu", (e) => {
  if (e.target.tagName === "IMG") e.preventDefault();
});

document.addEventListener("dragstart", (e) => {
  if (e.target.tagName === "IMG") e.preventDefault();
});

// Portrait Mobile Room controls & swipe gestures
const mobileLightBtn = document.getElementById("mobileLightBtn");
const mobileBrandBtn = document.getElementById("mobileBrandBtn");
const mobilePrintBtn = document.getElementById("mobilePrintBtn");
const mobilePrintImg = document.getElementById("mobilePrintImg");
const mobilePrevBtn = document.getElementById("mobilePrevBtn");
const mobileNextBtn = document.getElementById("mobileNextBtn");
const mobileCounter = document.getElementById("mobileCounter");
const mobileListenBtn = document.getElementById("mobileListenBtn");
const mobileArchiveBtn = document.getElementById("mobileArchiveBtn");
const mobileStage = document.getElementById("mobileStage");

// Open mobile directly on the vertical Umeda Sky Building mist shot (photo-08.jpg)
const mistPhotoIdx = PHOTOS.findIndex((p) => p.src.includes("photo-08.jpg"));
let mobileIdx = mistPhotoIdx >= 0 ? mistPhotoIdx : 0;

function showMobilePhoto(idx, fade = true) {
  mobileIdx = (idx + PHOTOS.length) % PHOTOS.length;
  const item = PHOTOS[mobileIdx];
  if (mobileCounter) {
    mobileCounter.textContent = `${String(mobileIdx + 1).padStart(2, "0")} / ${String(PHOTOS.length).padStart(2, "0")}`;
  }
  if (!fade) {
    mobilePrintImg.src = item.src;
    return;
  }
  mobilePrintImg.style.opacity = "0";
  setTimeout(() => {
    mobilePrintImg.src = item.src;
    mobilePrintImg.style.opacity = "1";
  }, 180);
}

if (mobilePrintImg) {
  mobileLightBtn.addEventListener("click", cycleMood);
  mobileBrandBtn.addEventListener("click", openAbout);
  mobilePrintBtn.addEventListener("click", () => openLightbox(mobileIdx));

  const mobilePortraitTile = document.getElementById("mobilePortraitTile");
  const mobileSidePhotoBtn = document.getElementById("mobileSidePhotoBtn");
  const sidePhotoIdx = PHOTOS.findIndex((p) => p.src.includes("photo-02.jpg"));
  if (mobilePortraitTile) mobilePortraitTile.addEventListener("click", openAbout);
  if (mobileSidePhotoBtn && sidePhotoIdx >= 0) {
    mobileSidePhotoBtn.addEventListener("click", () => openLightbox(sidePhotoIdx));
  }

  if (mobilePrevBtn) mobilePrevBtn.addEventListener("click", () => showMobilePhoto(mobileIdx - 1));
  if (mobileNextBtn) mobileNextBtn.addEventListener("click", () => showMobilePhoto(mobileIdx + 1));
  if (mobileArchiveBtn) {
    mobileArchiveBtn.addEventListener("click", () => {
      document.getElementById("mobileBasement").scrollIntoView({ behavior: "smooth" });
    });
  }

  // Exact same shared 6-floor sequence as Desktop (different portrait crops per room):
  const MOBILE_LOWER_SEQUENCE = LOWER_ROOM_SEQUENCE;

  // Build curated lower concrete studio rooms (max 2 realistic-scale prints per room)
  const mobileRoomsEl = document.getElementById("mobileRooms");
  const mobileScrollEl = document.getElementById("mobileScroll");

  if (mobileRoomsEl) {
    const homeIds = new Set([mobileIdx, sidePhotoIdx]);
    const otherPhotos = GALLERY_PHOTOS.map((photo, idx) => ({ photo, idx })).filter(
      (entry) => !homeIds.has(entry.idx)
    );

    const makePrintBtn = (entry) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "studio-room-print-btn";
      btn.setAttribute("aria-label", "View photograph");
      btn.innerHTML = `<img class="studio-room-img" src="${entry.photo.src}" alt="Photograph by David Goeb" loading="lazy" />`;
      btn.addEventListener("click", () => openLightbox(entry.idx));
      return btn;
    };

    const chunks = [];
    for (let i = 0; i < otherPhotos.length; i += 2) {
      chunks.push(otherPhotos.slice(i, i + 2));
    }

    // Ensure at least all 5 signature rooms render (even if a room starts calm & empty for future photos)
    const totalRooms = Math.max(MOBILE_LOWER_SEQUENCE.length, chunks.length);

    for (let roomNum = 0; roomNum < totalRooms; roomNum++) {
      const roomDef = MOBILE_LOWER_SEQUENCE[roomNum % MOBILE_LOWER_SEQUENCE.length];
      const group = chunks[roomNum] || [];
      const room = document.createElement("section");
      room.className = `studio-room ${roomDef.cls}` + (roomDef.type === "single" ? " room-single" : "");
      room.setAttribute("aria-label", roomDef.label);

      if (roomDef.type === "orig") {
        ["day", "amber", "night"].forEach((mood) => {
          const plate = document.createElement("img");
          plate.src = `public/room/room-${mood}.jpg?v=2`;
          plate.alt = "";
          plate.dataset.mood = mood;
          plate.setAttribute("aria-hidden", "true");
          plate.loading = "lazy";
          plate.className = "studio-room-plate" + (mood === currentMood ? " is-active" : "");
          room.appendChild(plate);
        });
      } else {
        const plate = document.createElement("img");
        plate.src = roomDef.src;
        plate.alt = "";
        plate.setAttribute("aria-hidden", "true");
        plate.loading = "lazy";
        plate.className = "studio-room-plate is-active";
        room.appendChild(plate);
      }

      const scrim = document.createElement("div");
      scrim.className = "studio-room-scrim";
      scrim.setAttribute("aria-hidden", "true");

      const grain = document.createElement("div");
      grain.className = "studio-room-grain";
      grain.setAttribute("aria-hidden", "true");

      room.appendChild(scrim);

      if (group.length > 0) {
        const cluster = document.createElement("div");
        cluster.className = "studio-room-cluster";
        if (group.length === 1) {
          cluster.appendChild(makePrintBtn(group[0]));
        } else {
          const row = document.createElement("div");
          row.className = "studio-room-row";
          row.appendChild(makePrintBtn(group[0]));
          row.appendChild(makePrintBtn(group[1]));
          cluster.appendChild(row);
        }
        room.appendChild(cluster);
      }

      const backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.className = "studio-room-top";
      backBtn.textContent = "↑ listening room";
      backBtn.addEventListener("click", () =>
        mobileScrollEl.scrollTo({ top: 0, behavior: "smooth" })
      );
      if (roomNum === totalRooms - 1) {
        const bar = document.createElement("div");
        bar.className = "room-footer-bar studio-room-footer-bar";
        bar.innerHTML = `<a href="https://www.instagram.com/davidjohngoeb" target="_blank" rel="noopener noreferrer">instagram</a>`;
        backBtn.classList.add("is-inline");
        bar.appendChild(backBtn);
        const rightLink = document.createElement("a");
        rightLink.href = "https://velumestudios.com";
        rightLink.target = "_blank";
        rightLink.rel = "noopener noreferrer";
        rightLink.textContent = "velume studios";
        bar.appendChild(rightLink);
        room.appendChild(bar);
      } else {
        room.appendChild(backBtn);
      }

      room.appendChild(grain);
      mobileRoomsEl.appendChild(room);
    }
  }
  const mobilePlayerTap = document.getElementById("mobilePlayerTap");
  const openMobileSleeve = () => {
    const isOpen = cdSleeve.classList.toggle("is-open");
    cdSleeve.setAttribute("aria-hidden", String(!isOpen));
    cdPlayerBtn.setAttribute("aria-expanded", String(isOpen));
  };
  if (mobilePlayerTap) mobilePlayerTap.addEventListener("click", openMobileSleeve);

  mobileListenBtn.addEventListener("click", () => {
    if (activeTrackIndex < 0) {
      playTrack(0);
    }
    cdSleeve.classList.add("is-open");
    cdSleeve.setAttribute("aria-hidden", "false");
    cdPlayerBtn.setAttribute("aria-expanded", "true");
  });

  // Umeda Sky mist shot stays permanently anchored on the mobile home screen
}
