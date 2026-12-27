// Divisiones, filtros, búsqueda y orden. El carrito sigue en script.js.
(() => {
  const $ = s => document.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = $('#q'), brand = $('#brand'), sort = $('#sort'), chips = $('#chips');
  const grids = $$('#catalogos .grid').map(g => [g, $$('.card', g)]);
  let panel = $('#gaming'), cat = '';
  const title = s => s.querySelector('h3').textContent;

  function apply() {
    let n = 0;
    grids.forEach(([g, original]) => {
      const list = [...original];
      if (sort.value) list.sort((a, b) =>
        a.querySelector('h4').textContent.localeCompare(b.querySelector('h4').textContent, 'es') * (sort.value === 'az' ? 1 : -1));
      list.forEach(c => g.append(c));
    });
    $$('.subcat', panel).forEach(s => {
      let shown = 0;
      $$('.card', s).forEach(c => {
        const ok = (!cat || title(s) === cat)
          && (!brand.value || c.querySelector('.brandline').textContent === brand.value)
          && norm(c.querySelector('.body').firstElementChild.textContent + ' ' + c.querySelector('h4').textContent + ' ' + c.querySelector('p').textContent + ' ' + title(s)).includes(norm(q.value.trim()));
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
  // Los enlaces "Audio" del menú abren su división
  $$('a[href="#audio"]').forEach(a => a.addEventListener('click', () => show('audio')));
  show(location.hash === '#audio' ? 'audio' : 'gaming');
})();
