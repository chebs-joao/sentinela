/* =====================================================================
   SENTINELA · landing: tema claro/escuro (igual ao do sistema), navegação,
   abertura, cartões empilhados, incidente fixo na tela, contadores, cópia de
   e-mail e o simulador embutido.
   Tudo funciona sem o GSAP; com ele (e com movimento permitido) ganha as
   animações.
   ===================================================================== */
(function () {
  "use strict";
  var d = document, raiz = d.documentElement;
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };
  var movimento = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  var temGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";

  /* ------------------------------------------------ tema (mesma regra e mesma chave do sistema) */
  var CHAVE = "sentinela-tema", escuroSO = matchMedia("(prefers-color-scheme: dark)");
  var SOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var LUA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  function temaAtual() { return raiz.getAttribute("data-theme") || (escuroSO.matches ? "dark" : "light"); }
  function pintarTema() {
    var escuro = temaAtual() === "dark", cor = $('meta[name="theme-color"]');
    $$("[data-tema]").forEach(function (b) {
      b.innerHTML = escuro ? SOL : LUA;
      b.setAttribute("aria-label", escuro ? "Usar tema claro" : "Usar tema escuro");
      b.title = b.getAttribute("aria-label");
    });
    if (cor) cor.setAttribute("content", escuro ? "#0f1113" : "#f7f7f5");
  }
  $$("[data-tema]").forEach(function (b) {
    b.addEventListener("click", function () {
      var novo = temaAtual() === "dark" ? "light" : "dark";
      raiz.setAttribute("data-theme", novo);
      try { localStorage.setItem(CHAVE, novo); } catch (e) { /* sem memória, sem problema */ }
      pintarTema();
    });
  });
  if (escuroSO.addEventListener) escuroSO.addEventListener("change", pintarTema);
  pintarTema();

  /* ------------------------------------------------ navegação */
  var nav = $("[data-nav]"), barra = $("[data-progresso]");
  function rolou() {
    var y = window.scrollY, h = raiz.scrollHeight - innerHeight;
    nav.classList.toggle("cheia", y > 24);
    if (barra) barra.style.setProperty("--p", h > 0 ? (y / h).toFixed(4) : 0);
  }
  addEventListener("scroll", rolou, { passive: true }); rolou();

  var menu = $("#menu"), botaoMenu = $("[data-menu]");
  if (botaoMenu) botaoMenu.addEventListener("click", function () {
    var aberto = !menu.classList.contains("aberto");
    menu.classList.toggle("aberto", aberto); botaoMenu.setAttribute("aria-expanded", aberto);
  });
  $$("#menu a").forEach(function (a) { a.addEventListener("click", function () { menu.classList.remove("aberto"); botaoMenu.setAttribute("aria-expanded", "false"); }); });

  // link da seção visível
  if ("IntersectionObserver" in window) {
    var links = {}; $$("#menu a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && links[e.target.id]) { $$("#menu a").forEach(function (a) { a.classList.remove("on"); }); links[e.target.id].classList.add("on"); } });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(links).forEach(function (id) { var s = d.getElementById(id); if (s) io.observe(s); });
  }

  /* ------------------------------------------------ copiar e-mail */
  var toast = $("[data-toast]"), toastT;
  function avisar(msg) { toast.textContent = msg; toast.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove("on"); }, 2200); }
  $$("[data-copiar]").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = b.getAttribute("data-copiar");
      var ok = function () { avisar("E-mail copiado: " + v); b.textContent = "Copiado ✓"; setTimeout(function () { b.textContent = "Copiar e-mail"; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(ok, function () { avisar(v); });
      else avisar(v);
    });
  });

  /* ------------------------------------------------ gravação do simulador ("Veja funcionando") */
  // Toca sozinha, sem som, só quando aparece na tela, e pausa ao sair. Com menos movimento
  // pedido (ou se o navegador barrar o autoplay), fica a capa com o botão de assistir.
  var vs = $("[data-video-sim]");
  if (vs) (function () {
    var v = $("video", vs), botao = $("[data-video-play]", vs), pausa = $("[data-video-pausa]", vs);
    var fases = $$(".fase", vs), inicios = [0].concat((vs.getAttribute("data-fases") || "").split(",").map(Number));
    var quer = movimento, raf = 0;
    function pintar() {
      var t = v.currentTime, dur = v.duration || 20;
      fases.forEach(function (f, k) {
        var ini = inicios[k], fim = k + 1 < inicios.length ? inicios[k + 1] : dur;
        var p = t <= ini ? 0 : t >= fim ? 1 : (t - ini) / (fim - ini);
        f.style.setProperty("--p", (p * 100).toFixed(1) + "%");
        f.classList.toggle("on", t >= ini && t < fim);
      });
    }
    function desenhar() { pintar(); if (!v.paused) raf = requestAnimationFrame(desenhar); }
    v.addEventListener("timeupdate", pintar); // rAF para em aba escondida; timeupdate não
    function tocar() {
      v.preload = "auto";
      var pr = v.play();
      if (pr && pr.catch) pr.catch(function () { botao.hidden = false; });
    }
    v.addEventListener("playing", function () {
      vs.classList.add("tocando"); botao.hidden = true; pausa.hidden = false;
      pausa.setAttribute("aria-label", "Pausar o vídeo"); pausa.setAttribute("aria-pressed", "false");
      cancelAnimationFrame(raf); raf = requestAnimationFrame(desenhar);
    });
    v.addEventListener("pause", function () {
      pausa.setAttribute("aria-label", "Continuar o vídeo"); pausa.setAttribute("aria-pressed", "true");
      cancelAnimationFrame(raf); desenhar();
    });
    botao.addEventListener("click", function () { quer = true; tocar(); });
    pausa.addEventListener("click", function () { if (v.paused) { quer = true; tocar(); } else { quer = false; v.pause(); } });
    if (!quer) botao.hidden = false;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { if (quer) tocar(); } else if (!v.paused) v.pause();
      }, { threshold: 0.35 }).observe(vs);
    } else if (quer) tocar();
  })();

  /* ------------------------------------------------ incidente: passos, telas, celular, relógio */
  var HORAS = ["12:08:04", "12:08:31", "12:09:10", "12:10:22", "12:12:05"];
  var passos = $$(".passo"), telas = $$("[data-tela]"), fones = $$("[data-fone]"), relogio = $("[data-relogio]"), numero = $("[data-inc-num]");
  var atual = -1;
  function passo(i) {
    if (i === atual || i < 0) return; atual = i;
    passos.forEach(function (p, k) { p.classList.toggle("on", k === i); });
    telas.forEach(function (t, k) { t.classList.toggle("on", k === i); });
    fones.forEach(function (f) { f.classList.toggle("on", (f.getAttribute("data-fone") === "b") === (i === 4)); });
    if (relogio) relogio.textContent = HORAS[i];
    if (numero) numero.textContent = i + 1;
  }
  passo(0);
  passos.forEach(function (p, k) { p.addEventListener("click", function () { passo(k); }); });

  /* ------------------------------------------------ contadores */
  function contar(el) {
    var alvo = +el.getAttribute("data-conta"), t0 = null;
    if (!movimento || alvo === 0) { el.textContent = alvo; return; }
    function q(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(q); }
    requestAnimationFrame(q);
  }

  var abertura = $(".abertura");
  if (!temGsap || !movimento) {
    raiz.classList.remove("anima");
    if (abertura) abertura.classList.add("fora");
    $$("[data-conta]").forEach(function (el) { el.textContent = el.getAttribute("data-conta"); });
    // sem GSAP: o incidente acompanha a rolagem pelos próprios passos
    if ("IntersectionObserver" in window) {
      var obsPassos = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) passo(passos.indexOf(e.target)); }); }, { rootMargin: "-45% 0px -45% 0px" });
      passos.forEach(function (p) { obsPassos.observe(p); });
    }
    return;
  }

  /* ================================================ com GSAP */
  window.__sentinela = true;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);

  // abertura (a "inicialização" do sistema) → entrada do topo
  var entrada = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
  entrada
    .to(".hero-titulo .linha", { opacity: 1, y: 0, duration: .8, stagger: .12 })
    .to("[data-hero]", { opacity: 1, y: 0, duration: .7, stagger: .08 }, "-=.55")
    .fromTo(".cartao-produto", { opacity: 0, y: 60, scale: .92 }, { opacity: 1, y: 0, scale: 1, duration: .9, stagger: .12, ease: "back.out(1.3)" }, "-=.8")
    .from(".chip", { opacity: 0, x: function (i) { return i ? 40 : -40; }, duration: .6, stagger: .3 }, "-=.3");
  function abrir() {
    if (abertura) gsap.to(abertura, { yPercent: -100, duration: .7, ease: "power3.inOut", onComplete: function () { abertura.classList.add("fora"); } });
    entrada.play(0);
  }
  var pronto = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
  Promise.race([pronto, new Promise(function (r) { setTimeout(r, 1200); })]).then(function () { setTimeout(abrir, 900); });

  // as janelas do topo flutuam devagar
  $$("[data-flutua]").forEach(function (c, i) { gsap.to(c, { y: i % 2 ? 12 : -12, duration: 3 + i * .6, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 2.4 }); });

  // revelar ao rolar
  ST.batch("[data-revela]", { start: "top 88%", once: true, onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: .8, stagger: .08, ease: "power3.out" }); } });

  // contadores
  $$("[data-conta]").forEach(function (el) { ST.create({ trigger: el, start: "top 85%", once: true, onEnter: function () { contar(el); } }); });

  var mm = gsap.matchMedia();

  // cartões empilhados: o de baixo encolhe e escurece quando o próximo cobre
  var cartas = $$(".carta");
  mm.add("(min-width: 861px)", function () {
    cartas.forEach(function (c, i) {
      var prox = cartas[i + 1]; if (!prox) return;
      gsap.fromTo(c, { scale: 1, filter: "brightness(1)" }, { scale: .94, filter: "brightness(.6)", ease: "none", scrollTrigger: { trigger: prox, start: "top 72%", end: "top " + (90 + (i + 1) * 12) + "px", scrub: true } });
    });
  });
  // a tela de cada cartão entra inclinada e assenta
  $$(".carta-foto").forEach(function (foto) {
    gsap.fromTo(foto, { rotate: 5, y: 60 }, { rotate: 0, y: 0, ease: "none", scrollTrigger: { trigger: foto.closest(".carta"), start: "top bottom", end: "top 35%", scrub: true } });
  });

  // incidente: fixo na tela larga, um passo a cada trecho de rolagem
  mm.add("(min-width: 1101px) and (min-height: 700px)", function () {
    var inc = $(".incidente"); inc.classList.add("fixo");
    ST.create({
      trigger: ".incidente", start: "top top", end: function () { return "+=" + Math.round(innerHeight * passos.length * .7); }, pin: true, scrub: true, invalidateOnRefresh: true,
      onUpdate: function (s) { passo(Math.min(passos.length - 1, Math.floor(s.progress * passos.length))); },
    });
    return function () { inc.classList.remove("fixo"); };
  });
  mm.add("(max-width: 1100px), (max-height: 699px)", function () {
    passos.forEach(function (p, k) { ST.create({ trigger: p, start: "top 60%", end: "bottom 40%", onToggle: function (s) { if (s.isActive) passo(k); } }); });
  });

  // galeria entra inclinada e assenta; o traço da chamada final se estica
  gsap.from(".vant", { rotate: function (i) { return i % 2 ? 6 : -6; }, y: 60, opacity: 0, duration: .9, stagger: .08, ease: "back.out(1.2)", scrollTrigger: { trigger: ".galeria", start: "top 80%", once: true } });
  gsap.from(".final .traco", { scaleX: 0, duration: .9, ease: "power3.out", scrollTrigger: { trigger: ".final", start: "top 70%", once: true } });

  addEventListener("load", function () { ST.refresh(); });
})();
