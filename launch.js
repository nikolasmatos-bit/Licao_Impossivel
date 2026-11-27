const { spawn } = require('child_process');

const PORT = Number(process.env.PORT) || 3001;
const siteUrl = `http://127.0.0.1:${PORT}/index.html`;
const healthUrl = `http://127.0.0.1:${PORT}/api/auth/status`;

/* Verificação do servidor
   Verifica se o servidor já está respondendo. */
async function servidorDisponivel() {
    try {
        const resposta = await fetch(healthUrl, { signal: AbortSignal.timeout(1200) });
        return resposta.ok && (resposta.headers.get('content-type') || '').includes('application/json');
    } catch {
        return false;
    }
}

/* Abertura do navegador
   Abre o sistema usando o comando adequado ao sistema operacional. */
function abrirNavegador() {
    let comando;
    let argumentos;

    if (process.platform === 'win32') {
        comando = 'cmd.exe';
        argumentos = ['/c', 'start', '', siteUrl];
    } else if (process.platform === 'darwin') {
        comando = 'open';
        argumentos = [siteUrl];
    } else {
        comando = 'xdg-open';
        argumentos = [siteUrl];
    }

    const navegador = spawn(comando, argumentos, { detached: true, stdio: 'ignore' });
    navegador.on('error', erro => console.error('Não foi possível abrir o navegador:', erro.message));
    navegador.unref();
}

/* Inicialização do sistema
   Inicia o servidor quando necessário e abre a página de login. */
async function iniciar() {
    if (await servidorDisponivel()) {
        console.log('O servidor já estava ativo. Abrindo o site...');
        abrirNavegador();
        return;
    }

    console.log(`Iniciando Megabrain Services na porta ${PORT}...`);
    const servidor = spawn(process.execPath, ['server/server.js'], {
        cwd: __dirname,
        stdio: 'inherit',
        env: { ...process.env, PORT: String(PORT) }
    });
    let erroInicializacao = null;
    servidor.on('error', erro => { erroInicializacao = erro; });

    const limite = Date.now() + 30000;
    while (Date.now() < limite) {
        if (erroInicializacao) throw erroInicializacao;
        if (servidor.exitCode !== null || servidor.signalCode !== null) {
            throw new Error('O servidor encerrou antes de ficar pronto. Verifique a mensagem acima.');
        }
        if (await servidorDisponivel()) {
            console.log(`Site pronto: ${siteUrl}`);
            abrirNavegador();
            return;
        }
        await new Promise(resolve => setTimeout(resolve, 350));
    }

    servidor.kill();
    throw new Error('O servidor não ficou pronto em 30 segundos.');
}

iniciar().catch(erro => {
    console.error(erro.message);
    process.exitCode = 1;
});