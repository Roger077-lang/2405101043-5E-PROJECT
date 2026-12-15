(function () {
  const host = document.getElementById("topbar");
  if (!host) return;

  const page = host.dataset.page;

  const tabs = [
    { id: "home", label: "Home", href: "Beranda.html" },
    { id: "history", label: "History", href: "History.html" },
    { id: "games", label: "Games", href: "All%20Games.html" },
  ];

  // Ikon SVG bergaya Lucide: ikut warna teks dan tetap tajam di semua ukuran layar
  const svg = (paths) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
  const ICON_SEARCH = svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>');
  const ICON_BELL = svg(
    '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  );

  host.className = "topbar";
  host.innerHTML = `

    <nav class="tabs">
      ${tabs
        .map(
          (t) =>
            `<a href="${t.href}" class="tab${t.id === page ? " active" : ""}">${t.label}</a>`,
        )
        .join("")}
    </nav>
    <div class="top-right">
      ${host.dataset.search === "off" ? "" : `<button class="icon-btn" id="searchBtn" type="button" aria-label="Cari" title="Cari">${ICON_SEARCH}</button>`}
      <button class="icon-btn" id="notifBtn" type="button" aria-label="Notifikasi" title="Notifikasi">${ICON_BELL}</button>
      <div class="avatar" id="avatarBtn"></div>
      <span class="clock" id="clock">--:--</span>
    </div>`;

  const av = document.getElementById("avatarBtn");
  const right = host.querySelector(".top-right");
  if (!av || !host) return;

  const role = sessionStorage.getItem("gerr:role");
  const name =
    role === "admin"
      ? "Admin"
      : role === "user"
        ? sessionStorage.getItem("gerr:name") || "User"
        : "Guest";

  let pic = null;
  try {
    pic = JSON.parse(sessionStorage.getItem("gerr:avatar"));
  } catch (e) {}
  if (!pic || (!pic.img && !pic.text)) {
    pic = role === "admin" ? { img: "assets/Foto/LogoH.png" } : { text: "G" };
  }
  if (pic.img) {
    const img = document.createElement("img");
    img.src = pic.img;
    img.alt = "";
    av.appendChild(img);
    av.classList.add("has-img");
  } else {
    av.textContent = pic.text;
    av.classList.add("letter");
  }

  const menu = document.createElement("div");
  menu.className = "user-menu";
  menu.hidden = true;
  menu.innerHTML =
    `<p class="um-label">Masuk sebagai</p>
     <p class="um-name">${name}</p>` +
    (role === "admin"
      ? `<a class="um-btn" href="admin.html">Panel Admin</a>`
      : "") +
    `<button type="button" class="um-btn um-out">Logout</button>`;
  host.appendChild(menu);

  av.style.cursor = "pointer";
  av.addEventListener("click", (e) => {
    e.stopPropagation();
    menu.hidden = !menu.hidden;
  });
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) menu.hidden = true;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") menu.hidden = true;
  });

  menu.querySelector(".um-out").addEventListener("click", () => {
    const done = () => {
      sessionStorage.removeItem("gerr:role");
      sessionStorage.removeItem("gerr:avatar");
      sessionStorage.removeItem("gerr:name");
      location.href = "login.html";
    };
    // admin: akhiri juga sesi di server (bila API tersedia)
    if (role !== "guest" && window.GerrAPI) {
      GerrAPI.request("auth", { method: "POST", data: { action: "logout" } })
        .catch(() => {})
        .finally(done);
    } else {
      done();
    }
  });
})();
