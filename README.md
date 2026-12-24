# Equipe Multi-IA MRL — Ao Vivo

Painel PWA preto e amarelo da MRL Marques para acompanhar a equipe multi-IA trabalhando:
**Muse** (maestro), **Gemini** (pesquisa e revisão) e **OpenRouter** (segunda opinião, modelos grátis).

- Site: https://mrlmarques.github.io/mrl-equipe-ia/
- Status animado por membro: ocioso, trabalhando, aguardando, concluído, erro
- Solicitação atual com cronômetro, linha do tempo e histórico
- Atualiza sozinho a cada 5 segundos; instalável no iPhone (Compartilhar > Adicionar à Tela de Início)

## Arquitetura

PWA no GitHub Pages + Google Sheets via Apps Script, no padrão MRL Marques.

- Planilha: **MRL Marques — Banco de Dados da Equipe IA** (abas `Membros`, `Solicitacoes`, `Eventos`)
- Apps Script: `apps-script/Codigo.gs` — `GET ?acao=dados` (leitura pública) e `POST` com senha
  da propriedade `SENHA_EQUIPE` para registrar solicitação, atualizar membro, adicionar evento e concluir.
- A senha fica só nas propriedades do script, nunca no site nem neste repositório.
- A URL da implantação fica em `js/config.js` (`apiUrl`). Vazia = modo demonstração com o estado atual.
