(() => {
  'use strict';

  const dialog = document.createElement('dialog');
  dialog.className = 'captura-dialog';
  dialog.setAttribute('aria-labelledby', 'captura-titulo');
  dialog.innerHTML = `
    <header class="captura-cabecalho">
      <div class="captura-legenda"><strong id="captura-titulo"></strong><span></span></div>
      <div class="captura-comandos">
        <button type="button" data-acao="reduzir" aria-label="Reduzir zoom" title="Reduzir zoom (−)">−</button>
        <output aria-label="Zoom da captura" aria-live="polite"></output>
        <button type="button" data-acao="ampliar" aria-label="Aumentar zoom" title="Aumentar zoom (+)">+</button>
        <button type="button" data-acao="fechar" title="Fechar (Esc)">Fechar</button>
      </div>
    </header>
    <div class="captura-palco" tabindex="0" aria-label="Captura ampliada. Use as setas para percorrer a imagem.">
      <div class="captura-imagem"><img draggable="false" alt=""></div>
    </div>`;
  document.body.append(dialog);

  const palco = dialog.querySelector('.captura-palco');
  const quadro = dialog.querySelector('.captura-imagem');
  const imagem = quadro.querySelector('img');
  const titulo = dialog.querySelector('strong');
  const descricao = dialog.querySelector('.captura-legenda span');
  const reduzir = dialog.querySelector('[data-acao="reduzir"]');
  const ampliar = dialog.querySelector('[data-acao="ampliar"]');
  const escalaVisivel = dialog.querySelector('output');
  const escalas = [1, 1.5, 2, 3, 4];
  let nivel = 0;
  let origem, botaoDeOrigem, pontoInicial, arraste;

  function pontoCentral() {
    const area = palco.getBoundingClientRect();
    const foto = quadro.getBoundingClientRect();
    return {
      x: (area.left + palco.clientLeft + palco.clientWidth / 2 - foto.left) / foto.width,
      y: (area.top + palco.clientTop + palco.clientHeight / 2 - foto.top) / foto.height
    };
  }

  function enquadrar(ponto) {
    if (!dialog.open || !origem.naturalWidth) return;
    const proporcao = origem.naturalWidth / origem.naturalHeight;
    // Mede a área com a imagem recolhida para descontar somente o espaço do cabeçalho.
    quadro.style.width = '0';
    quadro.style.height = '0';
    const largura = Math.min(palco.clientWidth, palco.clientHeight * proporcao) * escalas[nivel];
    quadro.style.width = largura + 'px';
    quadro.style.height = largura / proporcao + 'px';
    palco.scrollLeft = quadro.offsetWidth * ponto.x - palco.clientWidth / 2;
    palco.scrollTop = quadro.offsetHeight * ponto.y - palco.clientHeight / 2;
    palco.toggleAttribute('data-movivel', palco.scrollWidth > palco.clientWidth || palco.scrollHeight > palco.clientHeight);
    reduzir.disabled = nivel === 0;
    ampliar.disabled = nivel === escalas.length - 1;
    escalaVisivel.textContent = Math.round(escalas[nivel] * 100) + '%';
  }

  function mudarNivel(delta) {
    const novo = Math.max(0, Math.min(nivel + delta, escalas.length - 1));
    if (novo === nivel) return;
    const ponto = pontoCentral();
    nivel = novo;
    enquadrar(ponto);
  }

  function abrir(frame, botao) {
    origem = frame.querySelector('.zoomer > img');
    botaoDeOrigem = botao;
    imagem.src = origem.currentSrc || origem.src;
    imagem.alt = origem.alt;
    quadro.querySelectorAll('.brandfix, .captura-alvo').forEach(el => el.remove());
    const marca = frame.querySelector('.brandfix');
    if (marca) quadro.append(marca.cloneNode(true));

    const slide = frame.closest('.slide');
    const alvo = frame.querySelector('.spot.cur');
    const nota = slide.querySelector('.notes .note.cur');
    titulo.textContent = nota ? nota.querySelector('h3').textContent : origem.alt;
    descricao.textContent = nota ? ' · ' + nota.querySelector('p').textContent : '';
    pontoInicial = { x: .5, y: .5 };
    nivel = 0;
    if (alvo) {
      const foco = document.createElement('div');
      foco.className = 'captura-alvo';
      foco.style.cssText = alvo.style.cssText;
      quadro.append(foco);
      const { x, y, w, h } = alvo.dataset;
      pontoInicial = { x: (+x + w / 2) / 100, y: (+y + h / 2) / 100 };
    }
    dialog.showModal();
    if (alvo) {
      const larguraBase = Math.min(palco.clientWidth, palco.clientHeight * origem.naturalWidth / origem.naturalHeight);
      const alturaBase = larguraBase * origem.naturalHeight / origem.naturalWidth;
      const limite = Math.min(palco.clientWidth / (larguraBase * alvo.dataset.w / 100), palco.clientHeight / (alturaBase * alvo.dataset.h / 100));
      nivel = Math.max(0, escalas.findLastIndex(escala => escala <= Math.min(limite, 2)));
    }
    enquadrar(pontoInicial);
    palco.focus({ preventScroll: true });
  }

  for (const frame of document.querySelectorAll('.slide .frame')) {
    const original = frame.querySelector('.zoomer > img');
    if (!original) continue;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'captura-abrir';
    botao.textContent = 'Ampliar';
    botao.setAttribute('aria-haspopup', 'dialog');
    botao.setAttribute('aria-label', 'Ampliar captura · ' + original.alt);
    frame.querySelector('.bar').append(botao);
    botao.addEventListener('keydown', evento => {
      if (evento.key === 'Enter' || evento.key === ' ') evento.stopPropagation();
    });
    botao.addEventListener('click', () => abrir(frame, botao));
    frame.querySelector('.view').addEventListener('click', () => abrir(frame, botao));
  }

  const desktop = matchMedia('(min-width: 981px)');
  const notas = document.querySelectorAll('.shot .note');
  function ajustarNotas() {
    for (const nota of notas) {
      if (desktop.matches) {
        nota.tabIndex = 0;
        nota.setAttribute('role', 'button');
      } else {
        nota.removeAttribute('tabindex');
        nota.removeAttribute('role');
      }
    }
  }
  ajustarNotas();
  desktop.addEventListener('change', ajustarNotas);
  for (const nota of notas) {
    nota.addEventListener('keydown', evento => {
      if (evento.key === 'Enter' || evento.key === ' ') {
        evento.preventDefault();
        evento.stopPropagation();
        nota.click();
      }
    });
  }

  reduzir.addEventListener('click', () => mudarNivel(-1));
  ampliar.addEventListener('click', () => mudarNivel(1));
  dialog.querySelector('[data-acao="fechar"]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => botaoDeOrigem.focus({ preventScroll: true }));
  dialog.addEventListener('keydown', evento => {
    // O teclado da apresentação volta a funcionar ao fechar a captura.
    evento.stopPropagation();
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    switch (evento.key) {
      case '+': case '=': mudarNivel(1); break;
      case '-': mudarNivel(-1); break;
      case 'ArrowRight': palco.scrollLeft += palco.clientWidth / 5; break;
      case 'ArrowLeft': palco.scrollLeft -= palco.clientWidth / 5; break;
      case 'ArrowDown': palco.scrollTop += palco.clientHeight / 5; break;
      case 'ArrowUp': palco.scrollTop -= palco.clientHeight / 5; break;
      default: return;
    }
    evento.preventDefault();
  });
  for (const nome of ['touchstart', 'touchend']) {
    dialog.addEventListener(nome, evento => evento.stopPropagation(), { passive: true });
  }
  palco.addEventListener('pointerdown', evento => {
    if (evento.pointerType !== 'mouse' || evento.button !== 0 || !palco.hasAttribute('data-movivel')) return;
    arraste = { x: evento.clientX, y: evento.clientY, esquerda: palco.scrollLeft, topo: palco.scrollTop };
    palco.setPointerCapture(evento.pointerId);
    palco.setAttribute('data-arrastando', '');
  });
  palco.addEventListener('pointermove', evento => {
    if (!arraste) return;
    palco.scrollLeft = arraste.esquerda + arraste.x - evento.clientX;
    palco.scrollTop = arraste.topo + arraste.y - evento.clientY;
  });
  palco.addEventListener('lostpointercapture', () => {
    arraste = null;
    palco.removeAttribute('data-arrastando');
  });
  imagem.addEventListener('load', () => enquadrar(pontoInicial));
  window.addEventListener('resize', () => {
    if (dialog.open) enquadrar(pontoCentral());
  });
})();
