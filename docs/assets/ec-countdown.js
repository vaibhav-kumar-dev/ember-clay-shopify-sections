/* Countdown bar: live clock, hides itself when the sale ends or when closed. */
(function () {
  function pad(n) { return String(n).padStart(2, "0"); }

  function init(el) {
    if (el.hasAttribute("data-ready")) return;
    el.setAttribute("data-ready", "");
    var key = el.getAttribute("data-key");
    try { if (sessionStorage.getItem(key) === "closed") { el.remove(); return; } } catch (e) { /* storage blocked */ }
    el.querySelector("[data-dismiss]").addEventListener("click", function () {
      try { sessionStorage.setItem(key, "closed"); } catch (e) { /* storage blocked */ }
      el.remove();
    });

    var end = Date.parse(el.getAttribute("data-ends"));
    var clock = el.querySelector("[data-clock]");
    if (isNaN(end)) return;
    function tick() {
      var left = end - Date.now();
      if (left <= 0) { el.remove(); return false; }
      var d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24, m = Math.floor(left / 6e4) % 60, s = Math.floor(left / 1e3) % 60;
      clock.textContent = (d ? d + "d " : "") + pad(h) + ":" + pad(m) + ":" + pad(s) + " left";
      return true;
    }
    if (tick()) {
      var timer = setInterval(function () { if (!tick()) clearInterval(timer); }, 1000);
    }
  }

  function boot() { document.querySelectorAll("[data-ec-countdown]").forEach(init); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  document.addEventListener("shopify:section:load", boot);
})();
