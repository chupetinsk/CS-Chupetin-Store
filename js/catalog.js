// Divisiones, catálogo editable, filtros, búsqueda y bolsa.
(() => {
  const $ = s => document.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = $('#q'), brand = $('#brand'), sort = $('#sort'), chips = $('#chips');
  const bag = $('#bag'), count = $('#count');
  const cartPanel = $('#cartPanel'), cartOverlay = $('#cartOverlay'), cartItems = $('#cartItems');
  const cartClose = $('#cartClose'), cartBuy = $('#cartBuy');
  const previewOverlay = $('#previewOverlay'), productPreview = $('#productPreview');
  const previewClose = $('#previewClose'), previewMedia = $('#previewMedia');
  const previewCategory = $('#previewCategory'), previewTitle = $('#previewTitle');
  const previewBrand = $('#previewBrand'), previewDescription = $('#previewDescription');
  const previewPrice = $('#previewPrice'), previewAdd = $('#previewAdd');
  const buyUrl = 'https://walink.co/v4y5wb';
  const cartKey = 'cs-cart';
  const catalogData = window.chupetinCatalog || [];
  const divisionNames = { office: 'CS.OFF — Office', gaming: 'CS.G — Gaming', essentials: 'CS.ESSE — Essentials' };
  const divisionDescriptions = {
    office: 'Herramientas cómodas y funcionales para trabajar y crear.',
    gaming: 'Equipamiento para jugar, competir y personalizar tu setup.',
    essentials: 'Accesorios y periféricos para el día a día, sin complicaciones.'
  };
  let panel = $('#gaming'), cat = '', grids = [];
  let previewItem = null;
  const title = s => s.querySelector('h3').textContent;

  let cart = [];
  const savedCart = localStorage.getItem(cartKey);
  if (savedCart) {
    try {
      const parsed = JSON.parse(savedCart);
      if (Array.isArray(parsed)) cart = parsed.filter(item => item && typeof item.name === 'string' && Number.isInteger(item.quantity) && item.quantity > 0);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      localStorage.removeItem(cartKey);
    }
  }

  function toast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(window.csToastTimer);
    window.csToastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function saveCart() {
    localStorage.setItem(cartKey, JSON.stringify(cart));
  }

  function renderCart() {
    cartItems.replaceChildren();
    cartBuy.disabled = !cart.length;
    if (!cart.length) {
      const empty = document.createElement('p');
      empty.className = 'cartEmpty';
      empty.textContent = 'Tu bolsa está vacía.';
      cartItems.append(empty);
      return;
    }
    cart.forEach(item => {
      const row = document.createElement('div');
      row.className = 'cartItem';
      const info = document.createElement('div');
      const name = document.createElement('h3');
      name.textContent = item.name;
      const stock = document.createElement('p');
      stock.textContent = 'Disponibilidad: consultar';
      info.append(name, stock);
      const controls = document.createElement('div');
      controls.className = 'cartControls';
      const minus = document.createElement('button');
      minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', 'Reducir cantidad');
      const quantity = document.createElement('span');
      quantity.textContent = item.quantity;
      const plus = document.createElement('button');
      plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', 'Aumentar cantidad');
      minus.addEventListener('click', () => changeQuantity(item.name, -1));
      plus.addEventListener('click', () => changeQuantity(item.name, 1));
      controls.append(minus, quantity, plus);
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'cartRemove'; remove.textContent = 'Eliminar';
      remove.addEventListener('click', () => removeFromCart(item.name));
      row.append(info, controls, remove);
      cartItems.append(row);
    });
  }

  function updateBag() {
    const total = cart.reduce((sum, item) => sum + item.quantity, 0);
    count.textContent = total;
    bag.replaceChildren(document.createTextNode('BOLSA '), count);
    renderCart();
  }

  function changeQuantity(name, delta) {
    const item = cart.find(product => product.name === name);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) cart = cart.filter(product => product.name !== name);
    saveCart();
    updateBag();
  }

  function removeFromCart(name) {
    cart = cart.filter(product => product.name !== name);
    saveCart();
    updateBag();
    toast(name + ' eliminado');
  }

  function openCart() {
    cartOverlay.hidden = false;
    cartPanel.classList.add('open');
    cartPanel.setAttribute('aria-hidden', 'false');
    cartClose.focus();
  }

  function closeCart() {
    cartPanel.classList.remove('open');
    cartPanel.setAttribute('aria-hidden', 'true');
    cartOverlay.hidden = true;
    bag.focus();
  }

  function addToCart(card) {
    const name = card.querySelector('h4').textContent;
    const item = cart.find(product => product.name === name);
    if (item) item.quantity++;
    else cart.push({ name, quantity: 1 });
    saveCart();
    updateBag();
    toast(name + ' agregado al carrito');
  }

  function closePreview() {
    productPreview.classList.remove('open');
    productPreview.setAttribute('aria-hidden', 'true');
    previewOverlay.hidden = true;
    previewItem = null;
  }

  function openPreview(item) {
    previewItem = item;
    previewCategory.textContent = divisionNames[item.division] + ' · ' + item.subcategory;
    previewTitle.textContent = item.name;
    previewBrand.textContent = item.brand + ' · ' + item.model;
    previewDescription.textContent = item.description;
    previewPrice.textContent = 'S/ ' + (item.baseCost * 1.18).toFixed(2);
    previewMedia.replaceChildren();
    if (item.image) {
      const img = document.createElement('img');
      img.src = item.image;
      img.alt = item.brand + ' ' + item.model;
      img.addEventListener('error', () => {
        img.remove();
        const placeholder = document.createElement('span');
        placeholder.className = 'photoPlaceholder';
        placeholder.textContent = 'NO FOTO DISPONIBLE';
        previewMedia.append(placeholder);
      });
      previewMedia.append(img);
    } else {
      const placeholder = document.createElement('span');
      placeholder.className = 'photoPlaceholder';
      placeholder.textContent = 'NO FOTO DISPONIBLE';
      previewMedia.append(placeholder);
    }
    previewOverlay.hidden = false;
    productPreview.classList.add('open');
    productPreview.setAttribute('aria-hidden', 'false');
    previewClose.focus();
  }

  function createCard(item) {
    const card = document.createElement('article');
    card.className = 'card';
    card.dataset.category = item.subcategory;
    card.dataset.model = item.model;

    const photo = document.createElement('div');
    photo.className = 'photo';
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = item.subcategory.toUpperCase();
    photo.append(tag);
    if (item.image) {
      const img = document.createElement('img');
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.src = item.image;
      img.alt = item.brand + ' ' + item.model;
      img.addEventListener('error', () => {
        img.remove();
        photo.classList.add('img-fallback');
      });
      photo.append(img);
    } else {
      const placeholder = document.createElement('span');
      placeholder.className = 'photoPlaceholder';
      placeholder.textContent = 'NO FOTO DISPONIBLE';
      photo.append(placeholder);
    }

    const body = document.createElement('div');
    body.className = 'body';
    const brandLine = document.createElement('div');
    brandLine.className = 'brandline';
    brandLine.textContent = item.brand;
    const categoryLine = document.createElement('div');
    categoryLine.className = 'categoryline';
    categoryLine.textContent = divisionNames[item.division] + ' · ' + item.subcategory;
    const name = document.createElement('h4');
    name.textContent = item.name;
    const description = document.createElement('p');
    description.textContent = item.description;
    const availability = document.createElement('p');
    availability.className = 'stock';
    availability.textContent = 'Disponibilidad: consultar';
    const bottom = document.createElement('div');
    bottom.className = 'bottom';
    const price = document.createElement('span');
    price.className = 'price';
    price.textContent = 'S/ ' + (item.baseCost * 1.18).toFixed(2);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ask';
    button.textContent = 'AGREGAR AL CARRITO';
    button.addEventListener('click', event => {
      event.stopPropagation();
      addToCart(card);
    });
    bottom.append(price, button);
    body.append(brandLine, categoryLine, name, description, availability, bottom);
    card.append(photo, body);
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Ver vista previa de ' + item.name);
    card.addEventListener('click', () => openPreview(item));
    card.addEventListener('keydown', event => {
      if (event.target !== card) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openPreview(item);
      }
    });
    return card;
  }

  function renderCatalog() {
    Object.keys(divisionNames).forEach(division => {
      const catalog = $('#' + division);
      catalog.replaceChildren();
      const banner = document.createElement('div');
      banner.className = 'catalogBanner';
      const bannerText = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = divisionNames[division];
      const bannerDescription = document.createElement('p');
      bannerDescription.textContent = divisionDescriptions[division];
      bannerText.append(strong, bannerDescription);
      banner.append(bannerText);
      catalog.append(banner);

      const subcategories = [...new Set(catalogData.filter(item => item.division === division).map(item => item.subcategory))];
      subcategories.forEach(subcategory => {
        const subcat = document.createElement('div');
        subcat.className = 'subcat';
        const subHead = document.createElement('div');
        subHead.className = 'subHead';
        const heading = document.createElement('h3');
        heading.textContent = subcategory;
        subHead.append(heading);
        const grid = document.createElement('div');
        grid.className = 'grid';
        catalogData.filter(item => item.division === division && item.subcategory === subcategory).forEach(item => grid.append(createCard(item)));
        subcat.append(subHead, grid);
        catalog.append(subcat);
      });
    });
    grids = $$('#catalogos .grid').map(g => [g, $$('.card', g)]);
  }

  function apply() {
    let n = 0;
    grids.forEach(([g, original]) => {
      const list = [...original];
      if (sort.value) list.sort((a, b) => a.querySelector('h4').textContent.localeCompare(b.querySelector('h4').textContent, 'es') * (sort.value === 'az' ? 1 : -1));
      list.forEach(c => g.append(c));
    });
    $$('.subcat', panel).forEach(s => {
      let shown = 0;
      $$('.card', s).forEach(c => {
        const ok = (!cat || title(s) === cat)
          && (!brand.value || c.querySelector('.brandline').textContent === brand.value)
          && norm(c.querySelector('.body').textContent + ' ' + title(s)).includes(norm(q.value.trim()));
        c.hidden = !ok;
        if (ok) shown++;
      });
      s.hidden = !shown;
      n += shown;
    });
    const real = $$('.card', panel).length;
    $('#empty').hidden = !real || n > 0;
    $('#total').textContent = real ? n + (n === 1 ? ' producto' : ' productos') : '';
  }

  function reset() {
    q.value = brand.value = sort.value = cat = '';
    $$('.chip').forEach((b, i) => b.classList.toggle('active', !i));
    apply();
  }

  function show(id) {
    panel = document.getElementById(id);
    $$('.catalog').forEach(p => p.classList.toggle('active', p === panel));
    $$('.tab').forEach(t => {
      const on = t.dataset.d === id;
      t.classList.toggle('active', on);
      t.setAttribute('aria-pressed', on);
    });
    brand.replaceChildren(new Option('Todas las marcas', ''),
      ...[...new Set($$('.brandline', panel).map(b => b.textContent))].sort().map(b => new Option(b)));
    chips.replaceChildren(...($$('.subcat', panel).length ? ['', ...$$('.subcat', panel).map(title)] : []).map(name => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = name || 'Todo';
      b.onclick = () => { cat = name; $$('.chip').forEach(x => x.classList.toggle('active', x === b)); apply(); };
      return b;
    }));
    reset();
  }

  $$('.tab').forEach(t => t.onclick = () => show(t.dataset.d));
  q.oninput = brand.onchange = sort.onchange = apply;
  $('#clear').onclick = reset;
  bag.addEventListener('click', openCart);
  cartClose.addEventListener('click', closeCart);
  cartOverlay.addEventListener('click', closeCart);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (productPreview.classList.contains('open')) closePreview();
      else if (cartPanel.classList.contains('open')) closeCart();
    }
  });
  previewClose.addEventListener('click', closePreview);
  previewOverlay.addEventListener('click', closePreview);
  previewAdd.addEventListener('click', () => {
    if (!previewItem) return;
    const item = cart.find(product => product.name === previewItem.name);
    if (item) item.quantity++;
    else cart.push({ name: previewItem.name, quantity: 1 });
    saveCart();
    updateBag();
    toast(previewItem.name + ' agregado al carrito');
  });
  cartBuy.addEventListener('click', () => {
    if (cart.length) window.location.href = buyUrl;
  });
  renderCatalog();
  updateBag();
  show('gaming');
})();
