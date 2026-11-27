(() => {
const loginForm = document.getElementById('form-login');
const setupForm = document.getElementById('form-setup');
const botaoCriarConta = document.getElementById('botao-criar-conta');
const botaoVoltarLogin = document.getElementById('botao-voltar-login');
const setupPapel = document.getElementById('setup-papel');
const campoTelefone = document.getElementById('campo-telefone');
const setupTelefone = document.getElementById('setup-telefone');

let sistemaConfigurado = true;

/* Campos por tipo de conta
   Ajusta os campos de acordo com o tipo de conta. */
function atualizarTipoConta() {
    const papel = setupPapel.value;

    campoTelefone.hidden = papel !== 'cliente';

    const botao = setupForm.querySelector('button[type="submit"]');
    if (papel === 'admin') botao.textContent = 'Criar conta administradora';
    else botao.textContent = 'Criar conta de cliente';

    document.getElementById('auth-title').textContent = 'Crie sua conta';
    document.getElementById('auth-description').textContent = 'Preencha os dados abaixo para criar o acesso.';
}

/* Destino após o login
   Escolhe a página inicial de acordo com o perfil. */
function destinoDoPerfil(papel) {
    return papel === 'cliente' ? '/portal-cliente.html' : '/dashboard.html';
}

/* Troca de formulário
   Alterna entre os formulários de entrada e criação de conta. */
function alternarFormulario(modo) {
    const loginAtivo = modo === 'login';
    loginForm.hidden = !loginAtivo;
    setupForm.hidden = loginAtivo;
    if (loginAtivo) {
        document.getElementById('auth-title').textContent = 'Entrar no sistema';
        document.getElementById('auth-description').textContent = 'Use o e-mail e a senha da sua conta.';
        document.getElementById('email').focus();
    } else {
        atualizarTipoConta();
        document.getElementById('admin-nome').focus();
    }
}

function mostrarCriacaoConta() {
    botaoCriarConta.hidden = false;
    setupPapel.value = sistemaConfigurado ? 'cliente' : 'admin';
    alternarFormulario('cadastro');
}

/* Envio ao servidor
   Envia os dados ao servidor e trata os erros da solicitação. */
async function enviar(url, dados) {
    const resposta = await apiFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
    });
    const resultado = await resposta.json().catch(() => null);
    if (!resposta.ok) {
        throw new Error(resultado?.erro || `O servidor retornou HTTP ${resposta.status}.`);
    }
    if (!resultado) throw new Error('O servidor respondeu em um formato inesperado.');
    return resultado;
}

document.querySelectorAll('[data-password-target]').forEach(botao => {
    botao.addEventListener('click', () => {
        const campo = document.getElementById(botao.dataset.passwordTarget);
        const mostrar = campo.type === 'password';
        campo.type = mostrar ? 'text' : 'password';
        botao.setAttribute('aria-pressed', String(mostrar));
        botao.textContent = mostrar ? 'Ocultar' : 'Mostrar';
    });
});

/* Ações da tela de entrada
   Liga os botões de troca de formulário e a seleção do perfil às suas funções. */
botaoCriarConta.addEventListener('click', mostrarCriacaoConta);
botaoVoltarLogin.addEventListener('click', () => alternarFormulario('login'));
setupPapel.addEventListener('change', atualizarTipoConta);

/* Entrada no sistema
   Envia as credenciais para entrar no sistema. */
loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const botao = loginForm.querySelector('button[type="submit"]');
    const mensagem = document.getElementById('mensagem-login');
    botao.disabled = true;
    try {
        const resultado = await enviar('/api/auth/login', {
            email: document.getElementById('email').value,
            senha: document.getElementById('senha').value
        });
        window.location.assign(destinoDoPerfil(resultado.usuario.papel));
    } catch (erro) {
        Utils.mostrarMensagem(mensagem, 'erro', erro.message);
    } finally {
        botao.disabled = false;
    }
});

/* Criação de conta
   Envia os dados para configurar ou criar uma conta. */
setupForm.addEventListener('submit', async event => {
    event.preventDefault();
    const botao = setupForm.querySelector('button[type="submit"]');
    const mensagem = document.getElementById('mensagem-setup');
    botao.disabled = true;
    try {
        const payload = {
            nome: document.getElementById('admin-nome').value,
            email: document.getElementById('admin-email').value,
            senha: document.getElementById('admin-senha').value,
            papel: setupPapel.value
        };

        if (payload.papel === 'cliente') {
            payload.telefone = setupTelefone.value.trim();
        }

        const resultado = await enviar(sistemaConfigurado ? '/api/auth/register' : '/api/auth/setup', payload);
        window.location.assign(destinoDoPerfil(resultado.usuario.papel));
    } catch (erro) {
        Utils.mostrarMensagem(mensagem, 'erro', erro.message);
    } finally {
        botao.disabled = false;
    }
});

/* Configuração inicial
   Verifica se o sistema já foi configurado antes de exibir o formulário. */
apiFetch('/api/auth/status').then(async resposta => {
    if (!resposta.ok) throw new Error('Não foi possível verificar a configuração do sistema.');
    const status = await resposta.json();
    sistemaConfigurado = status.configurado;
    const admin = setupPapel.querySelector('option[value="admin"]');
    const cliente = setupPapel.querySelector('option[value="cliente"]');
    admin.disabled = sistemaConfigurado;
    cliente.disabled = !sistemaConfigurado;
    setupPapel.value = sistemaConfigurado ? 'cliente' : 'admin';
    setupPapel.disabled = true;
    if (!sistemaConfigurado) mostrarCriacaoConta();
}).catch(erro => Utils.mostrarMensagem(document.getElementById('mensagem-login'), 'erro', erro.message));
loginForm.hidden = false;
setupForm.hidden = true;
})();
