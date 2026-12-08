/* SENTINELA · tela de entrada do simulador.
   Sem JavaScript o formulário funciona do mesmo jeito (POST /entrar e redirecionamento);
   com ele, o erro aparece sem recarregar e o link direto (#/m/...) é mantido. */
(function (d) {
  "use strict";
  var form = d.querySelector("[data-entrar]");
  if (!form) return;
  var erro = d.querySelector("[data-erro]"), botao = d.querySelector("[data-botao]");
  var usuario = form.elements.usuario, senha = form.elements.senha;
  var q = new URLSearchParams(location.search);

  form.elements.volta.value = q.get("volta") || "";
  if (q.get("erro")) mostrarErro("Usuário ou senha não conferem. Confira e tente de novo.");
  (q.get("erro") ? senha : usuario).focus({ preventScroll: true });

  var ver = d.querySelector("[data-ver-senha]");
  ver.addEventListener("click", function () {
    var mostrar = senha.type === "password";
    senha.type = mostrar ? "text" : "password";
    ver.setAttribute("aria-pressed", mostrar ? "true" : "false");
    ver.setAttribute("aria-label", mostrar ? "Esconder senha" : "Mostrar senha");
    senha.focus();
  });

  function mostrarErro(texto) {
    erro.textContent = texto; erro.hidden = false;
    form.classList.remove("tremer"); void form.offsetWidth; form.classList.add("tremer");
  }

  form.addEventListener("submit", function (ev) {
    if (!window.fetch) return; // navegador antigo: envia o formulário normal
    ev.preventDefault();
    if (!usuario.value.trim() || !senha.value) { mostrarErro("Preencha o usuário e a senha."); (usuario.value.trim() ? senha : usuario).focus(); return; }
    erro.hidden = true; botao.disabled = true; botao.textContent = "Entrando…";
    fetch("/entrar", { method: "POST", body: new FormData(form), headers: { Accept: "application/json" }, credentials: "same-origin" })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (res) {
        if (res.j && res.j.ok && res.j.destino) { botao.textContent = "Abrindo o simulador…"; location.replace(res.j.destino + location.hash); return; }
        botao.disabled = false; botao.textContent = "Entrar";
        mostrarErro(res.status === 401 ? "Usuário ou senha não conferem. Confira e tente de novo." : "Não deu para entrar agora. Tente de novo em instantes.");
        senha.value = ""; senha.focus();
      })
      .catch(function () {
        botao.disabled = false; botao.textContent = "Entrar";
        mostrarErro("Sem conexão com o servidor. Confira a internet e tente de novo.");
      });
  });
})(document);
