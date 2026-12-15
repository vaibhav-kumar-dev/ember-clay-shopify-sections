/* Ember & Clay sections: shared cart helper. Adds items with the AJAX Cart API,
   refreshes the free shipping bars and fires an "ec:cart" event that the
   theme's cart drawer or cart count can listen for. */
(function () {
  if (window.ECCart) return;

  var root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || "/";
  var preview = { item_count: 0, total_price: 0 };

  function money(cents) {
    var currency = (window.Shopify && window.Shopify.currency && window.Shopify.currency.active) || "USD";
    return new Intl.NumberFormat(document.documentElement.lang || "en-US", { style: "currency", currency: currency }).format(cents / 100);
  }

  function updateShipping(total) {
    document.querySelectorAll("[data-ec-ship]").forEach(function (el) {
      var goal = Number(el.getAttribute("data-threshold")) || 7500;
      var left = goal - total;
      el.querySelector("[data-ship-fill]").style.width = Math.min(100, Math.round((total * 100) / goal)) + "%";
      el.querySelector("[data-ship-text]").innerHTML = left > 0
        ? "Spend <b>" + money(left) + "</b> more for free shipping"
        : "Your order ships free";
    });
  }

  function announce(cart) {
    updateShipping(cart.total_price);
    document.dispatchEvent(new CustomEvent("ec:cart", { detail: cart }));
    return cart;
  }

  function add(addUrl, items) {
    // The GitHub preview has no Shopify cart, so it keeps a pretend one.
    if (window.EC_PREVIEW) {
      items.forEach(function (i) {
        preview.item_count += i.quantity || 1;
        preview.total_price += (i.price || 0) * (i.quantity || 1);
      });
      return new Promise(function (ok) { setTimeout(function () { ok(announce(Object.assign({}, preview))); }, 350); });
    }
    var body = {
      items: items.map(function (i) {
        var line = { id: Number(i.id), quantity: i.quantity || 1 };
        if (i.properties) line.properties = i.properties;
        return line;
      }),
    };
    return fetch((addUrl || root + "cart/add") + ".js", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    })
      .then(function (r) {
        return r.json().then(function (data) {
          if (!r.ok) throw new Error(data.description || data.message || "Could not add to cart");
          return data;
        });
      })
      .then(function () { return fetch(root + "cart.js").then(function (r) { return r.json(); }); })
      .then(announce);
  }

  window.ECCart = { add: add, money: money };
})();
