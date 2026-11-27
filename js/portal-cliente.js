const tabela = document.getElementById('ordens-cliente');
const busca = document.getElementById('busca-cliente');
let ordens = [];

/* Pesquisa de atendimentos
   Filtra e exibe os atendimentos do cliente. */
function renderizar() {
    const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
    const filtradas = ordens.filter(ordem =>
        `${ordem.equipamento} ${ordem.status} ${ordem.tecnico || ''}`.toLocaleLowerCase('pt-BR').includes(termo)
    );
    tabela.replaceChildren();
    filtradas.forEach(ordem => {
        const linha = document.createElement('tr');
        const numero = document.createElement('td');
        numero.textContent = `#${String(ordem.id).padStart(3, '0')}`;
        const equipamento = document.createElement('td');
        equipamento.textContent = ordem.equipamento;
        const tecnico = document.createElement('td');
        tecnico.textContent = ordem.tecnico || 'A definir';
        const abertura = document.createElement('td');
        abertura.textContent = Utils.formatarData(ordem.aberta_em);
        const status = document.createElement('td');
        const etiqueta = document.createElement('span');
        etiqueta.className = `status ${Utils.classeStatus(ordem.status)}`;
        etiqueta.textContent = ordem.status;
        status.append(etiqueta);
        const acao = document.createElement('td');
        const link = document.createElement('a');
        link.className = 'button button-outline table-button';
        link.href = `detalhes.html?id=${ordem.id}`;
        link.innerHTML = ' Acompanhar';
        acao.append(link);
        linha.append(numero, equipamento, tecnico, abertura, status, acao);
        tabela.append(linha);
    });
    document.getElementById('vazio-cliente').hidden = filtradas.length > 0;
    document.getElementById('resumo-cliente').textContent = `${filtradas.length} de ${ordens.length} ordens`;
}

busca.addEventListener('input', renderizar);
/* Resumo do cliente
   Carrega as ordens e calcula o resumo dos atendimentos. */
apiFetch('/api/ordens')
    .then(async resposta => {
        if (!resposta.ok) throw new Error('Não foi possível carregar seus atendimentos.');
        return resposta.json();
    })
    .then(dados => {
        ordens = dados;
        document.getElementById('total-cliente').textContent = dados.length;
        document.getElementById('ativas-cliente').textContent = dados.filter(ordem => ['Aberta', 'Em execução'].includes(ordem.status)).length;
        document.getElementById('concluidas-cliente').textContent = dados.filter(ordem => ordem.status === 'Concluída').length;
        renderizar();
    })
    .catch(() => {
        document.getElementById('resumo-cliente').textContent = 'Não foi possível carregar os atendimentos.';
    });
