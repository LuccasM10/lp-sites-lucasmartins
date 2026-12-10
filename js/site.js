/* LP de Sites — Lucas Martins. Pixel da Meta, UTMs para o formulário e o WhatsApp, prévias em tela cheia e barra fixa. */
(function () {
  "use strict";

  /* ===== Configuração (único lugar para trocar) ===== */
  var PIXEL_ID = "952382878921996";                              // Pixel da Meta (o mesmo da LP v3)
  var WHATS = "553192386271";                                    // WhatsApp (31) 9238-6271
  var FORM = "https://form.lucasmartinsmkt.com.br/f/sites";      // formulário de 8 perguntas (abre o WhatsApp da Iza no final)
  var MSG = "Oi, Lucas! Vi sua página e quero um site para o meu negócio.";

  var local = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname) || location.protocol === "file:";
  var pixelOk = /^\d{10,20}$/.test(PIXEL_ID) && !local;

  /* ===== Meta Pixel (fora do ambiente local) ===== */
  if (pixelOk) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      var carrega = function () { t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }; /* carrega depois que a página aparece: eventos ficam na fila */
      if (b.readyState === "complete") setTimeout(carrega, 0); else f.addEventListener("load", function () { setTimeout(carrega, 0); });
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq.disablePushState = true; /* abrir prévia muda o endereço: não contar como PageView novo */
    window.fbq("set", "autoConfig", false, PIXEL_ID); /* sem cliques automáticos: usamos os nossos eventos */
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
  }
  function evento(nome, dados, custom) {
    if (local && window.console) console.log("[pixel]", custom ? "trackCustom" : "track", nome, dados || {});
    if (pixelOk && window.fbq) window.fbq(custom ? "trackCustom" : "track", nome, dados || {});
  }

  /* ===== UTMs: lidas da URL e guardadas na sessão (valem mesmo se a pessoa navegar) ===== */
  var CHAVES = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
  var origem = {};
  try { origem = JSON.parse(sessionStorage.getItem("lm_origem") || "{}"); } catch (e) {}
  try {
    var q = new URLSearchParams(location.search), achou = false;
    CHAVES.forEach(function (k) { var v = q.get(k); if (v) { origem[k] = v.slice(0, 200); achou = true; } });
    if (achou) sessionStorage.setItem("lm_origem", JSON.stringify(origem));
  } catch (e) {}

  function urlForm(extra) {
    var u = new URL(FORM);
    Object.keys(origem).forEach(function (k) { u.searchParams.set(k, origem[k]); });
    if (extra) Object.keys(extra).forEach(function (k) { u.searchParams.set(k, extra[k]); });
    return u.toString();
  }
  function urlWa(msg) {
    var utm = [];
    ["utm_source", "utm_campaign", "utm_content"].forEach(function (k) { if (origem[k]) utm.push(k.replace("utm_", "") + ": " + origem[k].slice(0, 60)); });
    var texto = (msg || MSG) + (utm.length ? "\n\n(" + utm.join(" | ") + ")" : "");
    return "https://wa.me/" + WHATS + "?text=" + encodeURIComponent(texto);
  }

  document.querySelectorAll(".js-form").forEach(function (a) {
    a.href = urlForm();
    a.addEventListener("click", function () {
      var extra = a._previa ? { previa: a._previa } : null;
      if (extra) a.href = urlForm(extra);
      evento("CliqueFormulario", { local: a.getAttribute("data-local") || "", previa: a._previa || "" }, true);
    });
  });
  document.querySelectorAll(".js-wa").forEach(function (a) {
    a.href = urlWa(a.getAttribute("data-msg"));
    a.addEventListener("click", function () {
      evento("Contact", { content_name: "whatsapp-" + (a.getAttribute("data-local") || "") });
    });
  });

  /* ===== Janelas (dialog nativo: Esc e o fundo fecham, o foco volta para quem abriu) ===== */
  function abrir(dlg, origemEl) {
    if (!dlg || typeof dlg.showModal !== "function") return;
    dlg._origem = origemEl;
    dlg.showModal();
    document.documentElement.style.overflow = "hidden";
  }
  document.querySelectorAll("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) { if (e.target === d || (e.target.closest && e.target.closest("[data-fecha]"))) d.close(); });
    d.addEventListener("close", function () {
      document.documentElement.style.overflow = "";
      if (d.id === "previa-dlg") { tela.innerHTML = ""; if (location.hash.indexOf("#previa-") === 0) history.replaceState(null, "", location.pathname + location.search); }
      if (d._origem) d._origem.focus({ preventScroll: true });
    });
  });

  /* ===== Prévias: abre a página inteira em tela cheia ===== */
  var dlgPrevia = document.getElementById("previa-dlg");
  var tela = dlgPrevia.querySelector(".previa__tela");
  var nomeEl = dlgPrevia.querySelector(".previa__nome");
  var ctaPrevia = dlgPrevia.querySelector(".js-form");

  function abrirPrevia(slug, nome, origemEl) {
    tela.innerHTML = "";
    var f = document.createElement("iframe");
    f.src = "previas/" + slug + "/";
    f.title = "Página de " + nome;
    tela.appendChild(f);
    nomeEl.textContent = nome;
    ctaPrevia._previa = slug;
    abrir(dlgPrevia, origemEl);
    history.replaceState(null, "", "#previa-" + slug);
    evento("ViewContent", { content_name: "previa-" + slug, content_category: "previas" });
  }
  function abrirSite(src, nome, origemEl) {
    tela.innerHTML = "";
    var img = document.createElement("img");
    img.className = "longa"; img.src = src; img.alt = "Página feita para " + nome + ", vista no celular.";
    tela.appendChild(img);
    tela.scrollTop = 0;
    nomeEl.textContent = nome;
    ctaPrevia._previa = "site-" + nome.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    abrir(dlgPrevia, origemEl);
    evento("ViewContent", { content_name: ctaPrevia._previa, content_category: "paginas" });
  }
  document.querySelectorAll("[data-previa]").forEach(function (b) {
    b.addEventListener("click", function () { abrirPrevia(b.getAttribute("data-previa"), b.getAttribute("data-nome"), b); });
  });
  document.querySelectorAll("[data-site]").forEach(function (b) {
    b.addEventListener("click", function () { abrirSite(b.getAttribute("data-site"), b.getAttribute("data-nome"), b); });
  });
  /* link direto para uma prévia: .../#previa-esmalteria */
  var m = location.hash.match(/^#previa-([a-z-]+)$/);
  if (m) { var b0 = document.querySelector('[data-previa="' + m[1] + '"]'); if (b0) abrirPrevia(m[1], b0.getAttribute("data-nome"), b0); }

  /* o botão "Quero uma página assim" de dentro da prévia chama o CTA principal daqui */
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin && !(local && e.origin === "null")) return;
    var d = e.data || {};
    if (d.tipo !== "lm-cta" || !/^[a-z-]{2,40}$/.test(d.previa || "")) return;
    evento("CliqueFormulario", { local: "dentro-da-previa", previa: d.previa }, true);
    location.href = urlForm({ previa: d.previa });
  });

  /* ===== Chips das prévias: rolam o trilho até o card (sem pular a página) ===== */
  var trilho = document.querySelector(".trilho");
  var chips = document.querySelectorAll(".chips a");
  chips.forEach(function (c) {
    c.addEventListener("click", function (e) {
      var alvo = document.querySelector(c.getAttribute("href"));
      if (!alvo || !trilho) return;
      e.preventDefault();
      trilho.scrollTo({ left: alvo.offsetLeft - trilho.offsetLeft - parseFloat(getComputedStyle(trilho).paddingLeft || 0), behavior: "smooth" });
    });
  });
  if (trilho && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        chips.forEach(function (c) { c.setAttribute("aria-current", c.getAttribute("href") === "#" + en.target.id ? "true" : "false"); });
      });
    }, { root: trilho, threshold: 0.6 });
    trilho.querySelectorAll(".pv").forEach(function (li) { io.observe(li); });
  }

  /* ===== Barra fixa no celular: aparece depois da primeira tela e some no CTA final ===== */
  var barra = document.querySelector(".barra"), hero = document.getElementById("hero"), final = document.getElementById("final");
  if (barra && hero) {
    barra.hidden = false;
    var pedido = false;
    var atualiza = function () {
      pedido = false;
      var passouHero = hero.getBoundingClientRect().bottom < 80;
      var noFinal = final && final.getBoundingClientRect().top < window.innerHeight * 0.8;
      barra.classList.toggle("on", passouHero && !noFinal);
    };
    window.addEventListener("scroll", function () { if (!pedido) { pedido = true; requestAnimationFrame(atualiza); } }, { passive: true });
    window.addEventListener("resize", atualiza);
    atualiza();
  }

  /* ===== Animações: blocos surgem ao rolar e os números contam ===== */
  var reduz = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduz && "IntersectionObserver" in window) {
    document.documentElement.classList.add("anima");
    var desktop = window.matchMedia("(min-width: 1024px)").matches;
    var alvos = [];
    var marca = function (el, atraso) { el.classList.add("rv"); if (atraso) el.style.setProperty("--d", atraso + "s"); alvos.push(el); };
    document.querySelectorAll(".secao .cabeca, .dor h2, .dor__virada, .chips, .mais__titulo, .previas > .wrap > .acoes, .quem__foto, .quem__texto > h2, .quem__texto > p, .oferta__grid > :not(.cabeca), #duvidas h2, .final__in > *" + (desktop ? "" : ", .trilho"))
      .forEach(function (el) { marca(el, 0); });
    document.querySelectorAll(".dor__lista, .itens, .passos, .numeros, .mais__grade, .faq, .oferta__lista" + (desktop ? ", .trilho" : ""))
      .forEach(function (g) { Array.prototype.forEach.call(g.children, function (el, i) { marca(el, Math.min(i, 6) * 0.08); }); });
    var conta = function (el) {
      var txt = el.textContent, m = txt.match(/\d+/); if (!m) return;
      var alvo = +m[0], ini = null;
      var passo = function (t) {
        if (ini === null) ini = t;
        var p = Math.min((t - ini) / 1200, 1), v = Math.round(alvo * (1 - Math.pow(1 - p, 3)));
        el.textContent = txt.replace(m[0], v);
        if (p < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    };
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("vis"); io.unobserve(e.target);
        var n = e.target.querySelector && e.target.parentNode.classList.contains("numeros") ? e.target.querySelector("strong") : null;
        if (n) conta(n);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    alvos.forEach(function (el) { io.observe(el); });
  }
})();
