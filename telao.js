// As animações medem distâncias no sistema de coordenadas do slide.
const telao = (() => {
  const deck = document.getElementById('deck');
  const toolbar = document.getElementById('slide-zoom');
  const reset = toolbar.querySelector('[data-zoom-reset]');
  const decrease = toolbar.querySelector('[data-zoom-out]');
  const increase = toolbar.querySelector('[data-zoom-in]');
  const desktop = matchMedia('(min-width:981px)');
  const levels = [1, 1.25, 1.5, 2, 2.5];
  let level = 0;
  let x = 0;
  let y = 0;
  let drag;
  let suppressClick = false;

  function position(left, top) {
    const extra = levels[level] - 1;
    x = Math.max(-deck.clientWidth * extra, Math.min(0, left));
    y = Math.max(-deck.clientHeight * extra, Math.min(0, top));
    deck.style.transform = level ? `translate(${x}px, ${y}px) scale(${levels[level]})` : '';
  }

  function center() {
    position(deck.clientWidth * (1 - levels[level]) / 2, deck.clientHeight * (1 - levels[level]) / 2);
  }

  function select(next) {
    const previous = levels[level];
    level = Math.max(0, Math.min(levels.length - 1, next));
    const factor = levels[level] / previous;
    const cx = deck.clientWidth / 2, cy = deck.clientHeight / 2;
    position(cx - (cx - x) * factor, cy - (cy - y) * factor);
    reset.textContent = Math.round(100 * levels[level]) + '%';
    decrease.disabled = level === 0;
    increase.disabled = level === levels.length - 1;
    document.body.classList.toggle('zoom-ativo', level > 0);
  }

  increase.addEventListener('click', () => select(level + 1));
  decrease.addEventListener('click', () => select(level - 1));
  reset.addEventListener('click', () => select(0));
  document.addEventListener('keydown', event => {
    if (!desktop.matches || document.querySelector('dialog[open]') || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key;
    if (['+', '=', '-', '0'].includes(key) || (level && key === 'Escape')) {
      event.preventDefault();
      select(key === '-' ? level - 1 : key === '+' || key === '=' ? level + 1 : 0);
    } else if (level && event.shiftKey && key.startsWith('Arrow')) {
      event.preventDefault();
      position(x + ({ArrowRight:-1, ArrowLeft:1}[key] || 0) * innerWidth / 5,
               y + ({ArrowDown:-1, ArrowUp:1}[key] || 0) * innerHeight / 5);
    }
  });
  deck.addEventListener('pointerdown', event => {
    if (!level || !event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    drag = {id:event.pointerId, startX:event.clientX, startY:event.clientY, left:x, top:y};
  });
  window.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (!suppressClick && Math.hypot(dx, dy) < 5) return;
    if (!suppressClick) deck.setPointerCapture(event.pointerId);
    suppressClick = true;
    position(drag.left + dx, drag.top + dy);
  });
  function endDrag() { drag = null; }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('blur', endDrag);
  deck.addEventListener('dragstart', event => { if (level) event.preventDefault(); });
  deck.addEventListener('click', event => {
    if (suppressClick) { suppressClick = false; event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  deck.addEventListener('wheel', event => {
    if (!level || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    position(x - (event.shiftKey ? event.deltaY : event.deltaX) * unit,
             y - (event.shiftKey ? 0 : event.deltaY) * unit);
  }, {passive:false});
  window.addEventListener('resize', () => { if (!desktop.matches) select(0); else center(); });

  function rect(element) {
    const r = element.getBoundingClientRect(), scale = levels[level];
    return {left:(r.left-x)/scale, top:(r.top-y)/scale, width:r.width/scale, height:r.height/scale};
  }
  return {rect, center, get scale() { return levels[level]; }};
})();
