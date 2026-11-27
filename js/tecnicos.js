const form = document.getElementById('form-tecnico');
const mensagem = document.getElementById('mensagem-tecnico');
const tabela = document.getElementById('lista-tecnicos');
const pesquisa = document.getElementById('pesquisa-tecnicos');
let equipe = [];

/* Pesquisa de técnicos
   Filtra e exibe os técnicos cadastrados. */
function renderizarTecnicos() {
    const termo = pesquisa.value.trim().toLocaleLowerCase('pt-BR');
    const filtrados = equipe.filter(tecnico =>
        `${tecnico.nome} ${tecnico.email} ${tecnico.especialidade} ${tecnico.telefone}`.toLocaleLowerCase('pt-BR').includes(termo)
    );
    tabela.replaceChildren();
    filtrados.forEach(tecnico => {
        const linha = document.createElement('tr');
        [tecnico.nome, tecnico.email, tecnico.especialidade, tecnico.telefone].forEach(valor => {
            const celula = document.createElement('td');
            celula.textContent = valor;
            linha.append(celula);
        });
        tabela.append(linha);
    });
    if (!filtrados.length) {
        const linha = document.createElement('tr');
        const celula = document.createElement('td');
        celula.colSpan = 4;
        celula.className = 'lista-vazia';
        celula.textContent = equipe.length ? 'Nenhum técnico corresponde à busca.' : 'Nenhum técnico cadastrado.';
        linha.append(celula);
        tabela.append(linha);
    }
    document.getElementById('resultado-tecnicos').textContent = `${filtrados.length} de ${equipe.length} técnicos`;
}

/* Consulta da equipe
   Busca a lista de técnicos no servidor. */
function carregarTecnicos() {
    apiFetch('/api/tecnicos/lista')
        .then(r => r.json())
        .then(tecnicos => {
            equipe = tecnicos;
            renderizarTecnicos();
        })
        .catch(() => {
            tabela.innerHTML = '<tr><td colspan="4" class="lista-vazia">Erro ao carregar técnicos.</td></tr>';
        });
}

pesquisa.addEventListener('input', renderizarTecnicos);

/* Cadastro de técnico
   Envia o cadastro do técnico e atualiza a lista. */
form.addEventListener('submit', function (event) {
    event.preventDefault();

    const tecnico = {
        nome: document.getElementById('nome').value.trim(),
        email: document.getElementById('email').value.trim().toLowerCase(),
        telefone: document.getElementById('telefone').value.trim(),
        especialidade: document.getElementById('especialidade').value.trim()
    };

    const numeros = tecnico.telefone.replace(/\D/g, '');
    if (numeros.length < 10 || numeros.length > 11) {
        Utils.mostrarMensagem(mensagem, 'erro', 'Digite um telefone com 10 ou 11 números.');
        return;
    }

    apiFetch('/api/tecnicos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tecnico)
    })
    .then(r => r.json())
    .then(dados => {
        if (dados.erro) {
            Utils.mostrarMensagem(mensagem, 'erro', dados.erro);
            return;
        }
        form.reset();
        carregarTecnicos();
        Utils.mostrarMensagem(mensagem, 'sucesso', 'Técnico cadastrado com sucesso!');
    })
    .catch(() => Utils.mostrarMensagem(mensagem, 'erro', 'Servidor offline.'));
});

carregarTecnicos();
