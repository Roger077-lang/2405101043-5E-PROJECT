(function () {
  const $ = (id) => document.getElementById(id);
  const form = $("rg"), msg = $("rgMsg"), btn = $("rgBtn"), av = $("rgAv");
  const nama = $("rgNama"), user = $("rgUser"), pass = $("rgPass"), pass2 = $("rgPass2");
  let busy = false;

  const initial = () => (nama.value.trim()[0] || "?").toUpperCase();
  nama.addEventListener("input", () => (av.textContent = initial()));
  user.addEventListener("input", () => (user.value = user.value.toLowerCase()));

  function say(text, ok) {
    msg.textContent = text || "";
    msg.classList.toggle("ok", !!ok);
  }

  function check() {
    if (nama.value.trim().length < 2) return ["Nama minimal 2 karakter.", nama];
    if (!/^[a-z0-9_]{3,30}$/.test(user.value))
      return ["Username 3-30 karakter: huruf kecil, angka, atau _.", user];
    if (pass.value.length < 8) return ["Password minimal 8 karakter.", pass];
    if (pass.value !== pass2.value) return ["Konfirmasi password tidak sama.", pass2];
    return null;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (busy) return;
    const bad = check();
    if (bad) {
      say(bad[0]);
      bad[1].focus();
      return;
    }
    busy = true;
    btn.disabled = true;
    say("Mendaftarkan...", true);
    // data disimpan di server (PHP + PostgreSQL, tabel users)
    GerrAPI.request("auth", {
      method: "POST",
      data: {
        action: "register",
        nama: nama.value.trim(),
        username: user.value,
        password: pass.value,
        password2: pass2.value,
      },
    })
      .then((res) => {
        sessionStorage.setItem("gerr:role", "user");
        sessionStorage.setItem("gerr:name", (res.user && res.user.nama) || nama.value.trim());
        sessionStorage.setItem("gerr:avatar", JSON.stringify({ text: initial() }));
        say("Akun berhasil dibuat. Masuk...", true);
        setTimeout(() => (location.href = "Beranda.html"), 700);
      })
      .catch((err) => {
        say(err.message || "Pendaftaran gagal.");
        busy = false;
        btn.disabled = false;
      });
  });

  const clock = $("clock");
  (function t() {
    clock.textContent = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    setTimeout(t, 10000);
  })();
})();
