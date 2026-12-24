(function () {
  "use strict";
  var API = (window.CONFIG_EQUIPE && window.CONFIG_EQUIPE.apiUrl) || "";

  // Estado real atual (modo demonstração enquanto a URL do Apps Script não é ligada).
  var DEMO = {
    membros: [
      { id: "gemini", nome: "Gemini", papel: "Pesquisa e revisão", status: "concluido", etapa: "Chave grátis criada e testada" },
      { id: "muse", nome: "Muse", papel: "Maestro — coordena e constrói", status: "trabalhando", etapa: "Criando a versão PWA do painel" },
      { id: "openrouter", nome: "OpenRouter", papel: "Segunda opinião — modelos grátis", status: "aguardando", etapa: "Ajuste de autenticação da chave" }
    ],
    solicitacaoAtual: { id: "2", titulo: "Versão PWA do painel no GitHub Pages", status: "ativa", inicio: "" },
    eventos: [
      { membro: "muse", texto: "Solicitação registrada: versão PWA do painel", quando: "" },
      { membro: "gemini", texto: "Chave grátis testada e respondendo", quando: "" },
      { membro: "openrouter", texto: "Aguardando ajuste de autenticação", quando: "" }
    ],
    historico: [
      { titulo: "Criando este painel da equipe", resultado: "Painel entregue ao Murilo" }
    ]
  };

  var ROTULOS = { ocioso: "Ocioso", trabalhando: "Trabalhando", aguardando: "Aguardando", concluido: "Concluído", erro: "Erro" };
  var INICIAIS = { muse: "M", gemini: "G", openrouter: "O" };
  var inicioLocal = Date.now();
  var inicioSolicitacao = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function hexagono() {
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="none" stroke="#ffc400" stroke-width="4"/>' +
      '<path d="M50 16v20M50 64v20M20 32l17 9M63 59l17 9M80 32L63 41M37 59L20 68" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="50" cy="16" r="4" fill="#fff"/><circle cx="50" cy="84" r="4" fill="#fff"/>' +
      '<circle cx="20" cy="32" r="4" fill="#fff"/><circle cx="80" cy="68" r="4" fill="#fff"/>' +
      '<circle cx="80" cy="32" r="4" fill="#fff"/><circle cx="20" cy="68" r="4" fill="#fff"/></svg>';
  }

  function circuito() {
    return '<svg class="trilhas" viewBox="0 0 300 220" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="trilha" d="M0 36 H84 L112 64 H196 L224 36 H300"/>' +
      '<path class="trilha" d="M0 184 H70 L98 156 H202 L230 184 H300"/>' +
      '<path class="trilha fina" d="M28 220 V150 L56 122 V66 L28 38 V0"/>' +
      '<path class="trilha fina" d="M272 220 V150 L244 122 V66 L272 38 V0"/>' +
      '<path class="pulso" d="M0 36 H84 L112 64 H196 L224 36 H300"/>' +
      '<path class="pulso p2" d="M300 184 H230 L202 156 H98 L70 184 H0"/>' +
      '<circle class="no" cx="84" cy="36" r="4"/><circle class="no" cx="224" cy="36" r="4"/>' +
      '<circle class="no" cx="70" cy="184" r="4"/><circle class="no" cx="230" cy="184" r="4"/>' +
      '<circle class="no" cx="28" cy="122" r="3.5"/><circle class="no" cx="272" cy="122" r="3.5"/></svg>';
  }

  function formatarQuando(q) {
    if (!q) return "";
    var d = new Date(q);
    if (isNaN(d.getTime())) return q;
    var agora = new Date();
    var hora = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    var mesmoDia = d.toDateString() === agora.toDateString();
    var ontem = new Date(agora); ontem.setDate(agora.getDate() - 1);
    if (mesmoDia) return "hoje às " + hora;
    if (d.toDateString() === ontem.toDateString()) return "ontem às " + hora;
    return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear() + " às " + hora;
  }

  function mostrarDetalhe(i) {
    var eventos = window.__eventosPainel || [];
    var el = document.getElementById("detalhePasso");
    if (!el) return;
    if (!eventos.length) { el.innerHTML = ""; return; }
    if (i >= eventos.length) i = 0;
    window.__passoSel = i;
    var e = eventos[i];
    var nome = { muse: "Muse", gemini: "Gemini", openrouter: "OpenRouter" }[e.membro] || e.membro || "";
    var ativo = i === 0 && window.__trabalhandoPainel;
    el.innerHTML = "<h4>" + (ativo ? "Em execução agora" : "Concluído") + "</h4>" +
      "<p>" + esc(e.texto) + "</p>" +
      '<p class="detalhe-meta">' + esc(nome) + (e.quando ? " • " + esc(formatarQuando(e.quando)) : "") + "</p>";
    var botoes = document.querySelectorAll(".passo");
    botoes.forEach(function (b, j) { b.classList.toggle("sel", j === i); });
  }

  function render(estado) {
    var membros = (estado.membros || []).slice();
    // Muse sempre no centro.
    membros.sort(function (a, b) {
      var ordem = { gemini: 0, muse: 1, openrouter: 2 };
      return (ordem[a.id] != null ? ordem[a.id] : 9) - (ordem[b.id] != null ? ordem[b.id] : 9);
    });
    document.getElementById("equipe").innerHTML = membros.map(function (m) {
      var st = ROTULOS[m.status] ? m.status : "ocioso";
      return '<article class="membro ' + st + '">' + circuito() +
        '<div class="nucleo arte-agente"><img class="logo-cartao" src="' + ((window.ARTES_AGENTES || {})[INICIAIS[m.id]] || window.LOGO_MRL || "") + '" alt="Arte ' + esc(m.nome) + '"></div>' +
        "<h3>" + esc(m.nome) + "</h3>" +
        '<p class="papel">' + esc(m.papel) + "</p>" +
        '<span class="lampada st-' + st + '"><i></i>' + ROTULOS[st] + "</span>" +
        '<p class="etapa">' + esc(m.etapa || "") + "</p>" +
        '<div class="eq" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>' +
        "</article>";
    }).join("");

    var atual = estado.solicitacaoAtual;
    document.getElementById("solTitulo").textContent = atual ? atual.titulo : "Nenhuma solicitação ativa";
    document.getElementById("solEstado").textContent = atual ? "equipe trabalhando…" : "equipe aguardando a próxima solicitação";
    inicioSolicitacao = atual && atual.inicio ? new Date(atual.inicio).getTime() : null;
    if (inicioSolicitacao && isNaN(inicioSolicitacao)) inicioSolicitacao = null;

    var eventos = (estado.eventos || []).slice().reverse();
    var trabalhando = membros.some(function (m) { return m.status === "trabalhando"; });
    window.__eventosPainel = eventos;
    window.__trabalhandoPainel = trabalhando;
    document.getElementById("eventos").innerHTML = eventos.map(function (e, i) {
      var nome = { muse: "Muse", gemini: "Gemini", openrouter: "OpenRouter" }[e.membro] || e.membro || "";
      var ativo = i === 0 && trabalhando;
      return '<li><button type="button" class="passo' + (ativo ? " ativo" : "") + (i === (window.__passoSel || 0) ? " sel" : "") + '" data-i="' + i + '">' +
        '<span class="passo-icone">' + (ativo ? '<span class="girando"></span>' : "✓") + "</span>" +
        '<span class="passo-texto">' + (ativo ? "<strong>Em execução:</strong> " : "") + esc(e.texto) +
        '<span class="passo-meta">' + esc(nome) + (e.quando ? " • " + esc(formatarQuando(e.quando)) : "") + "</span></span></button></li>";
    }).join("");
    document.getElementById("eventosVazio").hidden = eventos.length > 0;
    mostrarDetalhe(window.__passoSel || 0);

    var hist = estado.historico || [];
    document.getElementById("historico").innerHTML = hist.map(function (h) {
      return '<li><span class="ok">✔</span> ' + esc(h.titulo) +
        (h.resultado ? '<span class="resultado">' + esc(h.resultado) + "</span>" : "") + "</li>";
    }).join("");
    document.getElementById("historicoVazio").hidden = hist.length > 0;
  }

  function cronometro() {
    var base = inicioSolicitacao || inicioLocal;
    var seg = Math.max(0, Math.floor((Date.now() - base) / 1000));
    var h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
    var txt = (h > 0 ? String(h).padStart(2, "0") + ":" : "") +
      String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    document.getElementById("solCronometro").textContent = txt;
  }


  function renderizarLimites(dados) {
    var container = document.getElementById("lim-container");
    if (!container || !dados) return;
    container.innerHTML = "";
    dados.forEach(function (item) {
      var limite = item.limite > 0 ? item.limite : 1;
      var pct = Math.min(Math.max((item.usado / limite) * 100, 0), 100);
      var div = document.createElement("div");
      div.className = "lim-item";
      div.innerHTML = '<div class="lim-info"><span class="lim-nome">' + item.nome + '</span>' +
        '<span class="lim-valores">' + item.usado + " / " + item.limite + " (" + pct.toFixed(1) + '%)</span></div>' +
        '<div class="lim-barra-bg"><div class="lim-barra-fill' + (pct > 85 ? " lim-alerta" : "") + '" style="width:' + pct + '%"></div></div>' +
        (item.nota ? '<div class="lim-nota">' + item.nota + "</div>" : "");
      container.appendChild(div);
    });
  }


  function enviarNova() {
    var campo = document.getElementById("novaTitulo");
    var botao = document.getElementById("novaEnviar");
    var msg = document.getElementById("novaMsg");
    var titulo = (campo.value || "").trim();
    if (titulo.length < 3) { msg.hidden = false; msg.textContent = "Escreva a solicitação primeiro."; return; }
    botao.disabled = true; msg.hidden = false; msg.textContent = "Enviando...";
    fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ acao: "novaSolicitacao", titulo: titulo }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok) { campo.value = ""; msg.textContent = "Solicitação enviada! A equipe vai executar e registrar os passos aqui."; buscar(); }
        else { msg.textContent = "Não consegui enviar agora. Tente de novo em instantes."; }
      })
      .catch(function () { msg.textContent = "Não consegui enviar agora. Tente de novo em instantes."; })
      .finally(function () { botao.disabled = false; });
  }
  function renderNovas(novas) {
    var lista = document.getElementById("novasLista");
    if (!lista) return;
    lista.innerHTML = "";
    (novas || []).forEach(function (s) {
      var li = document.createElement("li");
      li.textContent = "⏳ " + s.titulo;
      lista.appendChild(li);
    });
  }

  function buscar() {
    if (!API) { render(DEMO); return; }
    fetch(API + "?acao=dados", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (dados) {
        if (dados && dados.ok) {
          document.getElementById("aoVivo").classList.remove("off");
          render(dados); renderNovas(dados.solicitacoesNovas);
        }
      })
      .catch(function () {
        document.getElementById("aoVivo").classList.add("off");
      });
  }

  var lt=document.getElementById("logoTopo"); if(lt && window.LOGO_MRL) lt.src=window.LOGO_MRL;
  document.getElementById("eventos").addEventListener("click", function (ev) { var b = ev.target.closest(".passo"); if (b) mostrarDetalhe(Number(b.dataset.i)); });
  renderizarLimites((window.CONFIG_EQUIPE || {}).limites);
  document.getElementById("novaEnviar").addEventListener("click", enviarNova);
  document.getElementById("novaTitulo").addEventListener("keydown", function (ev) { if (ev.key === "Enter") enviarNova(); });
  render(DEMO);
  buscar();
  setInterval(buscar, 5000);
  setInterval(cronometro, 1000);
  cronometro();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
