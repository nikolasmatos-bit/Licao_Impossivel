const id = Number(new URLSearchParams(window.location.search).get('id'));
let ordem = null;
let acao = '';

/* Bloqueio de ordens encerradas
   Bloqueia alterações na ordem quando o atendimento está encerrado. */
function travarSeEncerrada() {
    const encerrada = ordem.status === 'Concluída' || ordem.status === 'Cancelada';
    document.getElementById('diagnostico').disabled = encerrada;
    document.getElementById('status').disabled = encerrada;
    document.getElementById('concluir-atendimento').disabled = encerrada;
    document.getElementById('cancelar-servico').disabled = encerrada;
    document.querySelectorAll('#form-interacao textarea, #form-interacao select, #form-interacao button').forEach(campo => {
        campo.disabled = encerrada;
    });
}

/* Dados do atendimento
   Preenche a tela com os dados da ordem selecionada. */
function mostrarDados() {
    if (!ordem) {
        document.getElementById('titulo-os').textContent = 'OS não encontrada';
        document.getElementById('descricao-os').textContent = 'Volte para a lista e escolha uma ordem válida.';
        return;
    }

    document.getElementById('titulo-os').textContent = 'OS #' + String(ordem.id).padStart(3, '0');
    document.getElementById('cliente-os').textContent = ordem.cliente;
    document.getElementById('tecnico-os').textContent = ordem.tecnico || '—';
    document.getElementById('equipamento-os').textContent = ordem.equipamento;
    document.getElementById('prioridade-os').textContent = ordem.prioridade;
    document.getElementById('data-os').textContent = Utils.formatarData(ordem.aberta_em);
    document.getElementById('descricao-os').textContent = ordem.descricao;

    document.getElementById('status-os').textContent = ordem.status;
    document.getElementById('status-os').className = 'status ' + Utils.classeStatus(ordem.status);

    document.getElementById('status').value = ordem.status;
    document.getElementById('diagnostico').value = ordem.diagnostico || '';

    const telefone = Utils.numeroWhatsApp(ordem.cliente_telefone);
    const whatsapp = document.getElementById('whatsapp-cliente');
    whatsapp.hidden = !telefone;
    if (telefone) {
        whatsapp.href = `https://wa.me/${telefone}?text=${encodeURIComponent(`Olá, ${ordem.cliente}! Estamos atualizando sua OS #${ordem.id}.`)}`;
    }

    const email = document.getElementById('email-cliente');
    email.hidden = !ordem.cliente_email;
    if (ordem.cliente_email) email.href = `mailto:${ordem.cliente_email}`;

    travarSeEncerrada();
}

/* Salvamento das alterações
   Envia a alteração de status e o diagnóstico ao servidor. */
function salvar(status, diagnostico) {
    apiFetch('/api/ordens/' + ordem.id + '/status', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: status, diagnostico: diagnostico })
    })
    .then(r => r.json())
    .then(dados => {
        if (dados.erro) {
            alert('Erro: ' + dados.erro);
            return;
        }
        ordem.status = status;
        ordem.diagnostico = diagnostico;
        mostrarDados();
        carregarInteracoes();

        const mensagem = document.getElementById('mensagem-resposta');
        mensagem.className = 'mensagem sucesso';
        mensagem.textContent = 'Resposta salva com sucesso!';
    })
    .catch(() => alert('Servidor offline.'));
}

/* Histórico do atendimento
   Busca e exibe o histórico de mensagens da ordem. */
async function carregarInteracoes() {
    const timeline = document.getElementById('timeline-interacoes');
    try {
        const resposta = await apiFetch(`/api/ordens/${ordem.id}/interacoes`);
        const interacoes = await resposta.json();
        timeline.replaceChildren();

        if (!interacoes.length) {
            const vazio = document.createElement('li');
            vazio.className = 'timeline-empty';
            vazio.textContent = 'Nenhuma interação registrada nesta ordem.';
            timeline.append(vazio);
            return;
        }

        interacoes.forEach(interacao => {
            const item = document.createElement('li');
            item.className = 'timeline-item';
            const topo = document.createElement('div');
            topo.className = 'timeline-meta';
            const canal = document.createElement('strong');
            canal.textContent = interacao.canal;
            const data = document.createElement('time');
            const criadoEm = Utils.dataUTC(interacao.criado_em);
            if (criadoEm) data.dateTime = criadoEm.toISOString();
            data.textContent = criadoEm?.toLocaleString('pt-BR') || '—';
            const texto = document.createElement('p');
            texto.textContent = interacao.mensagem;
            topo.append(canal, data);
            item.append(topo, texto);
            timeline.append(item);
        });
    } catch {
        timeline.textContent = 'Não foi possível carregar o histórico.';
    }
}

/* Registro de mensagens
   Registra a mensagem e, quando solicitado, prepara o WhatsApp. */
async function registrarInteracao(canal, abrirWhatsApp = false) {
    const campo = document.getElementById('mensagem-interacao');
    const feedback = document.getElementById('mensagem-interacao-feedback');
    const texto = campo.value.trim();
    const telefone = Utils.numeroWhatsApp(ordem.cliente_telefone);
    if (!texto) {
        feedback.className = 'mensagem erro';
        feedback.textContent = 'Escreva uma mensagem antes de registrar.';
        campo.focus();
        return;
    }
    if (abrirWhatsApp && !telefone) {
        feedback.className = 'mensagem erro';
        feedback.textContent = 'Cadastre um telefone válido com DDD para preparar o WhatsApp.';
        return;
    }

    const janela = abrirWhatsApp ? window.open('about:blank', '_blank') : null;
    try {
        const resposta = await apiFetch(`/api/ordens/${ordem.id}/interacoes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ canal, mensagem: texto })
        });
        const dados = await resposta.json();
        if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível registrar a interação.');

        campo.value = '';
        document.getElementById('contador-mensagem').textContent = '0 / 2.000';
        feedback.className = 'mensagem sucesso';
        feedback.textContent = abrirWhatsApp ? 'Mensagem registrada. O WhatsApp foi aberto com o texto pronto.' : 'Interação registrada no histórico.';
        await carregarInteracoes();

        if (abrirWhatsApp) {
            const url = `https://wa.me/${telefone}?text=${encodeURIComponent(texto)}`;
            if (janela) janela.location.href = url;
            else feedback.textContent = 'Interação registrada. Permita pop-ups para abrir o WhatsApp.';
        }
    } catch (erro) {
        if (janela) janela.close();
        feedback.className = 'mensagem erro';
        feedback.textContent = erro.message;
    }
}

/* Janela de confirmação
   Solicita confirmação antes de concluir ou cancelar o atendimento. */
function abrirModal(tipo) {
    acao = tipo;
    document.getElementById('titulo-modal').textContent =
        tipo === 'concluir' ? 'Concluir atendimento' : 'Cancelar serviço';
    document.getElementById('texto-modal').textContent =
        'Depois disso a ordem será encerrada e não poderá mais ser alterada. Deseja confirmar?';
    document.getElementById('modal-confirmacao').classList.remove('hidden');
}

function fecharModal() {
    acao = '';
    document.getElementById('modal-confirmacao').classList.add('hidden');
}

/* Ações dos formulários
   Liga os formulários e botões às funções de atualização, mensagens e confirmação. */
document.getElementById('form-resposta').addEventListener('submit', function (event) {
    event.preventDefault();
    if (!ordem) return;
    salvar(document.getElementById('status').value, document.getElementById('diagnostico').value.trim());
});

document.getElementById('form-interacao').addEventListener('submit', event => {
    event.preventDefault();
    registrarInteracao(document.getElementById('canal-interacao').value);
});
document.getElementById('mensagem-interacao').addEventListener('input', event => {
    document.getElementById('contador-mensagem').textContent = `${event.target.value.length} / 2.000`;
});
document.getElementById('preparar-whatsapp').addEventListener('click', () => registrarInteracao('WhatsApp', true));

document.getElementById('concluir-atendimento').addEventListener('click', () => { if (ordem) abrirModal('concluir'); });
document.getElementById('cancelar-servico').addEventListener('click', () => { if (ordem) abrirModal('cancelar'); });

/* Confirmação da ação
   Executa a ação escolhida após a confirmação do usuário. */
document.getElementById('confirmar-acoes-modal').addEventListener('click', function () {
    const diagnostico = document.getElementById('diagnostico').value.trim();
    if (acao === 'concluir') {
        salvar('Concluída', diagnostico || 'Atendimento concluído com sucesso.');
    } else {
        salvar('Cancelada', diagnostico || 'Serviço cancelado.');
    }
    fecharModal();
});

document.getElementById('cancelar-acoes-modal').addEventListener('click', fecharModal);

/* Consulta da ordem
   Carrega os detalhes da ordem indicada no endereço da página. */
apiFetch('/api/ordens/' + id)
    .then(r => r.json())
    .then(dados => {
        ordem = dados.erro ? null : dados;
        mostrarDados();
        if (ordem) carregarInteracoes();
    })
    .catch(() => {
        ordem = null;
        mostrarDados();
    });
