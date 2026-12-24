/**
 * MRL Equipe IA — Ponte Planilha
 * Planilha: "MRL Marques — Banco de Dados da Equipe IA"
 * Abas: Membros | Solicitacoes | Eventos
 *
 * GET  ?acao=dados            -> estado completo em JSON (público, só leitura)
 * POST { acao, senha, ... }   -> escrita, exige a senha da propriedade SENHA_EQUIPE
 *   acoes: registrarSolicitacao {titulo}
 *          atualizarMembro {membro, status, etapa}
 *          adicionarEvento {membro, texto}
 *          concluirSolicitacao {resultado}
 *
 * A senha NUNCA fica neste código nem no site:
 * Configurações do projeto > Propriedades do script > SENHA_EQUIPE
 */

var PLANILHA_ID = "1ujshN-OTMTI5vPHMWlnqPwO59BB5dKG5tM7rzNgQcC8";
var FUSO = "America/Sao_Paulo";
var STATUS_VALIDOS = ["ocioso", "trabalhando", "aguardando", "concluido", "erro"];

function planilha_() {
  return SpreadsheetApp.openById(PLANILHA_ID);
}

function aba_(nome) {
  var ss = planilha_();
  var sh = ss.getSheetByName(nome);
  if (!sh) sh = ss.insertSheet(nome);
  return sh;
}

function linhas_(nome) {
  var valores = aba_(nome).getDataRange().getValues();
  if (valores.length < 2) return [];
  var cabecalho = valores[0].map(function (c) { return String(c).trim(); });
  var saida = [];
  for (var i = 1; i < valores.length; i++) {
    var obj = {};
    var vazia = true;
    for (var j = 0; j < cabecalho.length; j++) {
      var v = valores[i][j];
      if (v instanceof Date) v = Utilities.formatDate(v, FUSO, "yyyy-MM-dd'T'HH:mm:ss");
      obj[cabecalho[j]] = v == null ? "" : String(v);
      if (obj[cabecalho[j]] !== "") vazia = false;
    }
    if (!vazia) saida.push(obj);
  }
  return saida;
}

function estado_() {
  var membros = linhas_("Membros");
  var solicitacoes = linhas_("Solicitacoes");
  var eventos = linhas_("Eventos");
  var atual = null;
  var historico = [];
  solicitacoes.forEach(function (s) {
    if (s.status === "ativa") atual = s;
    else if (s.status === "concluida") historico.push(s);
  });
  historico.reverse();
  var eventosAtual = atual
    ? eventos.filter(function (e) { return String(e.solicitacao_id) === String(atual.id); })
    : [];
  var novas = solicitacoes.filter(function (s) { return s.status === "nova"; });
  return {
    ok: true,
    solicitacoesNovas: novas,
    membros: membros,
    solicitacaoAtual: atual,
    eventos: eventosAtual,
    historico: historico.slice(0, 20)
  };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var acao = (e && e.parameter && e.parameter.acao) || "dados";
  if (acao === "dados") return json_(estado_());
  return json_({ ok: false, erro: "acao_desconhecida" });
}

function proximoId_(nome) {
  var linhas = linhas_(nome);
  var maior = 0;
  linhas.forEach(function (l) {
    var n = parseInt(l.id, 10);
    if (!isNaN(n) && n > maior) maior = n;
  });
  return maior + 1;
}

function agora_() {
  return Utilities.formatDate(new Date(), FUSO, "yyyy-MM-dd'T'HH:mm:ss");
}

function registrarSolicitacao_(titulo) {
  var sh = aba_("Solicitacoes");
  var id = proximoId_("Solicitacoes");
  sh.appendRow([id, titulo, "ativa", agora_(), "", ""]);
  // Reseta a equipe: Muse trabalhando, demais ociosos.
  atualizarMembro_("muse", "trabalhando", titulo);
  atualizarMembro_("gemini", "ocioso", "Aguardando tarefa");
  atualizarMembro_("openrouter", "ocioso", "Aguardando tarefa");
  adicionarEvento_("muse", "Solicitação registrada: " + titulo, id);
  return { ok: true, id: id };
}

function atualizarMembro_(membro, status, etapa) {
  if (STATUS_VALIDOS.indexOf(status) === -1) return { ok: false, erro: "status_invalido" };
  var sh = aba_("Membros");
  var valores = sh.getDataRange().getValues();
  for (var i = 1; i < valores.length; i++) {
    if (String(valores[i][0]) === String(membro)) {
      sh.getRange(i + 1, 4).setValue(status);
      if (etapa != null) sh.getRange(i + 1, 5).setValue(etapa);
      return { ok: true };
    }
  }
  return { ok: false, erro: "membro_nao_encontrado" };
}

function solicitacaoAtiva_() {
  var solicitacoes = linhas_("Solicitacoes");
  for (var i = 0; i < solicitacoes.length; i++) {
    if (solicitacoes[i].status === "ativa") return solicitacoes[i];
  }
  return null;
}

function adicionarEvento_(membro, texto, solicitacaoId) {
  var atual = solicitacaoId ? { id: solicitacaoId } : solicitacaoAtiva_();
  var sh = aba_("Eventos");
  sh.appendRow([proximoId_("Eventos"), atual ? atual.id : "", membro || "", texto, agora_()]);
  return { ok: true };
}

function concluirSolicitacao_(resultado) {
  var atual = solicitacaoAtiva_();
  if (!atual) return { ok: false, erro: "sem_solicitacao_ativa" };
  var sh = aba_("Solicitacoes");
  var valores = sh.getDataRange().getValues();
  for (var i = 1; i < valores.length; i++) {
    if (String(valores[i][0]) === String(atual.id)) {
      sh.getRange(i + 1, 3).setValue("concluida");
      sh.getRange(i + 1, 5).setValue(agora_());
      sh.getRange(i + 1, 6).setValue(resultado || "");
      break;
    }
  }
  adicionarEvento_("muse", "Solicitação concluída" + (resultado ? ": " + resultado : ""), atual.id);
  atualizarMembro_("muse", "ocioso", "Aguardando a próxima solicitação");
  atualizarMembro_("gemini", "ocioso", "Aguardando tarefa");
  atualizarMembro_("openrouter", "ocioso", "Aguardando tarefa");
  return { ok: true, id: atual.id };
}

function doPost(e) {
  var corpo;
  try {
    corpo = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, erro: "json_invalido" });
  }
  // Ação pública do painel: registrar pedido sem senha (só cria solicitação "nova").
  if (corpo.acao === "novaSolicitacao") {
    var titulo = String(corpo.titulo || "").trim();
    if (titulo.length < 3 || titulo.length > 200) {
      return json_({ ok: false, erro: "titulo_invalido" });
    }
    var travaPublica = LockService.getScriptLock();
    travaPublica.waitLock(10000);
    try {
      var idNovo = proximoId_("Solicitacoes");
      aba_("Solicitacoes").appendRow([idNovo, titulo, "nova", agora_(), "", ""]);
      adicionarEvento_("murilo", "Nova solicitação pelo painel: " + titulo, idNovo);
      return json_({ ok: true, id: idNovo });
    } finally {
      travaPublica.releaseLock();
    }
  }
  var senha = PropertiesService.getScriptProperties().getProperty("SENHA_EQUIPE");
  if (!senha) return json_({ ok: false, erro: "senha_nao_configurada" });
  if (String(corpo.senha || "") !== String(senha)) {
    return json_({ ok: false, erro: "senha_incorreta" });
  }
  var trava = LockService.getScriptLock();
  trava.waitLock(10000);
  try {
    switch (corpo.acao) {
      case "registrarSolicitacao":
        return json_(registrarSolicitacao_(String(corpo.titulo || "Solicitação")));
      case "atualizarMembro":
        return json_(atualizarMembro_(corpo.membro, corpo.status, corpo.etapa));
      case "adicionarEvento":
        return json_(adicionarEvento_(corpo.membro, String(corpo.texto || "")));
      case "concluirSolicitacao":
        return json_(concluirSolicitacao_(String(corpo.resultado || "")));
      default:
        return json_({ ok: false, erro: "acao_desconhecida" });
    }
  } finally {
    trava.releaseLock();
  }
}
