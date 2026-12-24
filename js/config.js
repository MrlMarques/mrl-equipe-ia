// URL do Apps Script (implantação "MRL Equipe IA v1").
// Enquanto estiver vazia, o painel roda em modo demonstração com o estado real atual.
// NUNCA coloque senha aqui: a senha fica só na propriedade SENHA_EQUIPE do script.
window.CONFIG_EQUIPE = {
  apiUrl: "https://script.google.com/macros/s/AKfycbyS0jUOeE1MQEnETxl3Vwyk8gZ8nMkvcyI5KGZxtqjjRP4u0yisWwXXd4XH1hPP6fhD/exec"
  ,limites: [
    { nome: "Gemini (Flash-Lite)", usado: 4, limite: 500, nota: "uso aproximado de hoje, atualizado pela equipe" },
    { nome: "OpenRouter (modelos :free)", usado: 12, limite: 50, nota: "uso aproximado de hoje, atualizado pela equipe" }
  ]
};
