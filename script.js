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

const products = [
  { name: "Original", price: 8000, image: "Original.png" },
  { name: "Mangga Original", price: 10000, image: "Mangga_original.jpg" },
  { name: "Milo", price: 10000, image: "Milo.jpeg" },
  { name: "Mangga Milo", price: 12000, image: "mangga_milo.png" },
  { name: "Tiramisu", price: 10000, image: "tiramisu.jpeg" },
  { name: "Mangga Tiramisu", price: 12000, image: "mangga_tiramisu.png" },
  { name: "Choco Crunchy", price: 10000, image: "Choco_chrunchy.jpeg" },
  { name: "Mangga Choco Crunchy", price: 12000, image: "mangga_chocoCrunchy.png" }
];

const addons = [
  { name: "Keju", price: 1000 },
  { name: "Oreo", price: 1000 }
];

let cart = [];

function renderMenu() {
  const menu = document.getElementById("menu");
  menu.innerHTML = "";

  products.forEach((p, i) => {
    menu.innerHTML += `
      <div class="card">
        <div class="card-top">
          <img src="${p.image}" style="width:100%; height:100%; object-fit:cover;">
        </div>
        <div class="card-body">
          <h4>${p.name}</h4>
          <p class="price">Rp ${p.price}</p>

          <div class="addon">
            ${addons.map((a, idx) => `
            <div 
              class="addon-item" 
              onclick="toggleAddon(${i}, ${idx}, this)"
              data-selected="false"
            >
              + ${a.name}
            </div>
          `).join("")}
          </div>

          <button class="btn" onclick="addToCart(${i})">
            Tambah
          </button>
        </div>
      </div>
    `;
  });
}

function toggleAddon(productIndex, addonIndex, el) {
  let selected = el.getAttribute("data-selected") === "true";

  if (selected) {
    el.setAttribute("data-selected", "false");
    el.classList.remove("active");
  } else {
    el.setAttribute("data-selected", "true");
    el.classList.add("active");
  }
}

function addToCart(i) {
  let selectedAddons = [];

  const addonElements = document.querySelectorAll(
    `.card:nth-child(${i + 1}) .addon-item`
  );

  addonElements.forEach((el, idx) => {
    if (el.getAttribute("data-selected") === "true") {
      selectedAddons.push(addons[idx]);

      // reset setelah masuk cart
      el.setAttribute("data-selected", "false");
      el.classList.remove("active");
    }
  });

  cart.push({
    name: products[i].name,
    price: products[i].price,
    qty: 1,
    addons: selectedAddons
  });

  updateCartNotification();
  renderCart();
}

function updateCartNotification() {
  const notification = document.getElementById("cartNotification");
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

  if (totalItems > 0) {
    notification.style.display = "block";
    notification.textContent = totalItems;
  } else {
    notification.style.display = "none";
  }
}

function renderCart() {
  const el = document.getElementById("cartItems");
  el.innerHTML = "";
  let total = 0;

  cart.forEach((item, i) => {
    let addonTotal = item.addons.reduce((sum, a) => sum + a.price, 0);
    let itemTotal = (item.price + addonTotal) * item.qty;

    total += itemTotal;

    el.innerHTML += `
      <div class="cart-item">
        <div>
          <strong>${item.name}</strong><br>
          ${item.addons.map(a => `+ ${a.name}`).join("<br>")}
        </div>
        <div class="quantity">
          <button onclick="decreaseQuantity(${i})">-</button>
          <span>${item.qty}</span>
          <button onclick="increaseQuantity(${i})">+</button>
        </div>
        <span>${formatRupiah(itemTotal)}</span>
      </div>
    `;
  });

  document.getElementById("total").innerText = formatRupiah(total);
}

function increaseQuantity(index) {
  cart[index].qty++;
  updateCartNotification();
  renderCart();
}

function decreaseQuantity(index) {
  if (cart[index].qty > 1) {
    cart[index].qty--;
  } else {
    cart.splice(index, 1); // Hapus item jika jumlahnya 0
  }
  updateCartNotification();
  renderCart();
}

function toggleCart() {
  document.getElementById("cart").classList.toggle("active");
}

function checkout() {
  if (cart.length === 0) {
    alert("Keranjang kosong");
    return;
  }
  const modal = document.getElementById("checkoutModal");
  modal.style.display = "flex"; // Tampilkan modal dengan display: flex
}

function closeCheckout() {
  const modal = document.getElementById("checkoutModal");
  modal.style.display = "none"; // Sembunyikan modal
}

let userLocation = " ";


async function getLocation() {
  if (!navigator.geolocation) {
    alert("Browser tidak mendukung GPS");
    return;
  }

  const status = document.getElementById("lokasiText");
  status.innerText = "Mengambil lokasi...";

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;

      // Simpan link maps
      userLocation = `https://www.google.com/maps?q=${lat},${lng}`;

      try {
        // 🔥 Reverse geocoding (OpenStreetMap)
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`
        );
        const data = await res.json();

        // Ambil alamat
        const alamatLengkap = data.display_name;

        // Isi otomatis ke textarea
        document.getElementById("alamat").value = alamatLengkap;

        status.innerText = "Alamat berhasil diisi otomatis ✅";
      } catch (err) {
        status.innerText = "Lokasi dapat, tapi gagal ambil alamat ❌";
      }
    },
    () => {
      status.innerText = "Gagal mengambil lokasi ❌";
    }
  );
}

/*
function getLocation() {
  if (!navigator.geolocation) {
    alert("Browser tidak mendukung GPS");
    return;
  }

  document.getElementById("lokasiText").innerText = "Mengambil lokasi...";

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;

      userLocation = `https://www.google.com/maps?q=${lat},${lng}`;

      document.getElementById("lokasiText").innerText =
        "Lokasi berhasil diambil ✅";
    },
    (err) => {
      document.getElementById("lokasiText").innerText =
        "Gagal mengambil lokasi ❌";
    }
  );
}

*/

/*
function submitOrder() {
  const nama = document.getElementById("nama").value;
  const alamat = document.getElementById("alamat").value;
  const wa = document.getElementById("wa").value;

  let pesan = "Halo, saya mau order:%0A";

  cart.forEach(item => {
    pesan += `${item.name} x${item.qty}%0A`;
  });

  pesan += `%0ANama: ${nama}`;
  pesan += `%0AAlamat: ${alamat}`;
  pesan += `%0AWA: ${wa}`;

  if (userLocation) {
    pesan += `%0ALokasi: ${userLocation}`;
  } else {
    pesan += `%0ALokasi: (belum diambil)`;
  }

  pesan += `%0A%0ATolong kirim titik lokasi jika belum sesuai ya 🙏`;

  window.open("https://wa.me/62895372774329?text=" + pesan);
}
*/

function formatRupiah(angka) {
  return "Rp " + angka.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function submitOrder() {
  const nama = document.getElementById("nama").value;
  const alamat = document.getElementById("alamat").value;
  // const wa = document.getElementById("wa").value;

  let total = 0;
  let pesan = "Halo, saya mau order:%0A%0A";

  cart.forEach(item => {
    let addonTotal = item.addons.reduce((sum, a) => sum + a.price, 0);
    let subtotal = (item.price + addonTotal) * item.qty;

    total += subtotal;

    // Nama produk + qty
    pesan += `${item.name} x${item.qty}%0A`;

    // List addon
    if (item.addons.length > 0) {
      item.addons.forEach(a => {
        pesan += `  + ${a.name}%0A`;
      });
    }

    // Subtotal per item
    pesan += `= ${formatRupiah(subtotal)}%0A%0A`;
  });

  // Total akhir
  pesan += `------------------------%0A`;
  pesan += `Total: ${formatRupiah(total)}%0A`;
  pesan += `------------------------%0A%0A`;

  // Data user
  pesan += `Nama: ${nama}%0A`;
  pesan += `Alamat: ${alamat}%0A`;
  // pesan += `WhatsApp: ${wa}%0A`;

  if (userLocation) {
    pesan += `Lokasi: ${userLocation}%0A`;
  }

  // Buka WhatsApp
  window.open("https://wa.me/62895372774329?text=" + pesan);

  // 🔥 RESET SETELAH CHECKOUT
  cart = [];
  userLocation = "";

  renderCart();
  updateCartNotification();

  document.getElementById("nama").value = "";
  document.getElementById("alamat").value = "";
  // document.getElementById("wa").value = "";
  document.getElementById("lokasiText").innerText = "";

  closeCheckout();
}
renderMenu();
