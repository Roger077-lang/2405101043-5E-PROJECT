if (document.body.classList.contains("page-login") && !document.body.classList.contains("page-register"))
  (function () {
    const KEY = "gerr:role";
    const AVATAR_KEY = "gerr:avatar";
    const NAME_KEY = "gerr:name";
    const users = [...document.querySelectorAll(".user[data-role]")];
    const usersBox = document.getElementById("users");
    const count = users.length;
    const half = Math.floor(count / 2);
    let cur = Math.max(0, users.findIndex((u) => u.classList.contains("sel")));
    let prevOff = [];
    let busy = false;

    const role = () => users[cur].dataset.role;
    const formOf = (u) => u.querySelector(".pw");
    const fieldsOf = (u) => [...u.querySelectorAll(".pw input")];
    const errOf = (u) => u.querySelector(".pw p");

    function layout() {
      users.forEach((u, k) => {
        const off = ((((k - cur + half) % count) + count) % count) - half;
        const abs = Math.abs(off);
        const wrap = prevOff[k] !== undefined && Math.abs(off - prevOff[k]) > 1;
        if (wrap) u.classList.add("jump");
        u.style.setProperty("--off", off);
        u.style.setProperty("--abs", abs);
        u.style.setProperty("--s", Math.max(0.45, 1 - 0.28 * abs));
        u.style.setProperty("--o", abs >= 2 ? 0 : 1 - 0.4 * abs);
        u.style.zIndex = 10 - abs;
        u.style.pointerEvents = abs >= 2 ? "none" : "auto";
        if (wrap) {
          void u.offsetWidth;
          u.classList.remove("jump");
        }
        prevOff[k] = off;
      });
    }

    function pick(i) {
      cur = ((i % count) + count) % count;
      users.forEach((u, k) => {
        u.classList.toggle("sel", k === cur);
        const f = formOf(u);
        if (f) {
          f.classList.toggle("on", k === cur);
          errOf(u).textContent = "";
        }
      });
      layout();
      // pindah kartu: tutup keyboard yang masih terbuka, tetapi JANGAN langsung membuka keyboard
      // di kartu baru. Keyboard baru muncul saat pengguna mengetuk kolom isian sendiri.
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }

    function saveAvatar(user) {
      const av = user.querySelector(".av");
      const img = av && av.querySelector("img");
      const data = img
        ? { img: img.getAttribute("src") }
        : { text: av ? av.textContent.trim() : "" };
      sessionStorage.setItem(AVATAR_KEY, JSON.stringify(data));
    }

    function login(card, username, password, fail) {
      if (busy) return;
      busy = true;
      const btn = card.querySelector(".pw-btn");
      if (btn) btn.disabled = true;
      errOf(card).textContent = "";
      // username & password dicek di server (PHP + PostgreSQL, tabel users)
      GerrAPI.request("auth", {
        method: "POST",
        data: { action: "login", username, password },
      })
        .then((res) => {
          const u = res.user || {};
          if (u.role === "admin") {
            sessionStorage.setItem(KEY, "admin");
            saveAvatar(users.find((x) => x.dataset.role === "admin"));
            location.href = "admin.html";
            return;
          }
          sessionStorage.setItem(KEY, "user");
          sessionStorage.setItem(NAME_KEY, u.nama || username);
          sessionStorage.setItem(
            AVATAR_KEY,
            JSON.stringify({ text: (u.nama || username).trim()[0].toUpperCase() }),
          );
          location.href = "Beranda.html";
        })
        .catch((e) => {
          errOf(card).textContent = e.message || fail;
          const f = fieldsOf(card);
          f[f.length - 1].select();
        })
        .finally(() => {
          busy = false;
          if (btn) btn.disabled = false;
        });
    }

    function enter(fromForm) {
      const card = users[cur];
      const r = role();
      if (r === "guest") {
        sessionStorage.setItem(KEY, "guest");
        saveAvatar(card);
        location.href = "Beranda.html";
        return;
      }
      if (r === "add") {
        location.href = "register.html";
        return;
      }
      const f = fieldsOf(card);
      if (!f.length) return;
      // tombol Enter di keyboard saat fokus belum di kartu: arahkan ke kolom pertama.
      // Ketukan tombol "Masuk" (fromForm) langsung mencoba masuk.
      if (!fromForm && !card.contains(document.activeElement)) {
        f[0].focus();
        return;
      }
      if (r === "admin") {
        if (!f[0].value) {
          errOf(card).textContent = "Isi password.";
          f[0].focus();
          return;
        }
        login(card, "admin", f[0].value, "Password salah.");
      } else {
        const name = f[0].value.trim().toLowerCase();
        if (!name || !f[1].value) {
          errOf(card).textContent = "Isi username dan password.";
          (name ? f[1] : f[0]).focus();
          return;
        }
        login(card, name, f[1].value, "Username atau password salah.");
      }
    }

    users.forEach((u, k) =>
      u.addEventListener("click", (e) => {
        if (e.target.closest(".pw")) return;
        if (k === cur && ["guest", "add"].includes(u.dataset.role)) enter();
        else pick(k);
      }),
    );
    users.forEach((u) => {
      const f = formOf(u);
      if (f)
        f.addEventListener("submit", (e) => {
          e.preventDefault();
          enter(true);
        });
    });

    let touchX = null;
    usersBox.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), {
      passive: true,
    });
    usersBox.addEventListener("touchend", (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 40) pick(cur + (dx < 0 ? 1 : -1));
    });
    pick(cur);

    document.addEventListener("keydown", (e) => {
      if (e.target.matches(".pw input")) {
        if (e.key === "Enter") {
          e.preventDefault();
          return enter(true);
        }
        if (e.key === "Escape")
          return pick(users.findIndex((u) => u.dataset.role === "guest"));
        if (e.target.value !== "" || !e.key.startsWith("Arrow")) return;
        e.preventDefault();
      }
      if (e.key === "ArrowRight") pick(cur + 1);
      if (e.key === "ArrowLeft") pick(cur - 1);
      if (e.key === "Enter") {
        e.preventDefault();
        enter();
      }
    });

    const clock = document.getElementById("clock");
    (function t() {
      clock.textContent = new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      });
      setTimeout(t, 10000);
    })();
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem(AVATAR_KEY);
    sessionStorage.removeItem(NAME_KEY);
  })();
