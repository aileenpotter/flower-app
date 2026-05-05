(function () {
  const WALK_STORAGE_KEY = "flower-app-walk-dates";
  const BOUQUET_STORAGE_KEY = "flower-app-bouquets";
  const MONTH_NAMES = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const splash = document.getElementById("screen-splash");
  const splashTitle = document.getElementById("splash-title");
  const home = document.getElementById("screen-home");
  const walks = document.getElementById("screen-walks");
  const camera = document.getElementById("screen-camera");

  /** Match `splash-grow-smooth` duration in style.css */
  const SPLASH_GROW_MS = 855;
  const SPLASH_STAGGER_MS = 345;
  const SPLASH_PAUSE_BEFORE_HOME_MS = 500;
  const SPLASH_TITLE_EXTRA_HOLD_MS = 650;
  const openBtn = document.getElementById("open-walks-calendar");
  const backBtn = document.getElementById("close-walks-calendar");
  const openCameraBtn = document.getElementById("open-camera-screen");
  const closeCameraBtn = document.getElementById("close-camera-screen");
  const gallery = document.getElementById("screen-gallery");
  const openGalleryBtn = document.getElementById("open-gallery");
  const openGalleryFromGardenBtn = document.getElementById("open-gallery-from-garden");
  const closeGalleryBtn = document.getElementById("close-gallery");
  const discover = document.getElementById("screen-discover");
  const openDiscoverBtn = document.getElementById("open-discover-screen");
  const closeDiscoverBtn = document.getElementById("close-discover-screen");
  const garden = document.getElementById("screen-garden");
  const openGardenBtn = document.getElementById("open-garden-screen");
  const closeGardenBtn = document.getElementById("close-garden-screen");
  const gardenStage = document.getElementById("garden-stage");
  const gardenTrashBtn = document.getElementById("garden-trash");
  const gardenSaveBtn = document.getElementById("garden-save");
  const day = document.getElementById("screen-day");
  const dayDateEl = document.getElementById("day-date");
  const dayBouquetImg = document.getElementById("day-bouquet-img");
  const openDay0415 = document.getElementById("open-day-2026-04-15");
  const openDay0414 = document.getElementById("open-day-2026-04-14");
  const closeDayBtn = document.getElementById("close-day-screen");
  const cameraShutter = document.getElementById("camera-shutter");
  const cameraFlash = document.getElementById("camera-flash");
  const cameraPreviewImg = document.getElementById("camera-preview");
  const shotModal = document.getElementById("shot-modal");
  const shotBackdrop = document.getElementById("shot-backdrop");
  const shotAddBtn = document.getElementById("shot-add");
  const shotDeleteBtn = document.getElementById("shot-delete");

  /** Images shown behind the camera frame (cycles after each save). */
  const CAMERA_PHOTOS = [
    "./assets/magnolia-view.png",
    "./assets/flower-camera-1.png",
    "./assets/flower-camera-2.png",
    "./assets/flower-camera-3.png",
    "./assets/flower-camera-4.png",
  ];
  const GALLERY_ADD_STORAGE_KEY = "flower-app-gallery-added";
  /** @type {string[]} */
  let galleryAdded = loadGalleryAdded();
  let cameraPhotoIndex = 0;
  const gridEl = document.getElementById("walk-calendar-grid");
  const monthSelect = document.getElementById("cal-month");
  const yearSelect = document.getElementById("cal-year");
  const prevBtn = document.getElementById("cal-prev");
  const nextBtn = document.getElementById("cal-next");
  const feedbackEl = document.getElementById("walk-feedback");
  const milesModal = document.getElementById("miles-modal");
  const milesBackdrop = document.getElementById("miles-modal-backdrop");
  const milesList = document.getElementById("miles-list");
  const milesCancel = document.getElementById("miles-cancel");
  const milesSave = document.getElementById("miles-save");
  const milesRemove = document.getElementById("miles-remove");

  /** @type {{ year: number, monthIndex: number }} monthIndex 0–11 */
  let viewDate = { year: 2025, monthIndex: 8 };
  /** @type {Record<string, { miles: number }>} */
  let walkData = loadWalks();
  /** @type {Record<string, any>} */
  let bouquets = loadBouquets();
  /** @type {null | { items: Array<any> }} */
  let pendingBouquet = null;
  /** @type {null | { key: string, selectedMiles: number }} */
  let milesEditing = null;

  function loadWalks() {
    try {
      const raw = localStorage.getItem(WALK_STORAGE_KEY);
      const val = raw ? JSON.parse(raw) : {};
      // Migration: old format was ["YYYY-MM-DD", ...]
      if (Array.isArray(val)) {
        /** @type {Record<string, { miles: number }>} */
        const out = {};
        val.forEach((k) => {
          if (typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k)) out[k] = { miles: 1 };
        });
        return out;
      }
      if (!val || typeof val !== "object") return {};
      /** @type {Record<string, { miles: number }>} */
      const out = {};
      Object.entries(val).forEach(([k, v]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
        const miles = typeof v?.miles === "number" && Number.isFinite(v.miles) ? v.miles : 1;
        out[k] = { miles };
      });
      return out;
    } catch {
      return {};
    }
  }

  function saveWalks() {
    localStorage.setItem(WALK_STORAGE_KEY, JSON.stringify(walkData));
  }

  function loadBouquets() {
    try {
      const raw = localStorage.getItem(BOUQUET_STORAGE_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      if (!obj || typeof obj !== "object") return {};
      return obj;
    } catch {
      return {};
    }
  }

  function saveBouquets() {
    localStorage.setItem(BOUQUET_STORAGE_KEY, JSON.stringify(bouquets));
  }

  function loadGalleryAdded() {
    try {
      const raw = localStorage.getItem(GALLERY_ADD_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      return arr.filter((x) => typeof x === "string");
    } catch {
      return [];
    }
  }

  function saveGalleryAdded() {
    localStorage.setItem(GALLERY_ADD_STORAGE_KEY, JSON.stringify(galleryAdded));
  }

  function dateKey(year, monthIndex, day) {
    return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function daysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0).getDate();
  }

  /** Sunday = 0 ... Saturday = 6 */
  function weekdayOfFirstOfMonth(year, monthIndex) {
    return new Date(year, monthIndex, 1).getDay();
  }

  function consecutiveRunsForMonth(year, monthIndex) {
    const dim = daysInMonth(year, monthIndex);
    const keys = [];
    for (let d = 1; d <= dim; d++) {
      const k = dateKey(year, monthIndex, d);
      if (walkData[k]) keys.push(d);
    }
    if (keys.length === 0) return [];
    const sorted = [...new Set(keys)].sort((a, b) => a - b);
    const runs = [];
    let start = sorted[0];
    let prev = sorted[0];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === prev + 1) {
        prev = sorted[i];
        continue;
      }
      runs.push(buildRun(start, prev));
      start = prev = sorted[i];
    }
    runs.push(buildRun(start, prev));
    return runs;
  }

  function buildRun(a, b) {
    const out = [];
    for (let d = a; d <= b; d++) out.push(d);
    return out;
  }

  function walkCellClasses(run, day) {
    const L = run.length;
    const i = run.indexOf(day);
    if (L === 1) return ["cal-day--walk", "cal-day--endpoint"];
    if (L === 2) return ["cal-day--walk", "cal-day--endpoint"];
    if (i === 0 || i === L - 1) return ["cal-day--walk", "cal-day--endpoint"];
    if (i === 1 && i === L - 2) return ["cal-day--walk", "cal-day--range", "cal-day--range-solo"];
    if (i === 1) return ["cal-day--walk", "cal-day--range", "cal-day--range-first"];
    if (i === L - 2) return ["cal-day--walk", "cal-day--range", "cal-day--range-last"];
    return ["cal-day--walk", "cal-day--range"];
  }

  function findRunForDay(runs, day) {
    return runs.find((r) => r.includes(day));
  }

  function populateYearSelect() {
    const y = viewDate.year;
    yearSelect.innerHTML = "";
    const minY = y - 10;
    const maxY = y + 10;
    for (let yr = minY; yr <= maxY; yr++) {
      const opt = document.createElement("option");
      opt.value = String(yr);
      opt.textContent = String(yr);
      yearSelect.appendChild(opt);
    }
    yearSelect.value = String(viewDate.year);
  }

  function populateMonthSelect() {
    monthSelect.innerHTML = "";
    MONTH_NAMES.forEach((name, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = name;
      monthSelect.appendChild(opt);
    });
    monthSelect.value = String(viewDate.monthIndex);
  }

  function syncSelectsToView() {
    populateYearSelect();
    populateMonthSelect();
  }

  function showFeedback(message) {
    if (feedbackEl) feedbackEl.textContent = message;
  }

  function renderCalendar() {
    if (!gridEl) return;

    const { year, monthIndex } = viewDate;
    const runs = consecutiveRunsForMonth(year, monthIndex);
    const dim = daysInMonth(year, monthIndex);
    const firstDow = weekdayOfFirstOfMonth(year, monthIndex);
    const prevDim = daysInMonth(year, monthIndex - 1);
    const monthName = new Date(year, monthIndex, 1).toLocaleString("en-US", { month: "long" });
    gridEl.setAttribute("aria-label", `${monthName} ${year}`);

    const frag = document.createDocumentFragment();
    const dows = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
    dows.forEach((label) => {
      const d = document.createElement("div");
      d.className = "cal-grid__dow";
      d.textContent = label;
      frag.appendChild(d);
    });

    const today = new Date();
    const isThisMonth = today.getFullYear() === year && today.getMonth() === monthIndex;
    const todayDate = isThisMonth ? today.getDate() : null;

    // Leading (previous month)
    for (let i = 0; i < firstDow; i++) {
      const dayNum = prevDim - firstDow + 1 + i;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day cal-day--muted";
      btn.textContent = String(dayNum);
      btn.disabled = true;
      btn.setAttribute("tabindex", "-1");
      frag.appendChild(btn);
    }

    // Current month
    for (let d = 1; d <= dim; d++) {
      const key = dateKey(year, monthIndex, d);
      const run = findRunForDay(runs, d);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = String(d);
      btn.setAttribute("role", "gridcell");
      const label = new Date(year, monthIndex, d).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      const hasWalk = Boolean(walkData[key]);
      const hasBouquet = Boolean(bouquets[key]);
      const miles = walkData[key]?.miles;
      btn.setAttribute(
        "aria-label",
        label +
          (hasWalk ? ", walk logged" : ", no walk") +
          (hasWalk && typeof miles === "number" ? `, ${miles} miles` : "") +
          (hasBouquet ? ", bouquet saved" : "")
      );
      if (run) {
        walkCellClasses(run, d).forEach((c) => btn.classList.add(c));
      }
      if (hasBouquet) btn.classList.add("cal-day--bouquet");
      if (todayDate === d) btn.classList.add("cal-day--today");
      btn.dataset.dateKey = key;
      btn.addEventListener("click", onDayClick);
      frag.appendChild(btn);
    }

    // Trailing (next month) — fill to end of last row
    const used = firstDow + dim;
    const rem = used % 7 === 0 ? 0 : 7 - (used % 7);
    for (let t = 1; t <= rem; t++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day cal-day--muted";
      btn.textContent = String(t);
      btn.disabled = true;
      btn.setAttribute("tabindex", "-1");
      frag.appendChild(btn);
    }

    gridEl.replaceChildren(frag);
  }

  function onDayClick(e) {
    const btn = e.currentTarget;
    const key = btn.dataset.dateKey;
    if (!key) return;

    if (pendingBouquet) {
      bouquets[key] = pendingBouquet;
      saveBouquets();
      pendingBouquet = null;

      const [y, m, d] = key.split("-").map(Number);
      const pretty = new Date(y, m - 1, d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      showFeedback(`Bouquet saved to ${pretty}.`);
      renderCalendar();
      return;
    }

    openMilesModal(key);
  }

  function prettyDateFromKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function renderMilesOptions(selected) {
    if (!milesList) return;
    const frag = document.createDocumentFragment();
    const options = [];
    for (let v = 0.5; v <= 20; v += 0.5) options.push(Number(v.toFixed(1)));

    options.forEach((m) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "miles-option";
      b.textContent = `${m} miles`;
      b.setAttribute("role", "option");
      b.setAttribute("aria-selected", m === selected ? "true" : "false");
      b.addEventListener("click", () => {
        milesEditing = milesEditing ? { ...milesEditing, selectedMiles: m } : null;
        renderMilesOptions(m);
      });
      frag.appendChild(b);
    });
    milesList.replaceChildren(frag);
  }

  function openMilesModal(key) {
    if (!milesModal || !milesSave || !milesCancel || !milesRemove) return;
    const existing = walkData[key]?.miles;
    const selectedMiles = typeof existing === "number" ? existing : 1;
    milesEditing = { key, selectedMiles };
    renderMilesOptions(selectedMiles);
    milesRemove.disabled = !walkData[key];
    milesModal.hidden = false;
    milesSave.focus({ preventScroll: true });
  }

  function closeMilesModal() {
    if (!milesModal) return;
    milesModal.hidden = true;
    milesEditing = null;
  }

  function initMilesModal() {
    if (!milesModal || !milesSave || !milesCancel || !milesRemove) return;
    milesBackdrop?.addEventListener("click", closeMilesModal);
    milesCancel.addEventListener("click", closeMilesModal);
    milesSave.addEventListener("click", () => {
      if (!milesEditing) return;
      walkData[milesEditing.key] = { miles: milesEditing.selectedMiles };
      saveWalks();
      showFeedback(`Walk saved for ${prettyDateFromKey(milesEditing.key)} (${milesEditing.selectedMiles} miles).`);
      closeMilesModal();
      renderCalendar();
    });
    milesRemove.addEventListener("click", () => {
      if (!milesEditing) return;
      delete walkData[milesEditing.key];
      saveWalks();
      showFeedback(`Walk removed for ${prettyDateFromKey(milesEditing.key)}.`);
      closeMilesModal();
      renderCalendar();
    });
  }

  function shiftMonth(delta) {
    let m = viewDate.monthIndex + delta;
    let y = viewDate.year;
    while (m < 0) {
      m += 12;
      y -= 1;
    }
    while (m > 11) {
      m -= 12;
      y += 1;
    }
    viewDate = { year: y, monthIndex: m };
    syncSelectsToView();
    renderCalendar();
  }

  function onMonthChange() {
    const m = parseInt(monthSelect.value, 10);
    if (Number.isFinite(m) && m >= 0 && m <= 11) {
      viewDate = { ...viewDate, monthIndex: m };
      renderCalendar();
    }
  }

  function onYearChange() {
    const y = parseInt(yearSelect.value, 10);
    if (Number.isFinite(y)) {
      viewDate = { ...viewDate, year: y };
      renderCalendar();
    }
  }

  function initCalendarUi() {
    if (!gridEl || !monthSelect || !yearSelect || !prevBtn || !nextBtn) return;
    syncSelectsToView();
    renderCalendar();
    prevBtn.addEventListener("click", () => shiftMonth(-1));
    nextBtn.addEventListener("click", () => shiftMonth(1));
    monthSelect.addEventListener("change", onMonthChange);
    yearSelect.addEventListener("change", onYearChange);
  }

  function triggerCaptureFlash() {
    if (!cameraFlash) return;
    cameraFlash.classList.remove("camera-flash--active");
    void cameraFlash.offsetWidth;
    cameraFlash.classList.add("camera-flash--active");
  }

  function restoreCameraFocus() {
    if (!camera?.hidden && cameraShutter) {
      cameraShutter.focus({ preventScroll: true });
    }
  }

  function downloadBlob(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flower-photo-${Date.now()}.png`;
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  async function blobFromPreviewImage() {
    const img = cameraPreviewImg;
    if (!img || !img.naturalWidth) return null;
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
  }

  function syncCameraPreview() {
    if (!cameraPreviewImg || !CAMERA_PHOTOS.length) return;
    cameraPreviewImg.src = CAMERA_PHOTOS[cameraPhotoIndex];
  }

  function advanceCameraPhoto() {
    cameraPhotoIndex = (cameraPhotoIndex + 1) % CAMERA_PHOTOS.length;
    syncCameraPreview();
  }

  /** @type {null | { photoPath: string, blob: Blob | null }} */
  let pendingShot = null;

  async function captureCameraShot() {
    const photoPath = CAMERA_PHOTOS[cameraPhotoIndex];
    triggerCaptureFlash();

    let blob = null;
    try {
      const res = await fetch(photoPath);
      if (!res.ok) throw new Error("fetch failed");
      blob = await res.blob();
    } catch {
      try {
        const abs = new URL(photoPath, window.location.href).href;
        const res = await fetch(abs);
        if (!res.ok) throw new Error("fetch failed");
        blob = await res.blob();
      } catch {
        blob = await blobFromPreviewImage();
      }
    }

    pendingShot = { photoPath, blob };
    openShotModal();
  }

  function openShotModal() {
    if (!shotModal) return;
    shotModal.hidden = false;
    shotAddBtn?.focus({ preventScroll: true });
  }

  function closeShotModal() {
    if (!shotModal) return;
    shotModal.hidden = true;
  }

  function addShotToGallery(photoPath) {
    galleryAdded.push(photoPath);
    // keep list from growing forever
    if (galleryAdded.length > 60) galleryAdded = galleryAdded.slice(-60);
    saveGalleryAdded();

    const grid = document.querySelector("#screen-gallery .gallery-grid");
    if (grid) {
      const img = document.createElement("img");
      img.className = "gallery-img";
      img.src = photoPath;
      img.alt = "";
      img.decoding = "async";
      grid.prepend(img);
    }
  }

  function initShotModal() {
    if (!shotModal || !shotAddBtn || !shotDeleteBtn) return;

    shotBackdrop?.addEventListener("click", () => {
      closeShotModal();
      queueMicrotask(restoreCameraFocus);
    });

    shotDeleteBtn.addEventListener("click", () => {
      closeShotModal();
      pendingShot = null;
      advanceCameraPhoto();
      queueMicrotask(restoreCameraFocus);
    });

    shotAddBtn.addEventListener("click", () => {
      if (!pendingShot) return;
      if (pendingShot.blob) downloadBlob(pendingShot.blob);
      addShotToGallery(pendingShot.photoPath);
      closeShotModal();
      pendingShot = null;
      advanceCameraPhoto();
      queueMicrotask(restoreCameraFocus);
    });
  }

  function initCameraUi() {
    if (!camera || !openCameraBtn || !closeCameraBtn || !cameraShutter) return;

    function showCameraScreen() {
      if (home) home.hidden = true;
      if (walks) walks.hidden = true;
      if (discover) discover.hidden = true;
      if (garden) garden.hidden = true;
      camera.hidden = false;
      if (gallery) gallery.hidden = true;
      cameraPhotoIndex = 0;
      syncCameraPreview();
      closeCameraBtn.focus();
    }

    function hideCameraScreen() {
      if (home) home.hidden = false;
      if (walks) walks.hidden = true;
      camera.hidden = true;
      openCameraBtn.focus();
    }

    openCameraBtn.addEventListener("click", showCameraScreen);
    closeCameraBtn.addEventListener("click", hideCameraScreen);
    cameraShutter.addEventListener("click", (e) => {
      e.preventDefault();
      void captureCameraShot();
    });
  }

  function initDiscoverUi() {
    if (!discover || !camera || !openDiscoverBtn || !closeDiscoverBtn) return;

    function showDiscover() {
      discover.hidden = false;
      camera.hidden = true;
      closeDiscoverBtn.focus({ preventScroll: true });
    }

    function hideDiscover() {
      discover.hidden = true;
      camera.hidden = false;
      openDiscoverBtn.focus({ preventScroll: true });
    }

    openDiscoverBtn.addEventListener("click", showDiscover);
    closeDiscoverBtn.addEventListener("click", hideDiscover);
  }

  function initGalleryUi() {
    if (!gallery || !camera || !openGalleryBtn || !closeGalleryBtn) return;
    if (!openGalleryFromGardenBtn) return;
    /** @type {"camera" | "garden"} */
    let galleryReturnTo = "camera";

    function showGallery() {
      gallery.hidden = false;
      if (galleryReturnTo === "camera") camera.hidden = true;
      if (galleryReturnTo === "garden" && garden) garden.hidden = true;
      closeGalleryBtn.focus({ preventScroll: true });
    }

    function hideGallery() {
      gallery.hidden = true;
      if (galleryReturnTo === "camera") {
        camera.hidden = false;
        openGalleryBtn.focus({ preventScroll: true });
      } else {
        if (garden) garden.hidden = false;
        openGalleryFromGardenBtn.focus({ preventScroll: true });
      }
    }

    openGalleryBtn.addEventListener("click", () => {
      galleryReturnTo = "camera";
      showGallery();
    });
    openGalleryFromGardenBtn.addEventListener("click", () => {
      galleryReturnTo = "garden";
      showGallery();
    });
    closeGalleryBtn.addEventListener("click", hideGallery);
  }

  function restoreAddedGalleryImages() {
    const grid = document.querySelector("#screen-gallery .gallery-grid");
    if (!grid) return;
    // Add in reverse so most recent ends up first.
    for (let i = galleryAdded.length - 1; i >= 0; i--) {
      const src = galleryAdded[i];
      const img = document.createElement("img");
      img.className = "gallery-img";
      img.src = src;
      img.alt = "";
      img.decoding = "async";
      grid.prepend(img);
    }
  }

  function initGardenUi() {
    if (!garden || !home || !openGardenBtn || !closeGardenBtn || !gardenStage || !gardenTrashBtn || !gardenSaveBtn) return;

    let z = 10;
    /** @type {HTMLElement | null} */
    let activeItem = null;

    function stageRect() {
      return gardenStage.getBoundingClientRect();
    }

    function setPxPosition(el, x, y) {
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    }

    function getPxPosition(el) {
      const rStage = stageRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - rStage.left, y: r.top - rStage.top };
    }

    function clampToStage(el, x, y) {
      const rStage = stageRect();
      const w = el.offsetWidth || 0;
      const h = el.offsetHeight || 0;
      const maxX = Math.max(0, rStage.width - w);
      const maxY = Math.max(0, rStage.height - h);
      return { x: Math.min(Math.max(0, x), maxX), y: Math.min(Math.max(0, y), maxY) };
    }

    function applyRotation(item) {
      const deg = parseFloat(item.dataset.rot || "0");
      item.style.setProperty("--rot", `${Number.isFinite(deg) ? deg : 0}deg`);
    }

    function convertPercentToPxOnce(item) {
      if (!/%$/.test(item.style.left) && !/%$/.test(item.style.top)) return;
      const rStage = stageRect();
      const leftPct = parseFloat(item.style.left || "0");
      const topPct = parseFloat(item.style.top || "0");
      if (Number.isFinite(leftPct) && Number.isFinite(topPct)) {
        setPxPosition(item, (leftPct / 100) * rStage.width, (topPct / 100) * rStage.height);
      }
    }

    function duplicateItem(item) {
      const clone = /** @type {HTMLElement} */ (item.cloneNode(true));
      clone.classList.remove("garden-item--dragging", "garden-item--active");
      gardenStage.appendChild(clone);
      const pos = getPxPosition(item);
      const next = clampToStage(clone, pos.x + 22, pos.y + 22);
      setPxPosition(clone, next.x, next.y);
      clone.style.zIndex = String(++z);
      clone.dataset.rot = item.dataset.rot || "0";
      applyRotation(clone);
      setupItem(clone);
    }

    function setActive(item) {
      if (activeItem && activeItem !== item) activeItem.classList.remove("garden-item--active");
      activeItem = item;
      activeItem.classList.add("garden-item--active");
    }

    function removeItem(item) {
      if (item === activeItem) activeItem = null;
      item.remove();
    }

    function rectsOverlap(a, b) {
      return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
    }

    function setupItem(item) {
      if (!(item instanceof HTMLElement)) return;
      item.classList.add("garden-item");
      item.style.zIndex = item.style.zIndex || String(++z);
      convertPercentToPxOnce(item);
      applyRotation(item);

      let dragging = false;
      let resizing = false;
      let rotating = false;
      let startX = 0;
      let startY = 0;
      let baseX = 0;
      let baseY = 0;
      let baseW = 0;
      let baseH = 0;
      let baseRot = 0;
      /** @type {"nw"|"ne"|"sw"|"se"|null} */
      let corner = null;
      let lastTap = 0;
      let aspect = 1;

      const img = item.querySelector("img");
      if (img instanceof HTMLImageElement && img.naturalWidth && img.naturalHeight) {
        aspect = img.naturalWidth / img.naturalHeight;
      }

      item.addEventListener("dblclick", (e) => {
        e.preventDefault();
        duplicateItem(item);
      });

      function pointerAngleDeg(clientX, clientY) {
        const r = item.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
      }

      function beginDrag(e) {
        if (e.button !== 0) return;
        e.preventDefault();

        if (e.pointerType === "touch") {
          const now = performance.now();
          if (now - lastTap < 320) {
            lastTap = 0;
            duplicateItem(item);
            return;
          }
          lastTap = now;
        }

        dragging = true;
        resizing = false;
        rotating = false;
        corner = null;

        setActive(item);
        item.classList.add("garden-item--dragging");
        item.style.zIndex = String(++z);

        const pos = getPxPosition(item);
        baseX = pos.x;
        baseY = pos.y;
        startX = e.clientX;
        startY = e.clientY;

        item.setPointerCapture(e.pointerId);
      }

      function beginResize(e, whichCorner) {
        if (e.button !== 0) return;
        e.preventDefault();

        resizing = true;
        rotating = false;
        dragging = false;
        corner = whichCorner;

        setActive(item);
        item.style.zIndex = String(++z);

        const pos = getPxPosition(item);
        baseX = pos.x;
        baseY = pos.y;
        startX = e.clientX;
        startY = e.clientY;
        baseW = item.offsetWidth;
        baseH = item.offsetHeight;

        const currentAspect = baseW / Math.max(1, baseH);
        if (Number.isFinite(currentAspect) && currentAspect > 0.1) aspect = currentAspect;

        item.setPointerCapture(e.pointerId);
      }

      function beginRotate(e) {
        if (e.button !== 0) return;
        e.preventDefault();

        rotating = true;
        resizing = false;
        dragging = false;
        corner = null;

        setActive(item);
        item.style.zIndex = String(++z);

        startX = e.clientX;
        startY = e.clientY;
        baseRot = parseFloat(item.dataset.rot || "0") || 0;
        const startAngle = pointerAngleDeg(startX, startY);
        item.dataset._startAngle = String(startAngle);

        item.setPointerCapture(e.pointerId);
      }

      item.addEventListener("pointerdown", (e) => {
        const t = e.target;
        if (t instanceof HTMLElement && t.classList.contains("garden-handle")) return;
        beginDrag(e);
      });

      item.querySelectorAll(".garden-handle--nw, .garden-handle--ne, .garden-handle--sw, .garden-handle--se").forEach((h) => {
        h.addEventListener("pointerdown", (e) => {
          const el = /** @type {HTMLElement} */ (e.currentTarget);
          const which =
            el.classList.contains("garden-handle--nw") ? "nw" :
            el.classList.contains("garden-handle--ne") ? "ne" :
            el.classList.contains("garden-handle--sw") ? "sw" : "se";
          beginResize(e, which);
        });
      });

      const rotateHandle = item.querySelector(".garden-handle--rotate");
      rotateHandle?.addEventListener("pointerdown", beginRotate);

      item.addEventListener("pointermove", (e) => {
        if (!dragging && !resizing && !rotating) return;
        e.preventDefault();

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        if (dragging) {
          const next = clampToStage(item, baseX + dx, baseY + dy);
          setPxPosition(item, next.x, next.y);
          return;
        }

        if (rotating) {
          const startAngle = parseFloat(item.dataset._startAngle || "0") || 0;
          const nowAngle = pointerAngleDeg(e.clientX, e.clientY);
          const delta = nowAngle - startAngle;
          const deg = baseRot + delta;
          item.dataset.rot = String(deg);
          applyRotation(item);
          return;
        }

        if (resizing && corner) {
          let newW = baseW;
          if (corner === "ne" || corner === "se") newW = baseW + dx;
          if (corner === "nw" || corner === "sw") newW = baseW - dx;

          newW = Math.max(70, Math.min(newW, stageRect().width));
          const newH = Math.max(50, newW / Math.max(0.25, aspect));

          let newX = baseX;
          let newY = baseY;
          if (corner === "nw" || corner === "sw") newX = baseX + (baseW - newW);
          if (corner === "nw" || corner === "ne") newY = baseY + (baseH - newH);

          item.style.width = `${newW}px`;
          const clamped = clampToStage(item, newX, newY);
          setPxPosition(item, clamped.x, clamped.y);
        }
      });

      function endTransform() {
        if (!dragging && !resizing && !rotating) return;
        dragging = false;
        resizing = false;
        rotating = false;
        corner = null;
        item.classList.remove("garden-item--dragging");
        item.dataset._startAngle = "";

        // Drop-to-trash delete.
        const trashRect = gardenTrashBtn.getBoundingClientRect();
        const itemRect = item.getBoundingClientRect();
        if (rectsOverlap(trashRect, itemRect)) {
          removeItem(item);
        }
      }

      item.addEventListener("pointerup", endTransform);
      item.addEventListener("pointercancel", endTransform);
    }

    function showGarden() {
      garden.hidden = false;
      home.hidden = true;
      if (walks) walks.hidden = true;
      if (camera) camera.hidden = true;
      if (discover) discover.hidden = true;
      closeGardenBtn.focus({ preventScroll: true });

      // Ensure existing flowers are interactive.
      gardenStage.querySelectorAll(".garden-item").forEach((el) => setupItem(/** @type {HTMLElement} */ (el)));
    }

    function hideGarden() {
      garden.hidden = true;
      home.hidden = false;
      openGardenBtn.focus({ preventScroll: true });
    }

    openGardenBtn.addEventListener("click", showGarden);
    closeGardenBtn.addEventListener("click", hideGarden);

    gardenStage.addEventListener("pointerdown", (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const item = t.closest(".garden-item");
      if (item instanceof HTMLElement) {
        setActive(item);
        item.style.zIndex = String(++z);
      } else if (activeItem) {
        activeItem.classList.remove("garden-item--active");
        activeItem = null;
      }
    });

    gardenTrashBtn.addEventListener("click", () => {
      if (activeItem) removeItem(activeItem);
    });

    gardenSaveBtn.addEventListener("click", () => {
      const rStage = stageRect();
      const items = [];
      gardenStage.querySelectorAll(".garden-item").forEach((el) => {
        if (!(el instanceof HTMLElement)) return;
        const r = el.getBoundingClientRect();
        const x = r.left - rStage.left;
        const y = r.top - rStage.top;
        const w = el.offsetWidth || r.width;
        const rot = parseFloat(el.dataset.rot || "0") || 0;
        const img = el.querySelector("img");
        const src = img instanceof HTMLImageElement ? img.getAttribute("src") : null;
        if (!src) return;
        items.push({
          src,
          xPct: rStage.width ? x / rStage.width : 0,
          yPct: rStage.height ? y / rStage.height : 0,
          wPct: rStage.width ? w / rStage.width : 0.3,
          rot,
        });
      });

      pendingBouquet = { items };

      // Jump to calendar to pick a day.
      garden.hidden = true;
      home.hidden = true;
      if (camera) camera.hidden = true;
      if (discover) discover.hidden = true;
      walks.hidden = false;
      backBtn?.focus({ preventScroll: true });
      showFeedback("Tap a date to save your bouquet.");
      renderCalendar();
    });
  }

  function initDayUi() {
    if (!day || !home || !openDay0415 || !openDay0414 || !closeDayBtn) return;

    /** @type {HTMLElement | null} */
    let lastDayOpener = null;

    function showDay(key, bouquetSrc, opener) {
      lastDayOpener = opener || null;
      if (dayDateEl) {
        // expects YYYY-MM-DD
        const [y, m, d] = key.split("-").map(Number);
        const mm = String(m).padStart(2, "0");
        const dd = String(d).padStart(2, "0");
        dayDateEl.textContent = `${mm}/${dd}/${String(y).slice(-2)}`;
      }
      if (dayBouquetImg && bouquetSrc) {
        dayBouquetImg.src = bouquetSrc;
      }
      day.hidden = false;
      home.hidden = true;
      if (walks) walks.hidden = true;
      if (camera) camera.hidden = true;
      if (discover) discover.hidden = true;
      if (garden) garden.hidden = true;
      closeDayBtn.focus({ preventScroll: true });
    }

    function hideDay() {
      day.hidden = true;
      home.hidden = false;
      (lastDayOpener || openDay0415).focus({ preventScroll: true });
    }

    openDay0415.addEventListener("click", () => showDay("2026-04-15", "./assets/bouquet1.png", openDay0415));
    openDay0414.addEventListener("click", () => showDay("2026-04-14", "./assets/bouquet2.png", openDay0414));
    closeDayBtn.addEventListener("click", hideDay);
  }


  /* Screen navigation */
  if (home && walks && openBtn && backBtn) {
    function showWalks() {
      walks.hidden = false;
      home.hidden = true;
      if (camera) camera.hidden = true;
      if (garden) garden.hidden = true;
      if (discover) discover.hidden = true;
      backBtn.focus();
      renderCalendar();
    }

    function showHome() {
      home.hidden = false;
      walks.hidden = true;
      if (camera) camera.hidden = true;
      if (garden) garden.hidden = true;
      if (discover) discover.hidden = true;
    }

    openBtn.addEventListener("click", showWalks);
    backBtn.addEventListener("click", showHome);
  }

  function finishSplashToHome() {
    if (!splash || !home) return;
    splash.classList.add("screen--splash-exit");
    window.setTimeout(() => {
      splash.hidden = true;
      splash.classList.remove("screen--splash-exit");
      home.hidden = false;
    }, 520);
  }

  function runSplashSequence() {
    if (!splash || !home) return;

    const flowers = splash.querySelectorAll(".splash-flower");
    if (!flowers.length) {
      splash.hidden = true;
      home.hidden = false;
      return;
    }

    const titleText = "daily bouquet!";
    function typeTitle() {
      if (!splashTitle) return;
      splashTitle.textContent = "";
      let i = 0;
      const stepMs = 35;
      const t = window.setInterval(() => {
        i += 1;
        splashTitle.textContent = titleText.slice(0, i);
        if (i >= titleText.length) window.clearInterval(t);
      }, stepMs);
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      flowers.forEach((el) => el.classList.add("splash-flower--instant"));
      if (splashTitle) splashTitle.textContent = titleText;
      window.setTimeout(
        finishSplashToHome,
        SPLASH_PAUSE_BEFORE_HOME_MS + SPLASH_TITLE_EXTRA_HOLD_MS
      );
      return;
    }

    flowers.forEach((el, i) => {
      window.setTimeout(() => {
        el.classList.add("splash-flower--growing");
      }, i * SPLASH_STAGGER_MS);
    });

    const lastGrowStartsAt = (flowers.length - 1) * SPLASH_STAGGER_MS;
    window.setTimeout(typeTitle, lastGrowStartsAt + SPLASH_GROW_MS);
    const navigateAfter =
      lastGrowStartsAt +
      SPLASH_GROW_MS +
      SPLASH_PAUSE_BEFORE_HOME_MS +
      SPLASH_TITLE_EXTRA_HOLD_MS;
    window.setTimeout(finishSplashToHome, navigateAfter);
  }

  initCalendarUi();
  initCameraUi();
  initGalleryUi();
  initDiscoverUi();
  initGardenUi();
  initMilesModal();
  initDayUi();
  initShotModal();
  restoreAddedGalleryImages();
  runSplashSequence();
})();
