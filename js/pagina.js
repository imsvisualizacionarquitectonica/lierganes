(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  let modo = 'render';
  const ruta = (m, k, c) => `img/${m}/${k}${c ? '-900' : ''}.webp`;
  const de = f => f.hasAttribute('data-doble') ? modo : (f.querySelector('img').getAttribute('src').includes('/clay/') ? 'clay' : 'render');
  $$('#modo button').forEach(b => b.addEventListener('click', () => {
    modo = b.dataset.m; $$('#modo button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $$('figure[data-doble]').forEach(f => { const i = f.querySelector('img'), k = f.dataset.k; i.srcset = `${ruta(modo, k, 1)} 900w, ${ruta(modo, k)} 1800w`; i.src = ruta(modo, k, 1); });
  }));
  $$('#comparador [data-p]').forEach(b => b.addEventListener('click', () => {
    $$('#comparador [data-p]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); const p = b.dataset.p, n = b.textContent;
    for (const [id, pre, t] of [['#cAct', 'actual', 'estado actual'], ['#cPro', 'propuesta', 'propuesta']]) { const i = $(id); i.src = `planos-svg/${pre}-${pre === 'propuesta' && b.dataset.pro || p}.svg`; i.alt = `${n}, ${t}`; i.parentElement.dataset.plano = i.getAttribute('src'); }
  }));
  const caja = $('#caja'), img = $('#cImg'), lona = $('.lona'); let lista = [], n = 0, z = 1, m = 'render';
  const encaja = () => { if (!img.naturalWidth) return; const r = img.naturalWidth / img.naturalHeight, w = lona.clientWidth, h = lona.clientHeight, a = Math.min(w, h * r) * z, cx = (lona.scrollLeft + w / 2) / Math.max(1, lona.scrollWidth), cy = (lona.scrollTop + h / 2) / Math.max(1, lona.scrollHeight); img.style.width = a + 'px'; lona.scrollLeft = cx * lona.scrollWidth - w / 2; lona.scrollTop = cy * lona.scrollHeight - h / 2; };
  const pon = () => { const b = lista[n], f = b.closest('figure'), p = b.dataset.plano, d = !p && f.hasAttribute('data-doble'); if (!p && !d) m = de(f);
    const s = p || ruta(d ? m : de(f), f.dataset.k); lona.classList.toggle('pl', !!p); img.alt = b.querySelector('img').alt; img.src = s; $('#cTit').textContent = f.querySelector('figcaption b').textContent; $('#cBaja').href = s; $('#cBaja').download = 'lierganes-' + s.split('/').slice(1).join('-').replace('clay', 'maqueta'); $('#cCambia').hidden = !d; $('#cCambia').textContent = m === 'clay' ? 'Con materiales' : 'Maqueta gris'; };
  img.addEventListener('load', encaja); addEventListener('resize', () => caja.open && encaja());
  $$('.abre').forEach(b => b.addEventListener('click', () => { const pl = !!b.dataset.plano; lista = $$('.abre').filter(x => !!x.dataset.plano === pl && !!x.closest('#comparador') === !!b.closest('#comparador')); n = lista.indexOf(b); z = 1; if (!pl) m = de(b.closest('figure')); caja.showModal(); pon(); encaja(); }));
  const ve = d => { n = (n + d + lista.length) % lista.length; z = 1; pon(); }, zoom = k => { z = Math.max(1, Math.min(8, z * k)); encaja(); };
  $('#cAnt').addEventListener('click', () => ve(-1)); $('#cSig').addEventListener('click', () => ve(1)); $('#cMas').addEventListener('click', () => zoom(1.5)); $('#cMenos').addEventListener('click', () => zoom(1 / 1.5)); $('#cCierra').addEventListener('click', () => caja.close());
  $('#cCambia').addEventListener('click', () => { m = m === 'clay' ? 'render' : 'clay'; pon(); });
  caja.addEventListener('close', () => lista[n]?.focus());
  caja.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' && z === 1) ve(-1); if (e.key === 'ArrowRight' && z === 1) ve(1); if (e.key === '+') zoom(1.5); if (e.key === '-') zoom(1 / 1.5); });
  lona.addEventListener('wheel', e => { if (e.ctrlKey || lona.classList.contains('pl')) { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2); } }, { passive: false });
  /* dentro de claude.ai la descarga pasa por su permiso; en una web normal funciona el enlace */
  let guarda = null; const enClaude = typeof window.claude?.use === 'function'; if (enClaude) window.claude.use('downloads').then(d => { guarda = d; }).catch(() => {});
  const avisa = x => { (caja.open ? caja : document.body).append($('#aviso')); $('#aviso').textContent = x; $('#aviso').hidden = false; clearTimeout(avisa.t); avisa.t = setTimeout(() => { $('#aviso').hidden = true; }, 6000); };
  if (enClaude) $$('a[download]').forEach(l => l.addEventListener('click', async e => { e.preventDefault(); if (!guarda) return avisa('Desde aquí no se puede descargar. Abre esta web en su propia pestaña.'); try { const r = await fetch(l.getAttribute('href')); await guarda.save({ filename: l.download, data: await r.blob() }); } catch { avisa('La descarga no se ha completado.'); } }));
  let a = null; lona.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { a = [e.clientX, e.clientY, lona.scrollLeft, lona.scrollTop]; e.preventDefault(); } });
  addEventListener('pointermove', e => { if (a) { lona.scrollLeft = a[2] - e.clientX + a[0]; lona.scrollTop = a[3] - e.clientY + a[1]; } }); addEventListener('pointerup', () => { a = null; });
})();
