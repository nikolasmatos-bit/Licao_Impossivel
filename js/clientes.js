const tabela = document.getElementById('lista-clientes');
const pesquisa = document.getElementById('pesquisa-clientes');
const vazio = document.getElementById('vazio-clientes');
let clientes = [];

/* Montagem da tabela
   Cria uma célula com texto e, quando necessário, uma classe de estilo. */
function criarCelula(valor, classe = '') {
    const celula = document.createElement('td');
    celula.textContent = valor === null || valor === undefined || valor === '' ? '—' : String(valor);
    if (classe) celula.className = classe;
    return celula;
}

/* Pesquisa e tabela
   Filtra os clientes e atualiza a tabela com os resultados. */
function renderizarClientes() {
    const termo = pesquisa.value.trim().toLocaleLowerCase('pt-BR');
    const filtrados = clientes.filter(cliente =>
        [cliente.nome, cliente.telefone, cliente.email].some(valor =>
            (valor || '').toLocaleLowerCase('pt-BR').includes(termo)
        )
    );

    tabela.replaceChildren();
    filtrados.forEach(cliente => {
        const linha = document.createElement('tr');
        linha.append(criarCelula(cliente.nome, 'customer-name'));
        linha.append(criarCelula(cliente.telefone));
        linha.append(criarCelula(cliente.email));
        linha.append(criarCelula(cliente.total_os));
        linha.append(criarCelula(cliente.os_ativas));
        linha.append(criarCelula(Utils.formatarData(cliente.ultima_os)));

        const acoes = document.createElement('td');
        acoes.className = 'row-actions';
        const telefone = Utils.numeroWhatsApp(cliente.telefone);
        if (telefone) {
            const whatsapp = document.createElement('a');
            whatsapp.href = `https://wa.me/${telefone}?text=${encodeURIComponent(`Olá, ${cliente.nome}! Aqui é da assistência técnica.`)}`;
            whatsapp.target = '_blank';
            whatsapp.rel = 'noopener noreferrer';
            whatsapp.title = 'Conversar pelo WhatsApp';
            whatsapp.setAttribute('aria-label', `Conversar com ${cliente.nome} pelo WhatsApp`);
            whatsapp.textContent = 'WhatsApp';
            acoes.append(whatsapp);
        }
        if (cliente.email) {
            const email = document.createElement('a');
            email.href = `mailto:${encodeURIComponent(cliente.email)}`;
            email.title = 'Enviar e-mail';
            email.setAttribute('aria-label', `Enviar e-mail para ${cliente.nome}`);
            email.textContent = 'E-mail';
            acoes.append(email);
        }
        const ordens = document.createElement('a');
        ordens.href = `lista.html?cliente=${encodeURIComponent(cliente.nome)}`;
        ordens.title = 'Ver ordens deste cliente';
        ordens.setAttribute('aria-label', `Ver ordens de ${cliente.nome}`);
        ordens.textContent = 'Ordens';
        acoes.append(ordens);
        linha.append(acoes);
        tabela.append(linha);
    });

    vazio.hidden = filtrados.length > 0;
    document.getElementById('resultado-clientes').textContent = `${filtrados.length} de ${clientes.length} clientes`;
}

pesquisa.addEventListener('input', renderizarClientes);
/* Consulta de clientes
   Busca os clientes cadastrados no servidor. */
apiFetch('/api/clientes')
    .then(resposta => resposta.json())
    .then(dados => {
        clientes = dados;
        document.getElementById('total-clientes').textContent = dados.length;
        document.getElementById('com-contato').textContent = dados.filter(cliente => cliente.telefone || cliente.email).length;
        document.getElementById('os-ativas').textContent = dados.reduce((total, cliente) => total + cliente.os_ativas, 0);
        renderizarClientes();
    })
    .catch(() => {
        document.getElementById('resultado-clientes').textContent = 'Não foi possível carregar os clientes.';
        vazio.hidden = false;
    });
