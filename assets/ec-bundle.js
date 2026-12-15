/* Bundle builder: live totals, savings tiers and one add-to-cart for the set. */
(function () {
  function init(root) {
    var tiers = JSON.parse(root.getAttribute("data-tiers") || "[]").sort(function (a, b) { return a.qty - b.qty; });
    var max = Number(root.getAttribute("data-max")) || 4;
    var name = root.getAttribute("data-bundle-name") || "bundle";
    var boxes = [].slice.call(root.querySelectorAll('input[type="checkbox"]'));
    var soldOut = boxes.map(function (b) { return b.disabled; });
    var q = function (s) { return root.querySelector(s); };
    var money = window.ECCart.money;
    var minimum = tiers.length ? tiers[0].qty : 2;

    function pctFor(n) {
      var pct = 0;
      tiers.forEach(function (t) { if (n >= t.qty) pct = t.pct; });
      return pct;
    }

    function picked() { return boxes.filter(function (b) { return b.checked; }); }

    function render() {
      var sel = picked();
      var n = sel.length;
      var sub = sel.reduce(function (s, b) { return s + Number(b.getAttribute("data-price")); }, 0);
      var pct = pctFor(n);
      var save = Math.round((sub * pct) / 100);

      boxes.forEach(function (b, i) { b.disabled = soldOut[i] || (!b.checked && n >= max); });
      q("[data-count]").textContent = n ? n + " of " + max + " pieces picked" : "Pick up to " + max + " pieces";
      q("[data-list]").innerHTML = "";
      sel.forEach(function (b) {
        var li = document.createElement("li");
        li.innerHTML = "<span></span><span></span>";
        li.firstChild.textContent = b.getAttribute("data-title");
        li.lastChild.textContent = money(Number(b.getAttribute("data-price")));
        q("[data-list]").appendChild(li);
      });
      q("[data-subtotal]").textContent = money(sub);
      q("[data-save-row]").hidden = save === 0;
      q("[data-save]").textContent = "−" + money(save) + " (" + pct + "%)";
      q("[data-total]").textContent = money(sub - save);

      var next = tiers.filter(function (t) { return t.qty > n; })[0];
      q("[data-hint]").textContent = next
        ? "Add " + (next.qty - n) + " more " + (next.qty - n === 1 ? "piece" : "pieces") + " to save " + next.pct + "%."
        : "Best saving unlocked.";
      root.querySelectorAll("[data-tier]").forEach(function (li, i) { li.classList.toggle("is-on", tiers[i] && n >= tiers[i].qty); });
      q("[data-add]").disabled = n < minimum;
    }

    root.addEventListener("change", function (e) {
      if (e.target.matches('input[type="checkbox"]')) { q("[data-msg]").textContent = ""; render(); }
    });

    q("[data-add]").addEventListener("click", function () {
      var sel = picked();
      var btn = this;
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Adding";
      window.ECCart.add(root.getAttribute("data-cart-add"), sel.map(function (b) {
        return { id: b.value, quantity: 1, price: Number(b.getAttribute("data-price")), properties: { _bundle: name } };
      }))
        .then(function () {
          q("[data-msg]").textContent = "Added " + sel.length + " pieces. Your saving shows at checkout.";
        })
        .catch(function (err) {
          q("[data-msg]").textContent = err.message;
        })
        .then(function () { btn.textContent = label; render(); });
    });

    render();
  }

  function boot() { document.querySelectorAll("[data-ec-bundle]").forEach(init); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  document.addEventListener("shopify:section:load", boot);
})();
