const form = document.getElementById('form-os');
const mensagem = document.getElementById('mensagem-os');
const clienteSelect = document.getElementById('cliente-id');
const camposCliente = ['cliente', 'cliente-telefone', 'cliente-email'].map(id => document.getElementById(id));
let clientes = [];

/* Preenchimento do cliente
   Atualiza os dados quando um cliente é selecionado. */
clienteSelect.addEventListener('change', () => {
    const cliente = clientes.find(item => item.id === Number(clienteSelect.value));
    const valores = cliente ? [cliente.nome, cliente.telefone, cliente.email] : ['', '', ''];
    camposCliente.forEach((campo, indice) => {
        campo.value = valores[indice] || '';
        campo.readOnly = Boolean(cliente);
    });
});

/* Lista de clientes
   Carrega os clientes disponíveis para a ordem. */
apiFetch('/api/clientes')
    .then(async resposta => {
        if (!resposta.ok) throw new Error('Não foi possível carregar os clientes.');
        return resposta.json();
    })
    .then(dados => {
        clientes = dados;
        dados.forEach(cliente => {
            const opcao = document.createElement('option');
            opcao.value = cliente.id;
            opcao.textContent = `${cliente.nome} — ${cliente.email || 'Sem e-mail'} (#${cliente.id})`;
            clienteSelect.append(opcao);
        });
    })
    .catch(erro => Utils.mostrarMensagem(mensagem, 'erro', erro.message));

/* Lista de técnicos
   Carrega os técnicos disponíveis para o atendimento. */
apiFetch('/api/tecnicos')
    .then(async resposta => {
        if (!resposta.ok) throw new Error('Não foi possível carregar os técnicos.');
        return resposta.json();
    })
    .then(tecnicos => {
        const lista = document.getElementById('tecnico');
        tecnicos.forEach(t => {
            const opcao = document.createElement('option');
            opcao.value = t.id;
            opcao.textContent = `${t.nome} (#${t.id})`;
            lista.append(opcao);
        });
    })
    .catch(erro => Utils.mostrarMensagem(mensagem, 'erro', erro.message));

/* Busca de solução
   Abre uma pesquisa na internet usando a descrição do problema. */
document.getElementById('buscar-solucao').addEventListener('click', function () {
    const descricao = document.getElementById('descricao').value.trim();
    if (descricao === '') {
        Utils.mostrarMensagem(mensagem, 'erro', 'Digite o problema antes de buscar.');
        return;
    }
    window.open('https://www.google.com/search?q=' + encodeURIComponent(descricao), '_blank');
});

/* Cadastro da ordem
   Reúne os dados do formulário e envia a nova ordem ao servidor. */
form.addEventListener('submit', function (event) {
    event.preventDefault();

    const descricao = document.getElementById('descricao').value.trim();
    if (descricao.length < 10) {
        Utils.mostrarMensagem(mensagem, 'erro', 'Conte o problema com pelo menos 10 caracteres.');
        return;
    }

    const novaOrdem = {
        cliente_id: clienteSelect.value ? Number(clienteSelect.value) : null,
        cliente_nome: document.getElementById('cliente').value.trim(),
        cliente_telefone: document.getElementById('cliente-telefone').value.trim(),
        cliente_email: document.getElementById('cliente-email').value.trim(),
        equipamento: document.getElementById('equipamento').value.trim(),
        tecnico_id: document.getElementById('tecnico').value ? Number(document.getElementById('tecnico').value) : null,
        prioridade: document.getElementById('prioridade').value,
        descricao: descricao
    };

    if (!novaOrdem.cliente_id && novaOrdem.cliente_telefone && !Utils.numeroWhatsApp(novaOrdem.cliente_telefone)) {
        Utils.mostrarMensagem(mensagem, 'erro', 'Digite um telefone válido com DDD.');
        return;
    }

    apiFetch('/api/ordens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(novaOrdem)
    })
    .then(r => r.json())
    .then(dados => {
        if (dados.erro) {
            Utils.mostrarMensagem(mensagem, 'erro', 'Erro: ' + dados.erro);
            return;
        }
        Utils.mostrarMensagem(mensagem, 'sucesso', 'Serviço salvo no banco de dados!');
        setTimeout(() => { window.location.href = 'lista.html'; }, 800);
    })
    .catch(() => Utils.mostrarMensagem(mensagem, 'erro', 'Servidor offline. O Node está rodando?'));
});
