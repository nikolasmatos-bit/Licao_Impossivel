window.Utils = {
    /* Cores dos status
       Relaciona cada status da ordem à sua classe visual. */
    classeStatus(status) {
        switch (status) {
            case 'Em execução': return 'andamento';
            case 'Concluída': return 'concluida';
            case 'Cancelada': return 'cancelada';
            default: return 'aberta';
        }
    },
    /* Número do WhatsApp
       Padroniza o telefone brasileiro para abrir o WhatsApp. */
    numeroWhatsApp(valor) {
        const numero = String(valor ?? '').replace(/\D/g, '');
        if (/^\d{10,11}$/.test(numero)) return `55${numero}`;
        if (/^55\d{10,11}$/.test(numero)) return numero;
        return '';
    },
    /* Datas do atendimento
       Converte datas do servidor e trata valores inválidos. */
    dataUTC(valor) {
        if (!valor) return null;
        let data = String(valor).trim().replace(' ', 'T');
        if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(data)) data += 'Z';
        const resultado = new Date(data);
        return Number.isNaN(resultado.getTime()) ? null : resultado;
    },
    formatarData(valor) {
        return this.dataUTC(valor)?.toLocaleDateString('pt-BR') || '—';
    },
    /* Mensagens da tela
       Exibe o resultado de uma ação, como sucesso ou erro. */
    mostrarMensagem(elemento, tipo, mensagem) {
        elemento.className = `mensagem ${tipo}`;
        elemento.textContent = mensagem;
    },
    /* Controle de envio
       Desativa o botão durante a operação para evitar envios repetidos. */
    async comCarregando(botao, operacao) {
        const desabilitadoAntes = botao.disabled;
        botao.disabled = true;
        try { return await operacao(); }
        finally { botao.disabled = desabilitadoAntes; }
    },
    /* Proteção do texto
       Protege a montagem do HTML contra a interpretação de texto como código. */
    escapeHTML(valor) {
        return String(valor ?? '').replace(/[&<>"']/g, caractere => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[caractere]);
    }
};
