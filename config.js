// =========================================================================
// KONFIGURASI API GOOGLE APPS SCRIPT (UBAH LINK /exec DI BAWAH INI)
// =========================================================================
const APPS_SCRIPT_API_URL = "https://script.google.com/macros/s/AKfycbymtFjYLOiB4LDPfVHVpCIw-ExnY2z8hNjNCaQ-oI9fykjptEqr4duRUPOLhLafeXVWYA/exec";

// =========================================================================
// JEMBATAN OTOMATIS FRONTEND (GITHUB / VERCEL) -> GOOGLE APPS SCRIPT
// =========================================================================
(function () {
  function createRunner(successHandler, failureHandler) {
    const runner = {
      withSuccessHandler: function (fn) {
        return createRunner(fn, failureHandler);
      },
      withFailureHandler: function (fn) {
        return createRunner(successHandler, fn);
      }
    };

    return new Proxy(runner, {
      get: function (target, prop) {
        if (prop in target) return target[prop];
        return function () {
          const args = Array.prototype.slice.call(arguments);

          if (!APPS_SCRIPT_API_URL || APPS_SCRIPT_API_URL.includes("PASTE_DEPLOYMENT_ID_ANDA")) {
            const err = new Error("URL Apps Script belum diisi di file config.js!");
            if (typeof failureHandler === "function") failureHandler(err);
            else alert(err.message);
            return;
          }

          // Gunakan text/plain agar tidak memicu CORS preflight di Google Apps Script
          fetch(APPS_SCRIPT_API_URL, {
            method: "POST",
            redirect: "follow",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: String(prop), args: args })
          })
            .then(function (resp) {
              return resp.text().then(function (txt) {
                let json;
                try {
                  json = JSON.parse(txt);
                } catch (e) {
                  throw new Error("Respon server tidak valid. Pastikan Web App Apps Script sudah di-deploy (Execute as: Me, Who has access: Anyone).");
                }
                if (!resp.ok || !json || json.ok === false) {
                  throw new Error((json && json.error) ? json.error : ("HTTP " + resp.status));
                }
                return json.data;
              });
            })
            .then(function (data) {
              if (typeof successHandler === "function") successHandler(data);
            })
            .catch(function (err) {
              if (typeof failureHandler === "function") {
                failureHandler(err);
              } else {
                console.error("API Error [" + String(prop) + "]:", err);
                alert("Kendala koneksi API: " + (err && err.message ? err.message : err));
              }
            });
        };
      }
    });
  }

  // Aktifkan otomatis saat dibuka dari GitHub / Vercel
  if (typeof window.google === "undefined" || !window.google.script || !window.google.script.run) {
    window.google = window.google || {};
    window.google.script = window.google.script || {};
    window.google.script.run = createRunner(null, null);
  }
})();
