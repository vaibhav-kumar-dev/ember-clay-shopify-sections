/* Shoppable scene: hotspot popovers with add to cart. */
(function () {
  function closeAll(root, keep) {
    root.querySelectorAll('.ec-spot__dot[aria-expanded="true"]').forEach(function (dot) {
      if (dot === keep) return;
      dot.setAttribute("aria-expanded", "false");
      document.getElementById(dot.getAttribute("aria-controls")).hidden = true;
    });
  }

  function init(root) {
    if (root.hasAttribute("data-ready")) return;
    root.setAttribute("data-ready", "");
    root.addEventListener("click", function (e) {
      var dot = e.target.closest(".ec-spot__dot");
      if (dot) {
        var open = dot.getAttribute("aria-expanded") === "true";
        closeAll(root, dot);
        dot.setAttribute("aria-expanded", String(!open));
        document.getElementById(dot.getAttribute("aria-controls")).hidden = open;
        return;
      }
      var add = e.target.closest("[data-add-variant]");
      if (add) {
        add.disabled = true;
        add.textContent = "Adding";
        window.ECCart.add(root.getAttribute("data-cart-add"), [{ id: add.getAttribute("data-add-variant"), quantity: 1, price: Number(add.getAttribute("data-price")) }])
          .then(function () { add.textContent = "Added"; })
          .catch(function () { add.textContent = "Try again"; add.disabled = false; });
        return;
      }
      if (!e.target.closest(".ec-pop")) closeAll(root);
    });
    document.addEventListener("click", function (e) { if (!root.contains(e.target)) closeAll(root); });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var open = root.querySelector('.ec-spot__dot[aria-expanded="true"]');
      closeAll(root);
      if (open) open.focus();
    });
  }

  function boot() { document.querySelectorAll("[data-ec-scene]").forEach(init); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  document.addEventListener("shopify:section:load", boot);
})();
