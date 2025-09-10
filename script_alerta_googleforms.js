/**
 * =====================================================================================
 * SCRIPT DE AUTOMAÇÃO PARA GOOGLE FORMS - PDF PERSONALIZADO
 * =====================================================================================
 * Autor: [Seu Nome ou Nome da Empresa]
 * Versão: 1.0
 * Descrição: Este script captura as respostas de um formulário do Google,
 * gera um arquivo PDF formatado com um logotipo personalizado e as
 * respostas, e o envia para um endereço de e-mail pré-definido.
 * =====================================================================================
 */

/**
 * ESTA É A FUNÇÃO PRINCIPAL
 * Esta função é acionada automaticamente sempre que um novo formulário é enviado
 * (requer a configuração de um "trigger" ou "acionador").
 * Ela coleta as respostas, gera um PDF personalizado com a marca AIQON e o envia por e-mail.
 *
 * @param {Object} e O objeto de evento passado pelo gatilho do Google Forms. Contém
 * todas as informações sobre o envio, incluindo as respostas.
 */
function enviarRespostasPorEmail(e) {
  // --- CONFIGURAÇÃO ---
  // Nesta seção, você define as variáveis que personalizam o script.
  
  // E-mail que receberá a notificação com o PDF em anexo.
  const emailDestinatario = "email_do_destinatario@exemplo.com.br"; 
  
  // URL pública do logotipo da sua empresa. A imagem deve estar acessível pela internet.
  // Recomendado: Use um link para um arquivo SVG ou PNG com fundo transparente.
  const logoUrl = "https://exemplo/assests/sualogo.svg";
  
  // --- FIM DA CONFIGURAÇÃO ---

  try {
    // O bloco 'try...catch' é uma boa prática para tratamento de erros.
    // Se qualquer código dentro do 'try' falhar, a execução pula para o 'catch'.

    // --- MANIPULAÇÃO DO LOGOTIPO ---
    // Busca a imagem a partir da URL fornecida.
    const imageBlob = UrlFetchApp.fetch(logoUrl).getBlob();
    
    // Converte a imagem (blob) para uma string Base64.
    // Isso permite que a imagem seja embutida diretamente no HTML do PDF,
    // garantindo que ela sempre será exibida, sem depender de um link externo.
    const logoBase64 = `data:${imageBlob.getContentType()};base64,${Utilities.base64Encode(imageBlob.getBytes())}`;

    // --- COLETA DAS RESPOSTAS DO FORMULÁRIO ---
    // Acessa o objeto de resposta do formulário a partir do evento (e).
    const formResponse = e.response;
    
    // Obtém o e-mail do participante que enviou o formulário.
    // (Isso só funciona se o formulário estiver configurado para coletar e-mails).
    const participanteEmail = formResponse.getRespondentEmail();
    
    // Obtém uma lista (array) com todas as respostas individuais (pergunta e resposta).
    const itemResponses = formResponse.getItemResponses();
    
    // --- CONSTRUÇÃO DO CONTEÚDO HTML PARA O PDF ---
    // Inicializa uma string vazia que armazenará o HTML das perguntas e respostas.
    let questionsAndAnswersHtml = '';
    
    // Itera sobre cada resposta individual para formatá-la em HTML.
    itemResponses.forEach(function(itemResponse) {
      let pergunta = itemResponse.getItem().getTitle(); // Pega o texto da pergunta.
      let resposta = itemResponse.getResponse();       // Pega o texto da resposta.
      
      // Medida de segurança e formatação: Escapa caracteres HTML especiais.
      // Isso evita que o HTML do PDF quebre se uma resposta contiver '<', '>', '&'.
      pergunta = pergunta.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      resposta = String(resposta).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      // Adiciona o HTML formatado da pergunta e resposta à nossa string principal.
      questionsAndAnswersHtml += `
        <h3>${pergunta}</h3>
        <p>${resposta}</p>
      `;
    });
    
    // --- CRIAÇÃO DO CORPO HTML COMPLETO ---
    // Monta o documento HTML final que será convertido em PDF.
    const htmlBody = `
      <html>
        <head>
          <style>
            /* Importa a fonte 'Roboto' do Google Fonts para um visual mais moderno. */
            @import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap');
            
            /* Estilos gerais para o corpo do PDF. */
            body { font-family: 'Roboto', Arial, sans-serif; margin: 40px; color: #333; }
            .container { max-width: 700px; margin: auto; }
            .logo { display: block; margin: 0 auto 20px auto; max-width: 220px; }
            h1 { color: #009688; text-align: center; font-size: 24px; font-weight: 700; border-bottom: 2px solid #f0f0f0; padding-bottom: 15px; margin-bottom: 10px; }
            .participant-info { text-align: center; font-size: 14px; color: #555; margin-bottom: 40px; }
            h3 { color: #009688; font-size: 16px; font-weight: 700; margin-top: 30px; }
            p { background-color: #f7f9f9; padding: 12px; border-radius: 5px; border-left: 4px solid #009688; font-size: 14px; line-height: 1.6; margin-top: 5px; }
          </style>
        </head>
        <body>
          <div class="container">
            <img src="${logoBase64}" alt="Logo" class="logo">
            
            <h1>Assunto do Formulário</h1>
            <p class="participant-info"><strong>Participante:</strong> ${participanteEmail}</p>
            
            ${questionsAndAnswersHtml}
          </div>
        </body>
      </html>
    `;
    
    // --- GERAÇÃO DO PDF E ENVIO DO E-MAIL ---
    // Cria um 'blob' (objeto de dados) a partir do nosso HTML.
    // O Google Apps Script usa esse blob para a conversão.
    const pdfBlob = Utilities.newBlob(htmlBody, 'text/html', `Respostas - ${participanteEmail}.pdf`)
                             .getAs('application/pdf'); // Converte o blob HTML para o formato PDF.
    
    // Define o assunto e o corpo do e-mail.
    const assunto = `Seu Assunto: ${participanteEmail}`;
    const corpoEmail = `Olá,\n\nUm novo formulário foi preenchido por ${participanteEmail}.\n\nAs respostas seguem em anexo no formato PDF.`;
    
    // Envia o e-mail usando o serviço MailApp.
    MailApp.sendEmail({
      to: emailDestinatario,
      subject: assunto,
      body: corpoEmail,
      attachments: [pdfBlob] // Anexa o PDF gerado.
    });
    
  } catch (error) {
    // Se ocorrer qualquer erro no bloco 'try', o código abaixo será executado.
    // Registra os detalhes do erro no log do Apps Script para facilitar a depuração.
    Logger.log(`Erro ao enviar e-mail: ${error.toString()} na linha ${error.lineNumber}`);
    Logger.log(`Stack (pilha de execução): ${error.stack}`);
  }
}

/**
 * FUNÇÃO DE TESTE MANUAL
 * Pega a última resposta enviada ao formulário e força a execução da 
 * função principal `enviarRespostasPorEmail` para fins de teste e depuração.
 * Isso evita a necessidade de preencher o formulário repetidamente durante o desenvolvimento.
 */
function testeForcado() {
  // Acessa o formulário ao qual este script está vinculado.
  const form = FormApp.getActiveForm();
  
  // Obtém todas as respostas já enviadas para este formulário.
  const allResponses = form.getResponses();
  
  // Verifica se existe pelo menos uma resposta para testar.
  if (allResponses.length === 0) {
    Logger.log("Nenhuma resposta encontrada para testar. Por favor, envie o formulário pelo menos uma vez.");
    return; // Encerra a função se não houver respostas.
  }
  
  // Pega a resposta mais recente (a última do array).
  const ultimaResposta = allResponses[allResponses.length - 1];
  
  // Simula o objeto de evento 'e' que o gatilho do formulário normalmente criaria.
  // A função principal precisa de um objeto com a propriedade 'response'.
  const eventoFalso = {
    response: ultimaResposta
  };

  // Chama a função principal, passando o nosso objeto de evento falso.
  enviarRespostasPorEmail(eventoFalso);
  
  // Informa no log que o teste foi concluído.
  Logger.log("Função de teste executada. Verifique o log acima para status e a caixa de entrada para o e-mail.");
}
