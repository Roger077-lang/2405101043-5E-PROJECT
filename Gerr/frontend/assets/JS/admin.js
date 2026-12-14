// Halaman admin. Tampilan (kartu, panel, form) ada di admin.html; file ini hanya mengisi data & logika.
(function () {
  if (sessionStorage.getItem(ROLE_KEY) !== "admin") {
    location.replace("login.html");
    return;
  }

  const $ = (id) => document.getElementById(id);
  const grid = $("adminGrid");
  const countEl = $("adminCount");
  const msgEl = $("adminMsg");
  const saveBtn = $("saveBtn");
  const heroBg = document.querySelector(".hero-bg");
  const thumbs = $("cvThumbs");
  const cardEls = new Map();
  const prevOff = new Map();

  let data = ALL_GAMES.map((g) => ({ ...g }));
  let saved = data.map((g) => ({ ...g }));
  let filter = "all";
  let query = "";
  let selId = data.length ? data[0].id : null;
  let dirty = false;
  let msgTimer = null;

  const isShown = (g) => g.show !== false;
  const current = () => data.find((g) => g.id === selId);
  const visible = () =>
    data.filter(
      (g) =>
        (filter === "all" || (filter === "on") === isShown(g)) &&
        g.title.toLowerCase().includes(query),
    );
  const cssUrl = (u) => 'url("' + String(u).replace(/["\\]/g, "") + '")';
  const clone = (tplId) => $(tplId).content.firstElementChild.cloneNode(true);

  function say(text, warn) {
    msgEl.textContent = text;
    msgEl.classList.toggle("warn", !!warn);
  }

  function markDirty() {
    dirty = true;
    saveBtn.classList.add("dirty");
  }

  function paint(node, game, src) {
    if (game.color) {
      node.style.setProperty("--c1", game.color[0]);
      node.style.setProperty("--c2", game.color[1]);
    }
    if (src) node.style.backgroundImage = cssUrl(src);
    else node.textContent = game.letter || game.title.charAt(0);
  }

  function statusOf(g) {
    if (!isShown(g)) return ["Disembunyikan", "off"];
    if (!g.url) return ["Segera", "soon"];
    return ["Tampil", "on"];
  }

  /* ===== Simpan ke database lewat API (PUT ?resource=games) ===== */
  async function persist(note, silent = false) {
    saveBtn.disabled = true;
    try {
      await GerrAPI.request("games", { method: "PUT", data: { games: data } });
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        say("Sesi admin berakhir. Silakan masuk lagi.", true);
        setTimeout(() => location.replace("login.html"), 1500);
      } else {
        say("Gagal menyimpan: " + err.message, true);
      }
      return false;
    } finally {
      saveBtn.disabled = false;
    }
    if (!silent && typeof Notif !== "undefined") Notif.announceChanges(saved, data);
    saved = data.map((g) => ({ ...g }));
    dirty = false;
    saveBtn.classList.remove("dirty");
    say(note || "Tersimpan.");
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => {
      if (!dirty) say("");
    }, 2500);
    return true;
  }

  window.addEventListener("beforeunload", (e) => {
    if (!dirty) return;
    e.preventDefault();
    e.returnValue = "";
  });

  /* ===== Geser urutan & hapus ===== */
  function move(game, dir) {
    const list = visible();
    const other = list[list.indexOf(game) + dir];
    if (!other) return;
    data.splice(data.indexOf(game), 1);
    const at = data.indexOf(other);
    data.splice(dir < 0 ? at : at + 1, 0, game);
    markDirty();
    render();
  }

  function remove(game) {
    if (!confirm("Hapus " + game.title + "?")) return;
    data.splice(data.indexOf(game), 1);
    markDirty();
    render();
  }

  /* ===== Kartu CD: game terpilih selalu paling kiri, berputar (loop) ===== */
  function makeCard(game) {
    const [label, kind] = statusOf(game);
    const card = clone("tplCard");
    card.classList.add(kind);
    if (!isShown(game)) card.classList.add("off");
    card.dataset.id = game.id;

    paint(card.querySelector(".cv-disc"), game, game.icon || game.bg);
    card.querySelector(".cv-stat").textContent = label;
    card.querySelector(".cv-no").textContent = "NO. " + String(data.indexOf(game) + 1).padStart(2, "0");
    card.querySelector(".cv-bar").textContent = game.title;
    card.querySelector(".cv-note").textContent = game.tagline || "";

    card.addEventListener("click", () => pick(game.id));
    card.addEventListener("dblclick", () => openForm(game));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openForm(game);
      }
    });
    return card;
  }

  // Posisi tiap kartu = jaraknya dari kartu terpilih (0 = paling kiri). Kartu yang melompat ke sisi lain muncul dengan fade.
  function layout() {
    const list = visible();
    const n = list.length;
    if (!n) return;
    const ci = Math.max(0, list.findIndex((g) => g.id === selId));
    list.forEach((g, k) => {
      const card = cardEls.get(g.id);
      if (!card) return;
      const off = (k - ci + n) % n;
      const prev = prevOff.get(g.id);
      const first = prev === undefined;
      const wrap = !first && n > 2 && Math.abs(off - prev) > 1;
      if (first || wrap) {
        card.classList.add("jump");
        if (wrap) card.style.opacity = 0;
      }
      card.style.setProperty("--off", off);
      const sel = g.id === selId;
      card.classList.toggle("sel", sel);
      card.setAttribute("aria-selected", sel);
      if (first || wrap) {
        void card.offsetWidth;
        card.classList.remove("jump");
        card.style.opacity = "";
      }
      prevOff.set(g.id, off);
    });
  }

  function updateBg() {
    const g = current();
    const src = g && (g.bg || g.icon) ? g.bg || g.icon : DEFAULT_BG;
    heroBg.style.backgroundImage = cssUrl(src);
  }

  function renderThumbs(list) {
    thumbs.replaceChildren(
      ...list.map((g) => {
        const b = clone("tplThumb");
        b.classList.toggle("sel", g.id === selId);
        paint(b.querySelector(".cv-thumb-art"), g, g.icon || g.bg);
        b.querySelector(".cv-thumb-name").textContent = g.title;
        b.addEventListener("click", () => pick(g.id));
        return b;
      }),
    );
    const cur = thumbs.querySelector(".sel");
    if (cur) cur.scrollIntoView({ inline: "center", block: "nearest" });
  }

  /* ===== Panel edit / hapus / simpan (markup ada di admin.html) ===== */
  function renderDetail(list) {
    const g = current();
    document.querySelectorAll("#slDetail [data-need]").forEach((e) => (e.hidden = !g));
    $("dEmpty").hidden = !!g;
    if (!g) return;

    const [label, kind] = statusOf(g);
    $("dTitle").textContent = g.title;
    $("dTag").textContent = g.tagline || "";
    $("dPill").textContent = label;
    $("dPill").className = "cv-pill " + kind;
    $("dShow").checked = isShown(g);
    const pos = list.indexOf(g);
    $("dPrev").disabled = pos <= 0;
    $("dNext").disabled = pos < 0 || pos === list.length - 1;
  }

  function pick(id) {
    selId = id;
    const list = visible();
    layout();
    updateBg();
    renderThumbs(list);
    renderDetail(list);
  }

  function step(d) {
    const list = visible();
    if (!list.length) return;
    const i = list.findIndex((g) => g.id === selId);
    pick(list[(i + d + list.length) % list.length].id);
  }

  function render() {
    const list = visible();
    countEl.textContent = list.length + " game";
    if (!list.some((g) => g.id === selId)) selId = list.length ? list[0].id : null;

    cardEls.clear();
    prevOff.clear();
    const empty = $("gridEmpty");
    empty.hidden = list.length > 0;
    empty.textContent = data.length
      ? "Tidak ada game yang cocok."
      : "Belum ada game. Tekan \u201CTambah Game\u201D untuk membuat yang pertama.";
    grid.replaceChildren(
      ...list.map((g) => {
        const c = makeCard(g);
        cardEls.set(g.id, c);
        return c;
      }),
    );
    layout();
    updateBg();
    renderThumbs(list);
    renderDetail(list);
  }

  // tombol di panel
  $("dShow").addEventListener("change", (e) => {
    const g = current();
    if (!g) return;
    g.show = e.target.checked;
    markDirty();
    render();
  });
  $("dPrev").addEventListener("click", () => current() && move(current(), -1));
  $("dNext").addEventListener("click", () => current() && move(current(), 1));
  $("dEdit").addEventListener("click", () => current() && openForm(current()));
  $("dDelete").addEventListener("click", () => current() && remove(current()));
  saveBtn.addEventListener("click", () => persist("Tersimpan. Beranda sudah diperbarui."));

  $("slSearch").addEventListener("input", (e) => {
    query = e.target.value.trim().toLowerCase();
    render();
  });

  // Panah kiri/kanan, tombol di sisi carousel, dan geser jari memutar pilihan
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea")) return;
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else return;
    e.preventDefault();
  });
  $("cvNext").addEventListener("click", () => step(1));
  $("cvPrev").addEventListener("click", () => step(-1));
  let touchX = null;
  grid.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  grid.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  });
  // muat semua gambar latar di awal supaya latar berganti mulus (crossfade)
  [...new Set(data.map((g) => g.bg || g.icon).filter(Boolean))].forEach((src) => {
    const img = new Image();
    img.src = src;
  });

  /* ===== Form Tambah / Edit (markup ada di admin.html) ===== */
  const formRoot = $("formRoot");
  const f = { title: $("fTitle"), tagline: $("fTagline"), url: $("fUrl"), icon: $("fIcon"), bg: $("fBg") };
  const errEl = $("fError");
  let editId = null;

  function openForm(game) {
    editId = game ? game.id : null;
    f.title.value = game ? game.title : "";
    f.tagline.value = game && game.tagline ? game.tagline : "";
    f.url.value = game && game.url ? game.url : "";
    f.icon.value = game && game.icon ? game.icon : "";
    f.bg.value = game && game.bg ? game.bg : "";
    $("fHeading").textContent = game ? "Edit Game" : "Tambah Game";
    $("fSubmit").textContent = game ? "Simpan Edit" : "Tambah Game";
    errEl.textContent = "";
    formRoot.classList.add("open");
    formRoot.setAttribute("aria-hidden", "false");
    f.title.focus();
  }

  function closeForm() {
    formRoot.classList.remove("open");
    formRoot.setAttribute("aria-hidden", "true");
  }

  $("fClose").addEventListener("click", closeForm);
  $("fCancel").addEventListener("click", closeForm);
  formRoot.addEventListener("click", (e) => {
    if (e.target === formRoot) closeForm();
  });
  formRoot.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      closeForm();
    }
  });

  function urlOk(u) {
    if (!u) return true;
    if (/[\u0000-\u001f\u007f]/.test(u)) return false;
    if (/^[a-z][a-z0-9+.\-]*:/i.test(u)) return /^https?:\/\//i.test(u);
    return u.indexOf("//") !== 0;
  }

  $("fForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = f.title.value.trim();
    const url = f.url.value.trim();
    if (!title) {
      errEl.textContent = "Judul wajib diisi.";
      f.title.focus();
      return;
    }
    if (!urlOk(url)) {
      errEl.textContent =
        "URL game tidak valid. Gunakan http(s):// atau path seperti assets/NamaGame/index.html.";
      f.url.focus();
      return;
    }

    const v = {
      title,
      tagline: f.tagline.value.trim() || (url ? "" : "COMING SOON"),
      url: url || null,
      icon: f.icon.value.trim() || undefined,
      bg: f.bg.value.trim() || undefined,
    };

    if (editId) {
      const g = data.find((x) => x.id === editId);
      Object.assign(g, v);
      if (!v.icon) delete g.icon;
      if (!v.bg) delete g.bg;
    } else {
      const id = "game-" + Date.now().toString(36);
      selId = id;
      filter = "all";
      query = "";
      $("slSearch").value = "";
      data.push({
        id,
        letter: title.charAt(0).toUpperCase(),
        color: ["#3da5ff", "#3da5ff"],
        show: true,
        ...v,
      });
    }
    if (await persist()) {
      closeForm();
      render();
    }
  });

  $("addBtn").addEventListener("click", () => openForm(null));

  $("resetBtn").addEventListener("click", async () => {
    if (!confirm("Kembalikan daftar game ke default?")) return;
    const backup = data;
    data = DEFAULT_GAMES.map((g) => ({ ...g, show: true }));
    if (await persist("Daftar game dikembalikan ke default.", true)) {
      if (typeof Notif !== "undefined")
        Notif.add({ type: "reset", text: "Daftar game dikembalikan ke pengaturan awal" });
      render();
    } else {
      data = backup;
    }
  });

  render();

  // pastikan sesi admin masih berlaku di server
  GerrAPI.request("auth")
    .then((out) => {
      if (!out.user || out.user.role !== "admin") {
        sessionStorage.removeItem(ROLE_KEY);
        location.replace("login.html");
      }
    })
    .catch((e) => say(e.message, true));
})();
