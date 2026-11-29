/* ==========================================================
   Krypton FRC #9487 — interações (usado pelas 5 páginas)
   1) Menu   2) Estrelas + nave   3) Contadores   4) "Ver mais"
   5) Cards que expandem   6) Abas   7) Vídeo   8) Formulário
   ========================================================== */

(function () {
  'use strict';

  const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const limitar = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Aviso rápido (toast) ---------- */
  let toast;
  function avisar(texto) {
    if (!toast) {
      toast = document.createElement('div');
      toast.setAttribute('role', 'status');
      toast.style.cssText = 'position:fixed;left:50%;bottom:1.2rem;transform:translateX(-50%);z-index:99;background:#111;color:#fff;padding:.8rem 1.2rem;border-radius:10px;border:2px solid #2fd8a8;font-weight:600;max-width:90vw;text-align:center;transition:opacity .3s';
      document.body.appendChild(toast);
    }
    toast.textContent = texto;
    toast.style.opacity = '1';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.style.opacity = '0'; }, 3200);
  }

  /* ---------- 1) MENU ---------- */
  const botaoMenu = document.getElementById('menuToggle');
  const menu = document.getElementById('menu');
  if (botaoMenu && menu) {
    botaoMenu.addEventListener('click', () => {
      const abrir = !menu.classList.contains('is-aberto');
      menu.classList.toggle('is-aberto', abrir);
      botaoMenu.setAttribute('aria-expanded', String(abrir));
    });
  }

  // Botões que levam ao contato já escolhem o assunto
  document.querySelectorAll('a[data-assunto]').forEach((a) => {
    a.addEventListener('click', () => {
      const select = document.getElementById('assunto');
      if (select) select.value = a.dataset.assunto;
    });
  });

  // Links ainda sem endereço (TROCAR) avisam em vez de recarregar a página
  document.querySelectorAll('a[data-sem-link="true"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      avisar('Este link ainda será publicado pela equipe. Fale com a gente pelo formulário abaixo!');
    });
  });

  // O cabeçalho é fixo no topo: a altura real vira variável CSS (o hero e as âncoras usam)
  const cabecalho = document.querySelector('.cabecalho');
  const medirCabecalho = () => {
    if (cabecalho) document.documentElement.style.setProperty('--cab-altura', cabecalho.offsetHeight + 'px');
  };
  medirCabecalho();
  window.addEventListener('resize', medirCabecalho);
  if (botaoMenu) botaoMenu.addEventListener('click', medirCabecalho);

  /* ---------- 2) ESTRELAS + DECOLAGEM DA NAVE (só na Home) ---------- */
  const pista = document.querySelector('.hero-track');
  const camadas = document.querySelectorAll('.estrelas__camada');
  if (pista && camadas.length) {
    const quantidades = [260, 110, 45];
    const gerarEstrelas = () => {
      const largura = window.innerWidth;
      const altura = window.innerHeight * 1.6; // folga para o parallax
      camadas.forEach((camada, i) => {
        const sombras = [];
        for (let n = 0; n < quantidades[i]; n++) {
          const x = Math.round(Math.random() * largura);
          const y = Math.round(Math.random() * altura);
          const brilho = (0.35 + Math.random() * 0.65).toFixed(2);
          const cor = Math.random() < 0.18 ? `rgba(47,216,168,${brilho})` : `rgba(255,255,255,${brilho})`;
          sombras.push(`${x}px ${y}px 0 ${cor}`);
        }
        camada.style.boxShadow = sombras.join(',');
      });
    };
    gerarEstrelas();
    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(gerarEstrelas, 200); });

    const nave = document.getElementById('nave');
    const halo = document.getElementById('halo');
    const textoHero = document.getElementById('heroTexto');
    const dicaRolar = document.querySelector('.role');
    let alvo = 0, atual = 0, animando = false;
    const suave = (t) => t * t * (3 - 2 * t);

    // Decola acelerando (p^2.6), encolhe, gira deitada (rotateY), o texto sobe e some
    const desenhar = (p) => {
      const e = suave(p);
      const vh = window.innerHeight;
      nave.style.setProperty('--boost', (1 + p * 1.8).toFixed(3));
      nave.style.transform = `translateY(${-Math.pow(p, 2.6) * vh * 1.1}px) scale(${lerp(1, 0.15, e)}) rotateY(${p * p * 1080}deg)`;
      nave.style.opacity = 1 - limitar((p - 0.25) / 0.65, 0, 1);
      halo.style.transform = `translateY(${-e * vh * 0.35}px) scale(${lerp(1, 1.5, e)})`;
      halo.style.opacity = limitar(1 - e * 1.3, 0, 1);
      textoHero.style.transform = `translateY(${-p * vh * 0.25}px)`;
      textoHero.style.opacity = limitar(1 - p * 1.8, 0, 1);
      textoHero.style.visibility = p > 0.6 ? 'hidden' : 'visible'; // evita clicar em botões invisíveis
      if (dicaRolar) dicaRolar.style.opacity = limitar(1 - p * 4, 0, 1);
      camadas.forEach((c) => { c.style.transform = `translateY(${-p * vh * parseFloat(c.dataset.depth)}px)`; });
    };
    // Só anima enquanto há movimento (economiza bateria com a página parada)
    const loop = () => {
      atual = lerp(atual, alvo, 0.08);
      if (Math.abs(atual - alvo) < 0.0005) atual = alvo;
      desenhar(atual);
      if (atual !== alvo) requestAnimationFrame(loop); else animando = false;
    };
    const lerScroll = () => {
      const rolavel = pista.offsetHeight - window.innerHeight;
      alvo = rolavel > 0 ? limitar(window.scrollY / rolavel, 0, 1) : 0;
      if (!animando) { animando = true; requestAnimationFrame(loop); }
    };
    if (!reduzMovimento && nave) {
      window.addEventListener('scroll', lerScroll, { passive: true });
      window.addEventListener('resize', lerScroll);
      lerScroll();
      atual = alvo;
      desenhar(atual);
    }
  }

  /* ---------- Seções aparecem suavemente ao entrar na tela ---------- */
  if (!reduzMovimento && 'IntersectionObserver' in window) {
    const obsRevela = new IntersectionObserver((entradas, obs) => {
      entradas.forEach((ent) => { if (ent.isIntersecting) { ent.target.classList.add('is-visivel'); obs.unobserve(ent.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.faixa > .container, .contato > .container').forEach((el) => {
      el.classList.add('revela');
      obsRevela.observe(el);
    });
  }

  /* ---------- 3) CONTADORES ---------- */
  const formatar = (n) => n.toLocaleString('pt-BR');
  const animarContador = (el) => {
    const final = parseInt(el.dataset.alvo, 10);
    if (reduzMovimento) { el.textContent = formatar(final); return; }
    const inicio = performance.now();
    const passo = (agora) => {
      const t = limitar((agora - inicio) / 1500, 0, 1);
      el.textContent = formatar(Math.round(final * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };
  const obsContador = new IntersectionObserver((entradas, obs) => {
    entradas.forEach((e) => { if (e.isIntersecting) { animarContador(e.target); obs.unobserve(e.target); } });
  }, { threshold: 0.6 });
  document.querySelectorAll('.contador').forEach((c) => obsContador.observe(c));

  /* ---------- 4) "VER MAIS" (lista de membros) ---------- */
  document.querySelectorAll('[data-ver-mais]').forEach((botao) => {
    const lista = document.getElementById(botao.dataset.verMais);
    if (!lista) return;
    lista.dataset.expandido = 'false';
    botao.addEventListener('click', () => {
      const abrir = lista.dataset.expandido !== 'true';
      lista.dataset.expandido = String(abrir);
      botao.setAttribute('aria-expanded', String(abrir));
      botao.textContent = abrir ? botao.dataset.textoFechar : botao.dataset.textoAbrir;
      const extras = lista.querySelectorAll('.extra');
      extras.forEach((el) => el.classList.toggle('surgindo', abrir));
      if (abrir && extras[0]) { extras[0].tabIndex = -1; extras[0].focus({ preventScroll: true }); }
    });
  });

  /* ---------- 5) CARDS QUE EXPANDEM (Projetos sociais e MCI) ---------- */
  // Só um painel aberto por vez; o card aberto fica destacado; dá para fechar no topo ou no fim.
  const botoesAbrir = document.querySelectorAll('.card-exp__abrir');

  function fecharPainel(painel, devolverFoco) {
    if (!painel || painel.hidden) return;
    painel.hidden = true;
    const botao = document.querySelector(`[aria-controls="${painel.id}"]`);
    if (botao) {
      botao.setAttribute('aria-expanded', 'false');
      botao.querySelector('span').textContent = 'Ver mais';
      botao.closest('.card-exp').classList.remove('is-aberto');
      if (devolverFoco) {
        botao.focus({ preventScroll: true });
        botao.closest('.card-exp').scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth', block: 'nearest' });
      }
    }
  }

  botoesAbrir.forEach((botao) => {
    botao.addEventListener('click', () => {
      const painel = document.getElementById(botao.getAttribute('aria-controls'));
      const abrir = painel.hidden;
      document.querySelectorAll('.detalhe:not([hidden])').forEach((p) => fecharPainel(p, false));
      if (!abrir) return;
      painel.hidden = false;
      botao.setAttribute('aria-expanded', 'true');
      botao.querySelector('span').textContent = 'Ver menos';
      botao.closest('.card-exp').classList.add('is-aberto');
      painel.scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth', block: 'nearest' });
    });
  });
  document.querySelectorAll('[data-fechar]').forEach((b) => {
    b.addEventListener('click', () => fecharPainel(document.getElementById(b.dataset.fechar), true));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.detalhe:not([hidden])').forEach((p) => fecharPainel(p, true));
  });

  /* ---------- 6) ABAS (desmembramento do robô) ---------- */
  document.querySelectorAll('[role="tablist"]').forEach((lista) => {
    const abas = [...lista.querySelectorAll('[role="tab"]')];
    const selecionar = (aba, focar) => {
      abas.forEach((a) => {
        const ativa = a === aba;
        a.setAttribute('aria-selected', String(ativa));
        a.tabIndex = ativa ? 0 : -1;
        document.getElementById(a.getAttribute('aria-controls')).hidden = !ativa;
      });
      if (focar) aba.focus();
    };
    abas.forEach((aba, i) => {
      aba.addEventListener('click', () => selecionar(aba, false));
      aba.addEventListener('keydown', (e) => {
        const mapa = { ArrowRight: i + 1, ArrowLeft: i - 1 + abas.length, Home: 0, End: abas.length - 1 };
        if (e.key in mapa) { e.preventDefault(); selecionar(abas[mapa[e.key] % abas.length], true); }
      });
    });
  });

  /* ---------- 7) VÍDEO SOB DEMANDA ---------- */
  document.querySelectorAll('.video').forEach((caixa) => {
    const botao = caixa.querySelector('.video__play');
    botao.addEventListener('click', () => {
      const id = (caixa.dataset.youtube || '').trim();
      if (!id) {
        const busca = encodeURIComponent(caixa.dataset.busca || 'Krypton FRC 9487');
        window.open('https://www.youtube.com/results?search_query=' + busca, '_blank', 'noopener');
        return;
      }
      // O YouTube exige saber qual site está exibindo o vídeo (erro 153 sem isso).
      // Aberto direto do computador (file://) não existe site, então o vídeo abre no YouTube.
      if (!/^https?:$/.test(window.location.protocol)) {
        window.open('https://www.youtube.com/watch?v=' + encodeURIComponent(id), '_blank', 'noopener');
        return;
      }
      const iframe = document.createElement('iframe');
      const origem = encodeURIComponent(window.location.origin);
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&origin=${origem}`;
      iframe.title = botao.getAttribute('aria-label');
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      caixa.replaceChildren(iframe);
    });
  });

  /* ---------- 8) FORMULÁRIO DE CONTATO ---------- */
  // Para envio direto sem servidor, crie um formulário no Formspree e coloque a URL abaixo.
  const ENDPOINT_FORMULARIO = ''; // TROCAR: ex. 'https://formspree.io/f/abcdwxyz'
  const EMAIL_EQUIPE = 'krypton.frc@gmail.com';

  const form = document.getElementById('formContato');
  if (!form) return;
  const status = document.getElementById('formStatus');

  const regras = {
    nome: (v) => (v.trim().length < 2 ? 'Informe seu nome.' : ''),
    email: (v) => {
      if (!v.trim()) return 'Informe seu e-mail para podermos responder.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return 'E-mail incompleto. Ex.: voce@exemplo.com';
      return '';
    },
  };
  const validarCampo = (input) => {
    const erro = regras[input.name](input.value);
    input.closest('.campo').classList.toggle('is-invalido', !!erro);
    input.setAttribute('aria-invalid', erro ? 'true' : 'false');
    document.getElementById('erro-' + input.name).textContent = erro;
    return !erro;
  };
  Object.keys(regras).forEach((n) => {
    const input = form.elements[n];
    input.addEventListener('blur', () => { if (input.value) validarCampo(input); });
    input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') validarCampo(input); });
  });
  const mostrarStatus = (texto, ok) => {
    status.className = 'form__status ' + (ok ? 'is-ok' : 'is-erro');
    status.textContent = texto;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const invalidos = Object.keys(regras).map((n) => form.elements[n]).filter((i) => !validarCampo(i));
    if (invalidos.length) { mostrarStatus('Confira os campos marcados em vermelho.', false); invalidos[0].focus(); return; }

    const dados = Object.fromEntries(new FormData(form));
    const botao = form.querySelector('[type="submit"]');
    botao.disabled = true; botao.textContent = 'Enviando…';
    try {
      if (ENDPOINT_FORMULARIO) {
        const resp = await fetch(ENDPOINT_FORMULARIO, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(dados) });
        if (!resp.ok) throw new Error('falha');
        mostrarStatus(`Mensagem enviada! Obrigado, ${dados.nome.split(' ')[0]}. Responderemos em ${dados.email}.`, true);
        form.reset();
      } else {
        // Sem servidor: abre o app de e-mail com a mensagem pronta
        const opcao = form.elements.assunto.selectedOptions[0];
        const assunto = opcao.value ? opcao.text : 'Contato pelo site';
        const corpo = `Nome: ${dados.nome}\nE-mail: ${dados.email}\n\n${dados.mensagem || ''}`;
        window.location.href = `mailto:${EMAIL_EQUIPE}?subject=${encodeURIComponent('[Site] ' + assunto)}&body=${encodeURIComponent(corpo)}`;
        mostrarStatus('Abrimos seu aplicativo de e-mail com a mensagem pronta — é só enviar por lá.', true);
      }
    } catch (err) {
      mostrarStatus(`Não foi possível enviar agora. Tente de novo ou escreva para ${EMAIL_EQUIPE}.`, false);
    } finally {
      botao.disabled = false; botao.textContent = 'Enviar';
    }
  });
})();
