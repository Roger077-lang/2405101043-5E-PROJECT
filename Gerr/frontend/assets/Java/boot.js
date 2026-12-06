/* boot.js - mengambil daftar game dari API (JSON), lalu memuat skrip halaman secara berurutan.
   Dipakai di HTML:
     <script src="assets/Java/api.js"></script>
     <script src="assets/Java/boot.js" data-scripts="assets/Java/games.js,assets/Java/storage.js,..."></script>
   Bila API/database tidak tersedia, games.js memakai DEFAULT_GAMES sebagai cadangan. */
(function () {
  const scripts = (document.currentScript.dataset.scripts || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  function load(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Gagal memuat " + src));
      document.body.appendChild(s);
    });
  }

  async function loadGames() {
    try {
      const list = await GerrAPI.request("games");
      if (Array.isArray(list)) {
        window.__GAMES__ = list;
        window.__GAMES_SOURCE__ = "api";
        return;
      }
    } catch (e) {
      console.warn("[boot] API game tidak tersedia, memakai data cadangan:", e.message);
    }
    window.__GAMES_SOURCE__ = "fallback";
  }

  (async () => {
    await loadGames();
    for (const src of scripts) {
      try {
        await load(src);
      } catch (e) {
        console.error(e.message);
        break;
      }
    }
  })();
})();
