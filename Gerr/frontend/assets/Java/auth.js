if (document.body.classList.contains("page-login"))
  (function () {
    const KEY = "gerr:role";
    const AVATAR_KEY = "gerr:avatar";
    const users = [...document.querySelectorAll(".user[data-role]")];
    const pw = document.getElementById("pw"),
      pass = document.getElementById("pass"),
      err = document.getElementById("err");
    const usersBox = document.getElementById("users");
    const count = users.length;
    const half = Math.floor(count / 2);
    let cur = Math.max(
      0,
      users.findIndex((u) => u.classList.contains("sel")),
    );
    let prevOff = [];
    let busy = false;

    function layout() {
      users.forEach((u, k) => {
        const off = ((((k - cur + half) % count) + count) % count) - half;
        const abs = Math.abs(off);
        const wrap = prevOff[k] !== undefined && Math.abs(off - prevOff[k]) > 1;
        if (wrap) u.classList.add("jump");
        u.style.setProperty("--off", off);
        u.style.setProperty("--abs", abs);
        u.style.setProperty("--s", Math.max(0.45, 1 - 0.28 * abs));
        u.style.setProperty("--o", abs > 2 ? 0 : 1 - 0.4 * abs);
        u.style.zIndex = 10 - abs;
        u.style.pointerEvents = abs > 2 ? "none" : "auto";
        if (wrap) {
          void u.offsetWidth;
          u.classList.remove("jump");
        }
        prevOff[k] = off;
      });
    }

    function pick(i) {
      cur = ((i % count) + count) % count;
      users.forEach((u, k) => u.classList.toggle("sel", k === cur));
      layout();
      const admin = users[cur].dataset.role === "admin";
      pw.classList.toggle("on", admin);
      err.textContent = "";
      if (admin) setTimeout(() => pass.focus(), 0);
      else pass.blur();
    }

    function saveAvatar(user) {
      const av = user.querySelector(".av");
      const img = av && av.querySelector("img");
      const data = img
        ? { img: img.getAttribute("src") }
        : { text: av ? av.textContent.trim() : "" };
      sessionStorage.setItem(AVATAR_KEY, JSON.stringify(data));
    }

    function enter() {
      const role = users[cur].dataset.role;
      if (role === "guest") {
        sessionStorage.setItem(KEY, "guest");
        saveAvatar(users[cur]);
        location.href = "Beranda.html";
        return;
      }
      if (role !== "admin") return;
      if (document.activeElement !== pass) {
        pass.focus();
        return;
      }
      if (busy) return;
      busy = true;
      err.textContent = "";
      // password dicek di server (PHP + PostgreSQL), bukan lagi di file JavaScript ini
      GerrAPI.request("auth", {
        method: "POST",
        data: { action: "login", username: "admin", password: pass.value },
      })
        .then(() => {
          sessionStorage.setItem(KEY, "admin");
          saveAvatar(users[cur]);
          location.href = "admin.html";
        })
        .catch((e) => {
          err.textContent = e.message || "Password salah.";
          pass.select();
        })
        .finally(() => {
          busy = false;
        });
    }

    users.forEach((u, k) =>
      u.addEventListener("click", (e) => {
        if (e.target.closest(".pw")) return;
        if (k === cur && u.dataset.role === "guest") enter();
        else pick(k);
      }),
    );

    let touchX = null;
    usersBox.addEventListener(
      "touchstart",
      (e) => (touchX = e.touches[0].clientX),
      { passive: true },
    );
    usersBox.addEventListener("touchend", (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 40) pick(cur + (dx < 0 ? 1 : -1));
    });
    pick(cur);
    pw.addEventListener("submit", (e) => {
      e.preventDefault();
      enter();
    });
    document.addEventListener("keydown", (e) => {
      if (e.target === pass) {
        if (e.key === "Escape")
          return pick(users.findIndex((u) => u.dataset.role === "guest"));
        if (pass.value !== "" || !e.key.startsWith("Arrow")) return;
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
  })();
