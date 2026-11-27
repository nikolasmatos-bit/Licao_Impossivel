const form = document.getElementById('form-usuario');
const mensagem = document.getElementById('mensagem-usuario');
const papelSelect = document.getElementById('papel');
const blocoCliente = document.getElementById('bloco-cliente');
const blocoTecnico = document.getElementById('bloco-tecnico');
const clienteSelect = document.getElementById('cliente-id');
const tecnicoSelect = document.getElementById('tecnico-id');
const btnCriar = document.getElementById('btn-criar');

const tabela = document.getElementById('lista-usuarios');
const pesquisa = document.getElementById('pesquisa-usuarios');
const vazio = document.getElementById('vazio-usuarios');
let todosUsuarios = [];

document.querySelectorAll('[data-password-target]').forEach(botao => {
    botao.addEventListener('click', () => {
        const campo = document.getElementById(botao.dataset.passwordTarget);
        const mostrar = campo.type === 'password';
        campo.type = mostrar ? 'text' : 'password';
        botao.setAttribute('aria-pressed', String(mostrar));
        botao.textContent = mostrar ? 'Ocultar' : 'Mostrar';
    });
});

/* Campos de vínculo
   Mostra os campos de vínculo necessários para cada perfil. */
function atualizarCamposPapel() {
    const papel = papelSelect.value;
    blocoCliente.hidden = papel !== 'cliente';
    blocoTecnico.hidden = papel !== 'funcionario';
    clienteSelect.required = papel === 'cliente';
    tecnicoSelect.required = false; // Técnico agora é opcional para funcionário
}

/* Seleção de clientes e técnicos
   Carrega clientes e técnicos para vincular às contas. */
async function carregaSelecoes() {
    try {
        const [rClientes, rTecnicos] = await Promise.all([
            apiFetch('/api/clientes'), apiFetch('/api/tecnicos')
        ]);
        const clientes = await rClientes.json();
        const tecnicos = await rTecnicos.json();

        clienteSelect.innerHTML = '<option value="">Selecione o cliente</option>';
        clientes.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.nome;
            clienteSelect.appendChild(opt);
        });

        tecnicoSelect.innerHTML = '<option value="">Nenhum (Vincular depois)</option>';
        tecnicos.forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.id;
            opt.textContent = t.nome;
            tecnicoSelect.appendChild(opt);
        });
    } catch (e) {
        Utils.mostrarMensagem(mensagem, 'erro', 'Erro ao carregar clientes/técnicos.');
    }
}

papelSelect.addEventListener('change', atualizarCamposPapel);

/* Criação de conta
   Valida e envia os dados da nova conta. */
form.addEventListener('submit', async event => {
    event.preventDefault();
    const payload = {
        nome: document.getElementById('nome').value.trim(),
        email: document.getElementById('email').value.trim(),
        senha: document.getElementById('senha').value,
        papel: papelSelect.value
    };
    if (payload.papel === 'cliente') payload.cliente_id = Number(clienteSelect.value);
    if (payload.papel === 'funcionario' && tecnicoSelect.value) {
        payload.tecnico_id = Number(tecnicoSelect.value);
    }
    if (payload.papel !== 'admin' && !payload.cliente_id && !payload.tecnico_id && payload.papel === 'cliente') {
        Utils.mostrarMensagem(mensagem, 'erro', 'Selecione o cliente.');
        return;
    }

    await Utils.comCarregando(btnCriar, async () => {
        try {
            const resposta = await apiFetch('/api/usuarios', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.erro || 'Erro ao criar conta.');

            Utils.mostrarMensagem(mensagem, 'sucesso', 'Conta criada com sucesso!');
            form.reset();
            atualizarCamposPapel();
            carregarUsuarios(); // Recarrega a tabela
        } catch (erro) {
            Utils.mostrarMensagem(mensagem, 'erro', erro.message);
        }
    });
});

/* Tabela de usuários
   Exibe as contas, os vínculos e as opções de suspensão ou reativação. */
function renderizarUsuarios() {
    const termo = pesquisa.value.trim().toLowerCase();
    const filtrados = todosUsuarios.filter(u => 
        u.nome.toLowerCase().includes(termo) || u.email.toLowerCase().includes(termo)
    );

    tabela.innerHTML = '';
    filtrados.forEach(u => {
        const tr = document.createElement('tr');

        tr.innerHTML = `
            <td><strong>${Utils.escapeHTML(u.nome)}</strong></td>
            <td>${Utils.escapeHTML(u.email)}</td>
            <td><span class="badge">${u.papel}</span></td>
            <td>${Utils.escapeHTML(u.cliente || u.tecnico || '—')}</td>
        `;

        const tdStatus = document.createElement('td');
        const badgeStatus = document.createElement('span');
        badgeStatus.className = 'badge ' + (u.ativo ? 'status-concluida' : 'status-cancelada');
        badgeStatus.textContent = u.ativo ? 'Ativo' : 'Suspenso';
        tdStatus.appendChild(badgeStatus);
        tr.appendChild(tdStatus);

        const tdAcoes = document.createElement('td');
        const btnStatus = document.createElement('button');
        btnStatus.className = 'button ' + (u.ativo ? 'botao-cancelar' : 'button-primary');
        btnStatus.textContent = u.ativo ? 'Suspender' : 'Reativar';
        btnStatus.style.padding = '4px 12px';

        btnStatus.addEventListener('click', () => {
            const acao = u.ativo ? 'suspender' : 'reativar';
            if (confirm(`Tem certeza que deseja ${acao} a conta de ${u.nome}?`)) {
                alterarStatus(u.id, !u.ativo, btnStatus);
            }
        });
        tdAcoes.appendChild(btnStatus);
        tr.appendChild(tdAcoes);

        tabela.appendChild(tr);
    });

    vazio.hidden = filtrados.length > 0;
    document.getElementById('resultado-usuarios').textContent = `${filtrados.length} conta(s) encontrada(s)`;
}

/* Alteração de acesso
   Suspende ou reativa uma conta e atualiza a tabela. */
async function alterarStatus(id, novoStatus, botao) {
    await Utils.comCarregando(botao, async () => {
        try {
            const resposta = await apiFetch(`/api/usuarios/${id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ativo: novoStatus })
            });
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.erro || 'Erro ao alterar status.');

            const usuario = todosUsuarios.find(u => u.id === id);
            if (usuario) usuario.ativo = novoStatus;
            renderizarUsuarios();
        } catch (erro) {
            alert(erro.message);
        }
    });
}

/* Consulta de contas
   Busca as contas cadastradas no servidor. */
async function carregarUsuarios() {
    try {
        const resposta = await apiFetch('/api/usuarios');
        todosUsuarios = await resposta.json();
        renderizarUsuarios();
    } catch (erro) {
        document.getElementById('resultado-usuarios').textContent = 'Erro ao carregar contas.';
    }
}

pesquisa.addEventListener('input', renderizarUsuarios);

atualizarCamposPapel();
carregaSelecoes();
carregarUsuarios();
