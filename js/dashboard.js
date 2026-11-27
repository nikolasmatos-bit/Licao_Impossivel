const statusDaFila = [
    { nome: 'Aberta', classe: 'aberta' },
    { nome: 'Em execução', classe: 'andamento' },
    { nome: 'Concluída', classe: 'concluida' },
    { nome: 'Cancelada', classe: 'cancelada' }
];

/* Gráfico de situações
   Monta a distribuição das ordens por status. */
function renderizarDistribuicao(dashboard) {
    const linhas = document.getElementById('distribuicao-status');
    const total = dashboard.total_os || 0;
    const quantidades = Object.fromEntries((dashboard.distribuicao || []).map(item => [item.status, item.total]));
    linhas.replaceChildren();

    statusDaFila.forEach(status => {
        const quantidade = quantidades[status.nome] || 0;
        const linha = document.createElement('div');
        linha.className = 'distribution-item';
        const cabecalho = document.createElement('div');
        cabecalho.className = 'distribution-label';
        const nome = document.createElement('span');
        nome.textContent = status.nome;
        const valor = document.createElement('strong');
        valor.textContent = `${quantidade} · ${total ? Math.round(quantidade / total * 100) : 0}%`;
        cabecalho.append(nome, valor);
        const trilho = document.createElement('div');
        trilho.className = 'distribution-track';
        trilho.setAttribute('role', 'progressbar');
        trilho.setAttribute('aria-label', `${status.nome}: ${quantidade} ordens`);
        trilho.setAttribute('aria-valuemin', '0');
        trilho.setAttribute('aria-valuemax', String(total || 1));
        trilho.setAttribute('aria-valuenow', String(quantidade));
        const preenchimento = document.createElement('span');
        preenchimento.className = `distribution-fill ${status.classe}`;
        preenchimento.style.width = `${total ? quantidade / total * 100 : 0}%`;
        trilho.append(preenchimento);
        linha.append(cabecalho, trilho);
        linhas.append(linha);
    });
}

/* Tabela de ordens
   Exibe as ordens no painel. */
function renderizarOrdens(ordens) {
    const tabela = document.getElementById('ordens-recentes');
    tabela.replaceChildren();
    ordens.slice(0, 5).forEach(ordem => {
        const linha = document.createElement('tr');
        const numero = document.createElement('td');
        numero.textContent = '#' + String(ordem.id).padStart(3, '0');
        const cliente = document.createElement('td');
        cliente.textContent = ordem.cliente;
        const equipamento = document.createElement('td');
        equipamento.textContent = ordem.equipamento;
        const status = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = 'status ' + Utils.classeStatus(ordem.status);
        badge.textContent = ordem.status;
        status.append(badge);
        const acao = document.createElement('td');
        const link = document.createElement('a');
        link.className = 'icon-action';
        link.href = 'detalhes.html?id=' + ordem.id;
        link.title = 'Abrir ordem';
        link.setAttribute('aria-label', 'Abrir ordem ' + ordem.id);
        link.textContent = 'Abrir';
        acao.append(link);
        linha.append(numero, cliente, equipamento, status, acao);
        tabela.append(linha);
    });

    if (!ordens.length) {
        const vazio = document.createElement('tr');
        const celula = document.createElement('td');
        celula.colSpan = 5;
        celula.className = 'lista-vazia';
        celula.textContent = 'Nenhuma ordem cadastrada.';
        vazio.append(celula);
        tabela.append(vazio);
    }
}

/* Atualização dos indicadores
   Busca os indicadores e as ordens para atualizar o painel. */
async function atualizarPainel() {
    const botao = document.getElementById('atualizar-painel');
    botao.disabled = true;
    botao.classList.add('is-loading');
    try {
        const [respostaDashboard, respostaOrdens] = await Promise.all([
            apiFetch('/api/dashboard'), apiFetch('/api/ordens')
        ]);
        if (!respostaDashboard.ok || !respostaOrdens.ok) throw new Error('Não foi possível sincronizar o painel.');
        const [dashboard, ordens] = await Promise.all([respostaDashboard.json(), respostaOrdens.json()]);
        document.getElementById('total-os').textContent = dashboard.total_os || 0;
        document.getElementById('os-abertas').textContent = dashboard.os_abertas || 0;
        document.getElementById('em-execucao').textContent = dashboard.em_execucao || 0;
        document.getElementById('concluidas').textContent = dashboard.concluidas || 0;
        document.getElementById('alta-prioridade').textContent = dashboard.alta_prioridade || 0;
        document.getElementById('aguardando-48h').textContent = dashboard.aguardando_48h || 0;
        document.getElementById('sem-responsavel').textContent = dashboard.sem_responsavel || 0;
        const atualizado = new Date(dashboard.atualizado_em || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        document.getElementById('ultima-atualizacao').textContent = `Atualizado às ${atualizado}`;
        document.getElementById('resumo-fila').textContent = `${dashboard.total_os || 0} ordens na sua visão operacional`;
        renderizarDistribuicao(dashboard);
        renderizarOrdens(ordens);
    } catch (erro) {
        document.getElementById('ultima-atualizacao').textContent = erro.message;
    } finally {
        botao.disabled = false;
        botao.classList.remove('is-loading');
    }
}

document.getElementById('atualizar-painel').addEventListener('click', atualizarPainel);
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) atualizarPainel();
});
/* Atualização automática
   Atualiza o painel a cada minuto enquanto a página está visível. */
window.setInterval(() => {
    if (!document.hidden) atualizarPainel();
}, 60000);
atualizarPainel();
