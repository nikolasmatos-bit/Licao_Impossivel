const tabela = document.getElementById('lista-ordens');
const pesquisa = document.getElementById('pesquisa-ordens');
const chips = [...document.querySelectorAll('[data-status]')];
/* Filtros iniciais
   Lê os filtros informados no endereço da página. */
const parametros = new URLSearchParams(window.location.search);
pesquisa.value = parametros.get('cliente') || '';
let todasOrdens = [];
let statusSelecionado = parametros.get('status') || 'Todas';
if (!chips.some(chip => chip.dataset.status === statusSelecionado)) statusSelecionado = 'Todas';

/* Pesquisa e tabela
   Filtra as ordens e monta a tabela de resultados. */
function renderizar() {
    const termo = pesquisa.value.trim().toLocaleLowerCase('pt-BR');
    let linhas = '';
    let quantidade = 0;

    for (let i = 0; i < todasOrdens.length; i++) {
        const o = todasOrdens[i];
        const texto = [o.cliente, o.cliente_telefone, o.cliente_email, o.tecnico, o.equipamento, o.prioridade, o.status].join(' ').toLocaleLowerCase('pt-BR');
        if (!texto.includes(termo)) continue;
        if (statusSelecionado !== 'Todas' && o.status !== statusSelecionado) continue;
        quantidade++;

        let acao = '<a class="icon-action" href="detalhes.html?id=' + o.id + '">Abrir</a>';
        if (o.status === 'Concluída' || o.status === 'Cancelada') {
            acao += '<span class="acao-fechada">Finalizada</span>';
        }

        linhas += `
            <tr>
                <td>#${String(o.id).padStart(3, '0')}</td>
                <td><a class="customer-link" href="clientes.html">${Utils.escapeHTML(o.cliente || '')}</a></td>
                <td>${Utils.escapeHTML(o.tecnico || '—')}</td>
                <td>${Utils.escapeHTML(o.prioridade || '')}</td>
                <td><span class="status ${Utils.classeStatus(o.status)}">${Utils.escapeHTML(o.status || '')}</span></td>
                <td class="row-actions">${acao}<button class="icon-action copiar-link" type="button" data-os="${o.id}">Copiar link</button></td>
            </tr>`;
    }

    tabela.innerHTML = linhas;
    document.getElementById('vazio-ordens').hidden = quantidade > 0;
    document.getElementById('resultado-ordens').textContent = `${quantidade} de ${todasOrdens.length} ordens`;
    chips.forEach(chip => {
        const ativo = chip.dataset.status === statusSelecionado;
        chip.classList.toggle('is-active', ativo);
        chip.setAttribute('aria-pressed', String(ativo));
    });
}

/* Consulta das ordens
   Busca as ordens disponíveis para a conta atual. */
apiFetch('/api/ordens')
    .then(r => r.json())
    .then(dados => {
        todasOrdens = dados;
        renderizar();
    })
    .catch(() => {
        tabela.innerHTML = '<tr><td colspan="6" class="lista-vazia">Erro ao conectar no servidor. O Node está rodando?</td></tr>';
    });

/* Controles de pesquisa
   Atualiza os resultados quando a pesquisa ou os filtros mudam. */
pesquisa.addEventListener('input', renderizar);
chips.forEach(chip => chip.addEventListener('click', () => {
    statusSelecionado = chip.dataset.status;
    renderizar();
}));
/* Ações da tabela
   Trata as ações realizadas nos itens da tabela. */
tabela.addEventListener('click', async event => {
    const botao = event.target.closest('.copiar-link');
    if (!botao) return;
    try {
        await navigator.clipboard.writeText(`${location.origin}/detalhes.html?id=${botao.dataset.os}`);
        botao.textContent = 'Copiado';
        setTimeout(() => { botao.textContent = 'Copiar link'; }, 1400);
    } catch {
        alert('Não foi possível copiar o link neste navegador.');
    }
});
