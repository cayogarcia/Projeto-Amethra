import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/login.css';

// Quando subir o backend no Render, configure VITE_API_URL no Netlify
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function Login() {
  const navigate = useNavigate();
  const [modoCadastro, setModoCadastro] = useState(false);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState({ tipo: '', texto: '' });

  const alternarModo = () => {
    setModoCadastro((prev) => !prev);
    setMensagem({ tipo: '', texto: '' });
    setSenha('');
    setConfirmarSenha('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensagem({ tipo: '', texto: '' });

    if (modoCadastro) {
      if (senha.length < 6) {
        setMensagem({
          tipo: 'erro',
          texto: 'A senha deve ter pelo menos 6 caracteres.',
        });
        return;
      }
      if (senha !== confirmarSenha) {
        setMensagem({
          tipo: 'erro',
          texto: 'As senhas não coincidem.',
        });
        return;
      }
    }

    setCarregando(true);
    try {
      const endpoint = modoCadastro ? '/auth/cadastro' : '/auth/login';
      const body = modoCadastro
        ? { nome, email, login, senha }
        : { login, senha };

      const resposta = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await resposta.json();

      if (!resposta.ok) {
        throw new Error(data.detail || 'Erro ao processar solicitação.');
      }

      if (modoCadastro) {
        setMensagem({
          tipo: 'sucesso',
          texto: 'Cadastro realizado com sucesso! Agora faça seu login.',
        });
        setModoCadastro(false);
        setSenha('');
        setConfirmarSenha('');
      } else {
        localStorage.setItem('amethra_token', data.access_token);
        const usuarioSalvo = data.usuario || { login };
        localStorage.setItem('amethra_usuario', JSON.stringify(usuarioSalvo));
        navigate('/', { replace: true });
      }
    } catch (err) {
      setMensagem({ tipo: 'erro', texto: err.message });
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="login-container">
      <main className="login-main">
        <div className="caixa-de-texto">
          <h1>{modoCadastro ? 'CRIAR CONTA' : 'LOGIN'}</h1>
          <p className="login-subtitulo">
            {modoCadastro
              ? 'Preencha seus dados para salvar suas pontuações no Amethra.'
              : 'Entre com seu login e senha para acessar sua conta.'}
          </p>

          {mensagem.texto && (
            <div className={`login-alerta ${mensagem.tipo}`}>
              {mensagem.texto}
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit}>
            {modoCadastro && (
              <>
                <div className="input-group">
                  <label htmlFor="nome">Nome completo</label>
                  <input
                    id="nome"
                    type="text"
                    placeholder="Seu nome"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                  />
                </div>

                <div className="input-group">
                  <label htmlFor="email">E-mail</label>
                  <input
                    id="email"
                    type="email"
                    placeholder="seuemail@exemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <div className="input-group">
              <label htmlFor="login">Login</label>
              <input
                id="login"
                type="text"
                placeholder="Digite seu login"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="senha">Senha</label>
              <input
                id="senha"
                type="password"
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
            </div>

            {modoCadastro && (
              <div className="input-group">
                <label htmlFor="confirmarSenha">Confirmar senha</label>
                <input
                  id="confirmarSenha"
                  type="password"
                  placeholder="Repita sua senha"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              className="botao-submit"
              disabled={carregando}
            >
              {carregando
                ? 'AGUARDE...'
                : modoCadastro
                ? 'CADASTRAR'
                : 'ENTRAR'}
            </button>
          </form>

          <p className="login-alternar">
            {modoCadastro ? 'Já tem uma conta?' : 'Ainda não tem cadastro?'}{' '}
            <button
              type="button"
              className="link-alternar"
              onClick={alternarModo}
            >
              {modoCadastro ? 'Fazer login' : 'Cadastre-se'}
            </button>
          </p>
        </div>
      </main>

      <footer className="login-footer">
        <Link to="/">
          <button type="button" className="botao-voltar">
            VOLTAR
          </button>
        </Link>
      </footer>
    </div>
  );
}

export default Login;