// ---------- Settings and data ----------
const EMAIL = 'shop@example.com';
const money = n => '₹' + n.toLocaleString('en-IN');
const colours = ['#8c2f4b','#d9a441','#3d5a80','#2f6f62','#c4572e','#6b4e8f','#b5838d','#2a1a22'];
const products = Array.from({length: 16}, (_, i) => ({
  id: i,
  colour: colours[i % 8],
  name: ['Berry','Gold','Denim','Pine','Rust','Violet','Rose','Aubergine'][i % 8] + (i < 8 ? ' tee' : ' shirt'),
  price: (i < 8 ? 699 : 1199) + (i % 4) * 100
}));
// Original placeholder artwork drawn as SVG
const art = (colour, bg = '#faf3f4') =>
  `<svg viewBox="0 0 100 100" role="img" aria-label="Clothing illustration"><rect width="100" height="100" rx="8" fill="${bg}"/><path fill="${colour}" d="M35 18l-23 13 8 18 10-4v39h40V45l10 4 8-18-23-13q-15 14-30 0z"/></svg>`;

const $ = (s, el = document) => el.querySelector(s);
const page = document.body.dataset.page;

// ---------- Cart storage ----------
let cart = [];
try { cart = JSON.parse(localStorage.getItem('cart')) || []; } catch (e) {}

function saveCart() {
  try { localStorage.setItem('cart', JSON.stringify(cart)); } catch (e) {}
  $('#count').textContent = cart.reduce((sum, item) => sum + item.qty, 0);
}
function addToCart(id, size = 'M', qty = 1) {
  const found = cart.find(item => item.id === id && item.size === size);
  if (found) found.qty = Math.min(99, found.qty + qty);
  else cart.push({id, size, qty});
  saveCart();
  toast(`${products[id].name} (${size}) added to cart`);
}
function toast(text) {
  $('#toast')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="toast" role="status">${text}</div>`);
  const el = $('#toast');
  setTimeout(() => el.remove(), 2200);
}

// ---------- Shared header and footer ----------
$('#header').innerHTML = `<nav><a class="logo" href="index.html">Easy Wear</a>
<button class="btn menu" aria-expanded="false">Menu</button><div class="links">` +
  [['index','Home'],['shop','Shop'],['blog','Blog'],['about','About'],['contact','Contact'],['cart','Cart']]
    .map(([file, label]) => `<a href="${file}.html" class="${file === page ? 'active' : ''}">${label}${file === 'cart' ? ' (<span id="count">0</span>)' : ''}</a>`).join('') +
  '</div></nav>';
$('.menu').onclick = e => e.target.setAttribute('aria-expanded', $('.links').classList.toggle('open'));
$('#footer').innerHTML = `<strong>Join the newsletter</strong>
<form id="news" novalidate><input type="email" required aria-label="Email" placeholder="Your email"><button class="btn">Sign up</button></form>
<p class="status" role="status"></p><p>Demo store. Sign-ups are saved only in this browser.</p>`;

// ---------- Forms ----------
function validate(form) {
  const fields = [...form.querySelectorAll('input, textarea')];
  fields.forEach(f => f.classList.toggle('invalid', !f.checkValidity() || !f.value.trim()));
  return !fields.some(f => f.classList.contains('invalid'));
}
$('#news').onsubmit = e => {
  e.preventDefault();
  const ok = validate(e.target);
  if (ok) {
    try { localStorage.setItem('newsletter', e.target.querySelector('input').value); } catch (err) {}
    e.target.reset();
  }
  $('#footer .status').textContent = ok ? 'Email saved.' : 'Enter a valid email address.';
};
const mail = (subject, body) =>
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const contact = $('#contactForm');
if (contact) contact.onsubmit = e => {
  e.preventDefault();
  const ok = validate(contact);
  $('.status', contact).textContent = ok
    ? 'Send the draft from your email app to finish.'
    : 'Fill in the highlighted fields. The message needs at least 10 characters.';
  if (ok) {
    const d = Object.fromEntries(new FormData(contact));
    mail(d.subject, `${d.message}\n\n${d.name} (${d.email})`);
  }
};

// ---------- Product grids ----------
document.querySelectorAll('[data-products]').forEach(grid => {
  const [from, to] = grid.dataset.products.split(',');
  grid.innerHTML = products.slice(from, to).map(p => `<div class="card">
<a href="product.html?id=${p.id}">${art(p.colour)}<h3>${p.name}</h3></a>
<p>${money(p.price)}</p><button class="btn" data-add="${p.id}">Add to cart</button></div>`).join('');
});
document.addEventListener('click', e => {
  if (e.target.dataset.add !== undefined) addToCart(Number(e.target.dataset.add));
});

// ---------- Single product ----------
if (page === 'product') {
  const p = products[new URLSearchParams(location.search).get('id')] || products[0];
  const views = ['#faf3f4','#f8ebee','#fbefd3','#efe9f3'];
  $('#product').innerHTML = `<div><div id="main">${art(p.colour)}</div><div class="thumbs">
${views.map((bg, i) => `<button data-bg="${bg}" class="${i ? '' : 'active'}" aria-label="View ${i + 1}">${art(p.colour, bg)}</button>`).join('')}</div></div>
<div><h1>${p.name}</h1><h2>${money(p.price)}</h2>
<label>Size<select id="size"><option value="">Select a size</option><option>S</option><option>M</option><option>L</option><option>XL</option></select></label>
<label>Quantity<input id="qty" type="number" min="1" max="99" value="1"></label>
<button class="btn" id="buy">Add to cart</button><p>Soft cotton with a relaxed fit.</p></div>`;
  document.querySelectorAll('.thumbs button').forEach(b => b.onclick = () => {
    $('#main').innerHTML = art(p.colour, b.dataset.bg);
    $('.thumbs .active').classList.remove('active');
    b.classList.add('active');
  });
  $('#buy').onclick = () => {
    const size = $('#size').value, qty = Number($('#qty').value);
    if (!size) return toast('Select a size first');
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return toast('Enter a quantity from 1 to 99');
    addToCart(p.id, size, qty);
  };
}

// ---------- Cart page ----------
function renderCart() {
  const box = $('#cart');
  if (!cart.length) {
    box.innerHTML = '<p>Your cart is empty.</p><a class="btn" href="shop.html">Browse the shop</a>';
    return;
  }
  const subtotal = cart.reduce((sum, i) => sum + products[i.id].price * i.qty, 0);
  const shipping = subtotal >= 1999 ? 0 : 99;
  box.innerHTML = cart.map((i, n) => {
    const p = products[i.id];
    return `<div class="row">${art(p.colour)}<span>${p.name}, size ${i.size}<br>${money(p.price)}</span>
<input type="number" min="1" max="99" value="${i.qty}" data-qty="${n}" aria-label="Quantity">
<strong>${money(p.price * i.qty)}</strong><button class="btn" data-remove="${n}">Remove</button></div>`;
  }).join('') + `<div class="total"><p>Subtotal: ${money(subtotal)}</p><p>Shipping: ${money(shipping)}</p>
<h2>Total: ${money(subtotal + shipping)}</h2><button class="btn" id="order">Email this order</button></div>`;
  $('#order').onclick = () => mail('My order',
    cart.map(i => `${i.qty} x ${products[i.id].name} (${i.size})`).join('\n') + `\nTotal: ${money(subtotal + shipping)}`);
}
if (page === 'cart') {
  const box = $('#cart');
  box.onchange = e => {
    cart[e.target.dataset.qty].qty = Math.min(99, Math.max(1, Math.floor(e.target.value) || 1));
    saveCart(); renderCart();
  };
  box.onclick = e => {
    if (e.target.dataset.remove === undefined) return;
    cart.splice(e.target.dataset.remove, 1);
    saveCart(); renderCart();
  };
  renderCart();
}

// ---------- Blog and artwork ----------
if (page === 'blog') {
  $('#posts').innerHTML = [
    ['How to care for cotton', 'Wash in cold water with similar colours.', 'Dry in the shade and iron while slightly damp.'],
    ['Three ways to wear a shirt', 'Wear it buttoned for a neat look.', 'Leave it open over a tee, or tie it at the waist.'],
    ['Building a small wardrobe', 'Start with colours that go together.', 'Add one piece at a time and keep what you wear.']
  ].map(([title, intro, more]) => `<article><h2>${title}</h2><p>${intro}</p><p hidden>${more}</p><button class="btn">Read more</button></article>`).join('');
  document.querySelectorAll('article button').forEach(b => b.onclick = () => {
    const more = b.previousElementSibling;
    more.hidden = !more.hidden;
    b.textContent = more.hidden ? 'Read more' : 'Show less';
  });
}
if ($('#heroArt')) $('#heroArt').innerHTML = art('#8c2f4b', '#fff');
if ($('#aboutArt')) $('#aboutArt').innerHTML = art('#d9a441', '#f8ebee');
saveCart();
