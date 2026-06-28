const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const SENHA_ADMIN = "zeto2026"; // deve ser a MESMA cadastrada na aba CONEXÃO do app
const caminhoBD = path.join(__dirname, 'zeto_database.json');

// Inicializa o banco de dados caso ele não exista
if (!fs.existsSync(caminhoBD)) {
    fs.writeFileSync(caminhoBD, JSON.stringify({ historico_limpezas: [] }, null, 2));
}

function salvarRegistro(req, res, { exigirSenha }) {
    try {
        const corpo = req.body || {};
        if (exigirSenha && corpo.senha !== SENHA_ADMIN) {
            return res.status(401).json({ ok: false, status: "erro", erro: "Senha incorreta.", mensagem: "Senha incorreta." });
        }

        const novoRegistro = {
            tag: corpo.tag, area: corpo.area, local: corpo.local, operador: corpo.operador,
            turno: corpo.turno, quantidade: corpo.quantidade ?? null, dataHora: new Date().toISOString()
        };
        if (!novoRegistro.tag || !novoRegistro.area || !novoRegistro.local || !novoRegistro.operador) {
            return res.status(400).json({ ok: false, status: "erro", erro: "Campos obrigatórios faltando.", mensagem: "Campos obrigatórios faltando." });
        }

        const dadosAtuais = JSON.parse(fs.readFileSync(caminhoBD, 'utf-8'));
        dadosAtuais.historico_limpezas.push(novoRegistro);
        fs.writeFileSync(caminhoBD, JSON.stringify(dadosAtuais, null, 2));

        console.log(`✅ Registro recebido: WC ${novoRegistro.tag} (${novoRegistro.area} - ${novoRegistro.local}) por ${novoRegistro.operador}.`);
        return res.status(200).json({ ok: true, status: "sucesso", mensagem: "Dados sincronizados no painel!" });
    } catch (erro) {
        console.error(`❌ ERRO ao salvar dados: ${erro.message}`);
        return res.status(500).json({ ok: false, status: "erro", erro: erro.message, mensagem: erro.message });
    }
}

// Rota antiga (mantida por compatibilidade, sem exigir senha)
app.post('/salvar', (req, res) => salvarRegistro(req, res, { exigirSenha: false }));

// Rota usada pelo app WC Possession Control (aba CONEXÃO), com checagem de senha
app.post('/lancamento', (req, res) => salvarRegistro(req, res, { exigirSenha: true }));

app.get('/status', (req, res) => res.json({ ok: true, status: 'Zeto PC online' }));

const PORTA = process.env.PORT || 3939;
app.listen(PORTA, '0.0.0.0', () => {
    console.log(`🚀 [ZETO SERVIDOR] API Online na porta ${PORTA} (rotas /salvar e /lancamento)`);
});
