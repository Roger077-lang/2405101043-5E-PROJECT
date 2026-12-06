/* api.js - klien API Gerr (pola sama seperti TopUpAPI): token CSRF + fetch JSON.
   Contoh:  const games = await GerrAPI.request("games");
            await GerrAPI.request("games", { method: "PUT", data: { games } }); */
window.GerrAPI = (() => {
  const url = "../backend/api/index.php"; // sesuaikan bila nama folder berbeda
  let token = "";

  function problem(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
  }

  async function call(resource, { method = "GET", data, query = {} } = {}) {
    const qs = new URLSearchParams({ resource, ...query });
    const headers = { Accept: "application/json" };
    if (method !== "GET") headers["X-CSRF-Token"] = token;
    if (data) headers["Content-Type"] = "application/json";

    let response;
    try {
      response = await fetch(`${url}?${qs}`, {
        method,
        headers,
        credentials: "same-origin",
        cache: "no-store",
        body: data ? JSON.stringify(data) : undefined,
      });
    } catch (e) {
      throw problem("Server tidak dapat dihubungi. Pastikan Apache (XAMPP) dan PostgreSQL berjalan.", 0);
    }

    let out;
    try {
      out = await response.json();
    } catch (e) {
      throw problem("Respons server tidak valid. Buka situs lewat http://localhost/... (XAMPP), bukan Live Server.", response.status);
    }
    if (!response.ok) throw problem(out.error || "Permintaan gagal.", response.status);
    if (out && out.token) token = out.token;
    return out;
  }

  async function init() {
    const out = await call("csrf");
    token = out.token || "";
  }

  async function request(resource, options = {}) {
    if ((options.method || "GET") !== "GET" && !token) await init();
    return call(resource, options);
  }

  return {
    init,
    request,
    get token() {
      return token;
    },
  };
})();
