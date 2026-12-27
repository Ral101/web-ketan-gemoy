const WA_TOKO = "62895372774329";
const HARGA_MANGGA = 2000;
const TOPPING = { Keju: 1000, Oreo: 1000 };

const products = [
  { id: "original", name: "Original", price: 8000 },
  { id: "milo", name: "Milo", price: 10000 },
  { id: "tiramisu", name: "Tiramisu", price: 10000 },
  { id: "choco-crunchy", name: "Choco Crunchy", price: 10000 },
];

const cart = []; // { key, name, image, topping: [], price, qty }

const $ = (id) => document.getElementById(id);
const rupiah = (angka) => "Rp " + angka.toLocaleString("id-ID");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Animasi ---------- */

function animate(el, keyframes, options) {
  if (!reducedMotion.matches) return el.animate(keyframes, options);
}

function squish(el) {
  animate(el, [
    { scale: "1 1" },
    { scale: "1.14 0.82", offset: 0.2 },
    { scale: "0.93 1.09", offset: 0.45 },
    { scale: "1.04 0.96", offset: 0.7 },
    { scale: "1 1" },
  ], { duration: 600, easing: "ease-out" });
}

// Harga berjalan dari angka lama ke angka baru.
function countTo(el, target) {
  const start = Number(el.dataset.value ?? target);
  el.dataset.value = target;
  cancelAnimationFrame(el.frame);
  if (reducedMotion.matches || start === target) {
    el.textContent = rupiah(target);
    return;
  }
  const begin = performance.now();
  const step = (now) => {
    const t = Math.min(Math.max((now - begin) / 350, 0), 1);
    el.textContent = rupiah(Math.round((start + (target - start) * t) / 100) * 100);
    if (t < 1) el.frame = requestAnimationFrame(step);
  };
  el.frame = requestAnimationFrame(step);
}

function flyToCart(photo) {
  const from = photo.getBoundingClientRect();
  const to = $("cartCount").getBoundingClientRect();
  const copy = document.createElement("img");
  copy.src = photo.currentSrc || photo.src;
  copy.alt = "";
  copy.className = "flying";
  Object.assign(copy.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" });

  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  const y = to.top + to.height / 2 - (from.top + from.height / 2);
  const flight = animate(copy, [
    { transform: "none" },
    { transform: `translate(${x * 0.45}px, ${y * 0.75 - 40}px) scale(0.5)`, offset: 0.55 },
    { transform: `translate(${x}px, ${y}px) scale(0.08)` },
  ], { duration: 650, easing: "cubic-bezier(0.4, 0, 0.3, 1)" });

  if (!flight) return;
  document.body.append(copy);
  flight.onfinish = () => {
    copy.remove();
    squish($("cartCount"));
  };
}

/* ---------- Menu ---------- */

function renderMenu() {
  $("menuList").innerHTML = products.map((p) => `
    <article class="item" data-id="${p.id}">
      <div class="photo">
        <img src="img/${p.id}.webp" alt="Ketan ${p.name}" width="640" height="640">
        <img class="with-mango" src="img/${p.id}-mangga.webp" alt="" width="640" height="640">
      </div>
      <div>
        <h3>${p.name}</h3>
        <p class="price">${rupiah(p.price)}</p>
        <fieldset class="options">
          <legend class="visually-hidden">Tambahan untuk ${p.name}</legend>
          <label class="chip"><input type="checkbox" name="mangga"><span>Mangga +2rb</span></label>
          ${Object.keys(TOPPING).map((t) => `<label class="chip"><input type="checkbox" name="topping" value="${t}"><span>${t} +1rb</span></label>`).join("")}
        </fieldset>
        <button class="button add" type="button" aria-label="Tambah ${p.name} ke keranjang">Tambah</button>
      </div>
    </article>`).join("");
}

function readChoice(item) {
  const product = products.find((p) => p.id === item.dataset.id);
  const mangga = item.querySelector("[name=mangga]").checked;
  const topping = [...item.querySelectorAll("[name=topping]:checked")].map((input) => input.value);
  return {
    key: [product.id, mangga, ...topping].join("|"),
    name: (mangga ? "Mangga " : "") + product.name,
    image: `img/${product.id}${mangga ? "-mangga" : ""}.webp`,
    topping,
    price: product.price + (mangga ? HARGA_MANGGA : 0) + topping.reduce((sum, t) => sum + TOPPING[t], 0),
  };
}

$("menuList").addEventListener("change", (event) => {
  const item = event.target.closest(".item");
  const choice = readChoice(item);
  item.classList.toggle("has-mango", choice.name.startsWith("Mangga "));
  item.querySelector(".photo > img").alt = "Ketan " + choice.name;
  const price = item.querySelector(".price");
  price.dataset.value ??= products.find((p) => p.id === item.dataset.id).price;
  countTo(price, choice.price);
});

$("menuList").addEventListener("click", (event) => {
  const button = event.target.closest(".add");
  if (!button) return;
  const item = button.closest(".item");
  const choice = readChoice(item);

  const existing = cart.find((c) => c.key === choice.key);
  if (existing) existing.qty++;
  else cart.push({ ...choice, qty: 1 });
  renderCart();

  flyToCart(item.querySelector(item.classList.contains("has-mango") ? ".with-mango" : ".photo > img"));
  $("status").textContent = `${choice.name} masuk keranjang.`;
  button.textContent = "Masuk keranjang";
  clearTimeout(button.timer);
  button.timer = setTimeout(() => (button.textContent = "Tambah"), 1400);
});

/* ---------- Keranjang ---------- */

const cartTotal = () => cart.reduce((sum, c) => sum + c.price * c.qty, 0);

function renderCart() {
  $("cartItems").innerHTML = cart.map((c) => `
    <li class="cart-item" data-key="${c.key}">
      <img src="${c.image}" alt="">
      <div>
        <h3>${c.name}</h3>
        <small>${c.topping.length ? "+ " + c.topping.join(", ") + "<br>" : ""}${rupiah(c.price * c.qty)}</small>
      </div>
      <div class="quantity">
        <button type="button" data-change="-1" aria-label="Kurangi ${c.name}">−</button>
        <output>${c.qty}</output>
        <button type="button" data-change="1" aria-label="Tambah ${c.name}">+</button>
      </div>
    </li>`).join("");

  $("cartCount").textContent = cart.reduce((sum, c) => sum + c.qty, 0);
  $("cartEmpty").hidden = cart.length > 0;
  $("cartFilled").hidden = cart.length === 0;
  countTo($("total"), cartTotal());
}

$("cartItems").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-change]");
  if (!button) return;
  const row = button.closest(".cart-item");
  const key = row.dataset.key;
  const entry = cart.find((c) => c.key === key);
  if (!entry) return; // barisnya sedang dihapus

  entry.qty += Number(button.dataset.change);

  if (entry.qty < 1) {
    cart.splice(cart.indexOf(entry), 1);
    $("status").textContent = `${entry.name} dihapus dari keranjang.`;
    await animate(row, [
      { height: row.offsetHeight + "px", opacity: 1 },
      { height: 0, paddingBlock: 0, opacity: 0 },
    ], { duration: 250, easing: "ease-out" })?.finished;
    renderCart();
    (document.querySelector("[data-change]") ?? $("backToMenu")).focus();
    return;
  }

  renderCart();
  const fresh = [...$("cartItems").children].find((li) => li.dataset.key === key);
  fresh.querySelector(`[data-change="${button.dataset.change}"]`).focus();
  squish(fresh.querySelector("output"));
});

$("cartButton").addEventListener("click", () => $("cart").showModal());
$("closeCart").addEventListener("click", () => $("cart").close());
$("backToMenu").addEventListener("click", () => {
  $("cart").close();
  $("menu").scrollIntoView();
});
// Klik di luar panel menutup keranjang.
$("cart").addEventListener("mousedown", (event) => {
  if (event.target === $("cart") && event.clientX < $("cart").getBoundingClientRect().left) $("cart").close();
});

$("orderForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  const pesan = [
    "Halo, saya mau order:",
    ...cart.map((c) => `- ${c.name}${c.topping.length ? " + " + c.topping.join(", ") : ""} x${c.qty} = ${rupiah(c.price * c.qty)}`),
    `Total: ${rupiah(cartTotal())}`,
    "",
    `Nama: ${data.get("nama").trim()}`,
    `WA: ${data.get("wa").trim()}`,
    `Alamat: ${data.get("alamat").trim()}`,
  ].join("\n");
  window.open(`https://wa.me/${WA_TOKO}?text=${encodeURIComponent(pesan)}`, "_blank", "noopener");
});

/* ---------- Maskot: bisa dipencet ---------- */

$("mascot").addEventListener("click", () => squish($("mascot")));

renderMenu();
renderCart();
