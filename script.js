
const CONFIG = {
  WHATSAPP_NUMBER: '2347047268354',

  
  BACKEND_URL: 'http://localhost:8080',
  CURRENCY_SYMBOL: '₦',
  DEMO_ORDERS: {
    'SE-1001': 'Shipped — expected in 2-3 days',
    'SE-1002': 'Processing — packed and ready to ship',
    'SE-1003': 'Delivered — thank you for shopping with us!'
  }
};

function formatPrice(amount) {
  return `${CONFIG.CURRENCY_SYMBOL}${Math.round(amount).toLocaleString()}`;
}

const CART_KEY = 'sophyempire_cart';

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}
function addToCart(productId, qty = 1) {
  const cart = getCart();
  const existing = cart.find(item => String(item.id) === String(productId));
  if (existing) existing.qty += qty;
  else cart.push({ id: productId, qty });
  saveCart(cart);
}
function updateCartQty(productId, qty) {
  let cart = getCart();
  if (qty <= 0) {
    cart = cart.filter(item => String(item.id) !== String(productId));
  } else {
    const item = cart.find(i => String(i.id) === String(productId));
    if (item) item.qty = qty;
  }
  saveCart(cart);
}
function removeFromCart(productId) {
  const cart = getCart().filter(item => String(item.id) !== String(productId));
  saveCart(cart);
}
function cartItemCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}
function updateCartBadge() {
  document.querySelectorAll('[data-cart-count]').forEach(el => {
    el.textContent = cartItemCount();
  });
}


let ALL_PRODUCTS = [];
async function loadProducts() {
  if (ALL_PRODUCTS.length) return ALL_PRODUCTS;
  try {
    
    const res = await fetch(`${CONFIG.BACKEND_URL}/api/products`);
    if (!res.ok) throw new Error('Backend responded with an error');
    ALL_PRODUCTS = await res.json();
  } catch (err) {
    console.error('Could not load products from backend, falling back to products.json', err);
    try {
      const fallbackRes = await fetch('products.json');
      ALL_PRODUCTS = await fallbackRes.json();
    } catch {
      ALL_PRODUCTS = [];
    }
  }
  return ALL_PRODUCTS;
}

function starString(rating) {
  const full = Math.round(rating);
  return '\u2605'.repeat(full) + '\u2606'.repeat(5 - full);
}

function productCardHTML(p) {
  const onSale = p.salePrice != null && p.salePrice < p.price;
  const outOfStock = p.stockQuantity != null && p.stockQuantity <= 0;
  const displayPrice = onSale ? p.salePrice : p.price;
  return `
    <article class="product-card" data-category="${p.category}" data-id="${p.id}">
      <div class="product-media">
        <img src="${p.imageUrl}" alt="${p.name}">
        ${onSale ? '<span class="product-tag">Sale</span>' : ''}
        ${outOfStock ? '<span class="product-tag" style="left:auto;right:.7rem;background:#c0392b;">Out of Stock</span>' : ''}
      </div>
      <div class="product-body">
        <h3 class="product-name">${p.name}</h3>
        <div class="product-rating"><span class="stars">${starString(p.rating)}</span></div>
        <div class="price-row">
          <span class="price">${formatPrice(displayPrice)}</span>
          ${onSale ? `<span class="price-old">${formatPrice(p.price)}</span>` : ''}
        </div>
        <button class="add-cart-btn" data-add-id="${p.id}" ${outOfStock ? 'disabled' : ''}>${outOfStock ? 'Out of Stock' : 'Add to Cart'}</button>
      </div>
    </article>
  `;
}

/* ---------- Product modal ---------- */
function openProductModal(product) {
  const overlay = document.querySelector('.modal-overlay');
  if (!overlay) return;
  const onSale = product.salePrice != null && product.salePrice < product.price;
  const outOfStock = product.stockQuantity != null && product.stockQuantity <= 0;

  overlay.querySelector('.modal-image img').src = product.imageUrl;
  overlay.querySelector('.modal-image img').alt = product.name;
  overlay.querySelector('.modal-eyebrow').textContent = product.category;
  overlay.querySelector('.modal-title').textContent = product.name;
  overlay.querySelector('.modal-desc').textContent = product.description || '';
  overlay.querySelector('.modal-stars').innerHTML = starString(product.rating);
  overlay.querySelector('.modal-price').textContent = formatPrice(onSale ? product.salePrice : product.price);
  const oldPriceEl = overlay.querySelector('.modal-old-price');
  if (onSale) {
    oldPriceEl.textContent = formatPrice(product.price);
    oldPriceEl.style.display = '';
  } else {
    oldPriceEl.style.display = 'none';
  }
  const addBtn = overlay.querySelector('.modal-add-btn');
  addBtn.dataset.addId = product.id;
  addBtn.disabled = outOfStock;
  addBtn.textContent = outOfStock ? 'Out of Stock' : 'Add to Cart';

  overlay.classList.add('is-open');
  document.body.style.overflow = 'hidden';
}
function closeProductModal() {
  const overlay = document.querySelector('.modal-overlay');
  if (!overlay) return;
  overlay.classList.remove('is-open');
  document.body.style.overflow = '';
}

/* ---------- Render into a grid + wire up interactions ---------- */
async function renderProductGrid(gridSelector, { category = null, limit = null } = {}) {
  const grid = document.querySelector(gridSelector);
  if (!grid) return;
  const products = await loadProducts();
  let list = category
    ? products.filter(p => String(p.category).trim().toLowerCase() === String(category).trim().toLowerCase())
    : products;
  if (limit) list = list.slice(0, limit);

  grid.innerHTML = list.map(productCardHTML).join('') || '<p style="grid-column:1/-1;text-align:center;color:var(--text-soft);">No products found.</p>';

  grid.querySelectorAll('[data-add-id]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(btn.dataset.addId);
      const original = btn.textContent;
      btn.textContent = 'Added \u2713';
      btn.classList.add('added');
      setTimeout(() => { btn.textContent = original; btn.classList.remove('added'); }, 1200);
    });
  });

  grid.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', () => {
      const product = ALL_PRODUCTS.find(p => String(p.id) === String(card.dataset.id));
      if (product) openProductModal(product);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {

  updateCartBadge();

  /* ---------- Mobile menu ---------- */
  const hamburger = document.querySelector('.hamburger');
  const mobileMenu = document.querySelector('.mobile-menu');
  const closeMobile = () => {
    hamburger?.classList.remove('is-open');
    mobileMenu?.classList.remove('is-open');
    document.body.style.overflow = '';
  };
  hamburger?.addEventListener('click', () => {
    const open = hamburger.classList.toggle('is-open');
    mobileMenu.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
  document.querySelector('.mobile-menu-close')?.addEventListener('click', closeMobile);
  mobileMenu?.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMobile));

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------- Back to top ---------- */
  const backToTop = document.querySelector('.back-to-top');
  window.addEventListener('scroll', () => {
    backToTop?.classList.toggle('is-visible', window.scrollY > 480);
  }, { passive: true });
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Product modal wiring ---------- */
  const overlay = document.querySelector('.modal-overlay');
  overlay?.querySelector('.modal-close')?.addEventListener('click', closeProductModal);
  overlay?.addEventListener('click', (e) => { if (e.target === overlay) closeProductModal(); });
  overlay?.querySelector('.modal-add-btn')?.addEventListener('click', (e) => {
    addToCart(e.target.dataset.addId);
    e.target.textContent = 'Added to Cart \u2713';
    e.target.classList.add('added');
    setTimeout(() => closeProductModal(), 900);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeProductModal(); });

  /* ---------- Home: featured products ---------- */
  if (document.querySelector('#featured-grid')) {
    renderProductGrid('#featured-grid', { limit: 6 });
  }

  /* ---------- Shop page: full grid + filters ---------- */
  const shopGrid = document.querySelector('#shop-grid');
  if (shopGrid) {
    renderProductGrid('#shop-grid');
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const cat = btn.dataset.filter;
        renderProductGrid('#shop-grid', { category: cat === 'all' ? null : cat });
      });
    });
  }

  /* ---------- Newsletter form ---------- */
  const newsletterForm = document.querySelector('.newsletter-form');
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = newsletterForm.querySelector('input[type="email"]');
    const msg = newsletterForm.querySelector('.form-msg');
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(input.value.trim())) {
      msg.textContent = 'That email doesn\u2019t look right — try again.';
      msg.className = 'form-msg error';
      return;
    }
    msg.textContent = `Welcome to the Empire, ${input.value.split('@')[0]}!`;
    msg.className = 'form-msg success';
    newsletterForm.reset();
  });

  /* ---------- Contact form ---------- */
  const contactForm = document.querySelector('.contact-form');
  if (contactForm) {
    const fields = {
      name: { el: contactForm.querySelector('#name'), test: v => v.trim().length >= 2, msg: 'Enter your full name.' },
      email: { el: contactForm.querySelector('#email'), test: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), msg: 'Enter a valid email address.' },
      subject: { el: contactForm.querySelector('#subject'), test: v => v.trim().length >= 3, msg: 'Tell us what this is about.' },
      message: { el: contactForm.querySelector('#message'), test: v => v.trim().length >= 10, msg: 'Message should be at least 10 characters.' }
    };
    function validateField(key) {
      const f = fields[key];
      const wrapper = f.el.closest('.form-field');
      const ok = f.test(f.el.value);
      wrapper.classList.toggle('has-error', !ok);
      return ok;
    }
    Object.keys(fields).forEach(key => {
      fields[key].el.addEventListener('blur', () => validateField(key));
      fields[key].el.addEventListener('input', () => {
        if (fields[key].el.closest('.form-field').classList.contains('has-error')) validateField(key);
      });
    });

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      let allValid = true;
      Object.keys(fields).forEach(key => { if (!validateField(key)) allValid = false; });
      const statusEl = contactForm.querySelector('.form-status');
      if (!allValid) {
        statusEl.textContent = 'Please fix the fields above.';
        statusEl.className = 'form-msg error';
        return;
      }
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';

      try {
        const res = await fetch(`${CONFIG.BACKEND_URL}/api/contact`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: fields.name.el.value.trim(),
            email: fields.email.el.value.trim(),
            subject: fields.subject.el.value.trim(),
            message: fields.message.el.value.trim()
          })
        });
        if (!res.ok) throw new Error('Request failed');
        statusEl.textContent = `Thanks, ${fields.name.el.value.split(' ')[0]} — we'll get back to you soon.`;
        statusEl.className = 'form-msg success';
        contactForm.reset();
      } catch (err) {
        statusEl.textContent = 'Something went wrong — please try WhatsApp or email us directly instead.';
        statusEl.className = 'form-msg error';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  /* ---------- Cart page ---------- */
  if (document.querySelector('#cart-list')) renderCartPage();

  /* ---------- Order tracker (footer + cart page) ---------- */
  document.querySelectorAll('.tracker-form').forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input');
      const resultEl = form.parentElement.querySelector('.tracker-result');
      const orderNum = input.value.trim().toUpperCase();
      const status = CONFIG.DEMO_ORDERS[orderNum];
      if (!resultEl) return;
      if (status) {
        resultEl.textContent = `Order ${orderNum}: ${status}`;
        resultEl.style.color = '#2e7d4f';
      } else {
        resultEl.textContent = `We couldn't find order "${orderNum}". Double check the number or message us on WhatsApp.`;
        resultEl.style.color = '#c0392b';
      }
    });
  });

});

/* ---------- Cart page rendering (called only on cart.html) ---------- */
async function renderCartPage() {
  const products = await loadProducts();
  const cart = getCart();
  const listEl = document.querySelector('#cart-list');
  const summaryEl = document.querySelector('#cart-summary');
  const emptyEl = document.querySelector('#cart-empty');

  if (!cart.length) {
    listEl.style.display = 'none';
    if (summaryEl) summaryEl.style.display = 'none';
    if (emptyEl) emptyEl.style.display = '';
    return;
  }
  listEl.style.display = '';
  if (summaryEl) summaryEl.style.display = '';
  if (emptyEl) emptyEl.style.display = 'none';

  let subtotal = 0;
  listEl.innerHTML = cart.map(item => {
    const product = products.find(p => String(p.id) === String(item.id));
    if (!product) return '';
    const onSale = product.salePrice != null && product.salePrice < product.price;
    const unitPrice = onSale ? product.salePrice : product.price;
    const lineTotal = unitPrice * item.qty;
    subtotal += lineTotal;
    return `
      <div class="cart-item" data-id="${product.id}">
        <img src="${product.imageUrl}" alt="${product.name}">
        <div>
          <div class="cart-item-name">${product.name}</div>
          <div class="cart-item-cat">${product.category}</div>
          <div class="qty-control">
            <button class="qty-btn" data-qty-action="dec">&minus;</button>
            <span>${item.qty}</span>
            <button class="qty-btn" data-qty-action="inc">+</button>
          </div>
        </div>
        <div class="cart-item-right">
          <div class="cart-item-price">${formatPrice(lineTotal)}</div>
          <button class="remove-btn" data-remove="${product.id}">Remove</button>
        </div>
      </div>
    `;
  }).join('');

  document.querySelector('#cart-subtotal').textContent = formatPrice(subtotal);
  document.querySelector('#cart-total').textContent = formatPrice(subtotal);

  listEl.querySelectorAll('[data-qty-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.cart-item').dataset.id;
      const current = getCart().find(i => i.id === id);
      if (!current) return;
      const newQty = btn.dataset.qtyAction === 'inc' ? current.qty + 1 : current.qty - 1;
      updateCartQty(id, newQty);
      renderCartPage();
    });
  });
  listEl.querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      removeFromCart(btn.dataset.remove);
      renderCartPage();
    });
  });

  const waBtn = document.querySelector('#whatsapp-order-btn');
  if (waBtn) {
    waBtn.onclick = () => {
      const lines = cart.map(item => {
        const product = products.find(p => String(p.id) === String(item.id));
        if (!product) return '';
        const onSale = product.salePrice != null && product.salePrice < product.price;
        const unitPrice = onSale ? product.salePrice : product.price;
        return `${item.qty}x ${product.name} — ${formatPrice(unitPrice * item.qty)}`;
      }).filter(Boolean);
      const message = [
        'Hi Sophy Empire! I\'d like to place an order:',
        '',
        ...lines,
        '',
        `Total: ${formatPrice(subtotal)}`,
        '',
        'Please confirm availability and delivery details. Thank you!'
      ].join('\n');
      const url = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank');
    };
  }
}