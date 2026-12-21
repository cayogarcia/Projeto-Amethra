import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import '../styles/jogar.css';
import {
  BANCO_DE_PERGUNTAS,
  AREAS_CONHECIMENTO,
  NIVEIS_DIFICULDADE,
  PONTOS_POR_NIVEL,
} from '../data/perguntas';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function Jogar() {
  const [areaSelecionada, setAreaSelecionada] = useState('todas');
  const [nivelSelecionado, setNivelSelecionado] = useState('todos');

  const [jogoIniciado, setJogoIniciado] = useState(false);
  const [indicePergunta, setIndicePergunta] = useState(0);
  const [opcaoSelecionada, setOpcaoSelecionada] = useState(null);
  const [respondido, setRespondido] = useState(false);

  // Soma interna da pontuação e contagem de acertos
  const [acertos, setAcertos] = useState(0);
  const [pontos, setPontos] = useState(0);
  const [fimDoJogo, setFimDoJogo] = useState(false);

  // Resumo do usuário autenticado (opcional: permite jogar deslogado)
  const [usuarioResumo, setUsuarioResumo] = useState(null);
  const [carregandoResumo, setCarregandoResumo] = useState(false);
  const [autenticado, setAutenticado] = useState(false);
  const [statusSalvamento, setStatusSalvamento] = useState('');

  const carregarResumoUsuario = useCallback(async () => {
    const token = localStorage.getItem('amethra_token');
    if (!token) {
      setAutenticado(false);
      setUsuarioResumo(null);
      setCarregandoResumo(false);
      return;
    }

    setAutenticado(true);

    // Fallback imediato com dados salvos no login
    let usuarioCache = null;
    try {
      usuarioCache = JSON.parse(localStorage.getItem('amethra_usuario') || 'null');
    } catch {
      usuarioCache = null;
    }

    if (usuarioCache) {
      setUsuarioResumo((prev) => ({
        usuario: usuarioCache,
        total_pontos: prev?.total_pontos ?? 0,
        total_acertos: prev?.total_acertos ?? 0,
        total_partidas: prev?.total_partidas ?? 0,
      }));
    }

    setCarregandoResumo(true);
    try {
      const resp = await fetch(`${API_URL}/pontuacoes/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (resp.status === 401) {
        localStorage.removeItem('amethra_token');
        localStorage.removeItem('amethra_usuario');
        setAutenticado(false);
        setUsuarioResumo(null);
        return;
      }

      if (resp.ok) {
        const data = await resp.json();
        setUsuarioResumo(data);
        setAutenticado(true);
      }
    } catch {
      // Mantém o fallback local se a API estiver indisponível temporariamente
    } finally {
      setCarregandoResumo(false);
    }
  }, []);

  useEffect(() => {
    carregarResumoUsuario();
  }, [carregarResumoUsuario]);

  const handleLogout = () => {
    localStorage.removeItem('amethra_token');
    localStorage.removeItem('amethra_usuario');
    setAutenticado(false);
    setUsuarioResumo(null);
    setStatusSalvamento('');
    setJogoIniciado(false);
    setFimDoJogo(false);
    setRespondido(false);
    setOpcaoSelecionada(null);
    setIndicePergunta(0);
    setAcertos(0);
    setPontos(0);
  };

  const loginUsuario = autenticado
    ? usuarioResumo?.usuario?.login || usuarioResumo?.usuario?.nome || null
    : null;

  const perguntasFiltradas = useMemo(() => {
    return BANCO_DE_PERGUNTAS.filter((q) => {
      const bateArea = areaSelecionada === 'todas' || q.area === areaSelecionada;
      const bateNivel = nivelSelecionado === 'todos' || q.nivel === nivelSelecionado;
      return bateArea && bateNivel;
    });
  }, [areaSelecionada, nivelSelecionado]);

  const perguntaAtual = perguntasFiltradas[indicePergunta];

  // Valor interno da questão atual (não exibido durante o jogo)
  const pontosQuestaoAtual = perguntaAtual
    ? PONTOS_POR_NIVEL[perguntaAtual.nivel] || 10
    : 0;

  // Pontuação máxima possível das questões filtradas (usado apenas no cálculo final)
  const pontuacaoMaxima = useMemo(() => {
    return perguntasFiltradas.reduce(
      (total, q) => total + (PONTOS_POR_NIVEL[q.nivel] || 10),
      0
    );
  }, [perguntasFiltradas]);

  const percentualPontuacao =
    pontuacaoMaxima > 0 ? (pontos / pontuacaoMaxima) * 100 : 0;
  const desempenhoPositivo = percentualPontuacao > 50;

  const iniciarJogo = () => {
    if (perguntasFiltradas.length === 0) return;
    setStatusSalvamento('');
    setJogoIniciado(true);
    setIndicePergunta(0);
    setAcertos(0);
    setPontos(0);
    setRespondido(false);
    setOpcaoSelecionada(null);
    setFimDoJogo(false);
  };

  const voltarParaSelecao = () => {
    setJogoIniciado(false);
    setFimDoJogo(false);
    setStatusSalvamento('');
    carregarResumoUsuario();
  };

  const handleConfirmarResposta = () => {
    if (opcaoSelecionada === null) return;

    setRespondido(true);
    if (opcaoSelecionada === perguntaAtual.respostaCorreta) {
      setAcertos((prev) => prev + 1);
      setPontos((prev) => prev + pontosQuestaoAtual);
    }
  };

  // Salva localmente e envia ao backend apenas se houver token válido
  const finalizarESalvarPartida = async (pontosFinais, acertosFinais) => {
    setFimDoJogo(true);

    const totalPerguntas = perguntasFiltradas.length;
    const registroPartida = {
      data: new Date().toISOString(),
      area: areaSelecionada,
      nivel: nivelSelecionado,
      acertos: acertosFinais,
      totalPerguntas,
      pontos: pontosFinais,
    };

    const historicoAtual = JSON.parse(localStorage.getItem('amethra_historico') || '[]');
    historicoAtual.push(registroPartida);
    localStorage.setItem('amethra_historico', JSON.stringify(historicoAtual));

    const token = localStorage.getItem('amethra_token');
    if (!token) {
      setAutenticado(false);
      setStatusSalvamento('Partida concluída sem login (pontuação salva apenas localmente).');
      return;
    }

    setStatusSalvamento('Salvando pontuação na sua conta...');
    try {
      const resp = await fetch(`${API_URL}/pontuacoes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          area: areaSelecionada,
          nivel: nivelSelecionado,
          acertos: acertosFinais,
          total_perguntas: totalPerguntas,
          pontos: pontosFinais,
        }),
      });

      if (resp.status === 401) {
        localStorage.removeItem('amethra_token');
        localStorage.removeItem('amethra_usuario');
        setAutenticado(false);
        setUsuarioResumo(null);
        setStatusSalvamento('Sessão expirada (salvo apenas localmente).');
        return;
      }

      if (!resp.ok) {
        throw new Error('Falha ao salvar');
      }

      setStatusSalvamento('Pontuação salva com sucesso!');
      await carregarResumoUsuario();
    } catch {
      setStatusSalvamento('Não foi possível sincronizar agora (salvo localmente).');
    }
  };

  const handleProximaPergunta = () => {
    if (indicePergunta + 1 < perguntasFiltradas.length) {
      setIndicePergunta((prev) => prev + 1);
      setOpcaoSelecionada(null);
      setRespondido(false);
    } else {
      finalizarESalvarPartida(pontos, acertos);
    }
  };

  const handleSair = () => {
    finalizarESalvarPartida(pontos, acertos);
  };

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (jogoIniciado && !fimDoJogo) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [jogoIniciado, fimDoJogo]);

  const nomeAreaAtual =
    AREAS_CONHECIMENTO.find((a) => a.id === areaSelecionada)?.nome || 'Todas';

  return (
    <div className="jogar-container">
      <main className="jogar-main">
        <div className="jogar-card">
          {!jogoIniciado ? (
            <div className="jogar-inicio">
              {/* Barra de status / pontuação inicial (quando logado) ou link de login */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  backgroundColor: '#f3e8ff',
                  color: '#2d1b4e',
                  marginBottom: '18px',
                  fontSize: '0.92rem',
                }}
              >
                {autenticado && loginUsuario ? (
                  <>
                    <div>
                      Login: <strong>{loginUsuario}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <span>
                        Pontuação inicial:{' '}
                        <strong>
                          {carregandoResumo ? '...' : `${usuarioResumo?.total_pontos ?? 0} pts`}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleLogout}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '8px',
                          border: '1px solid #5e2a84',
                          backgroundColor: '#fff',
                          color: '#5e2a84',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          fontSize: '0.82rem',
                        }}
                      >
                        SAIR DA CONTA
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span>Modo livre (sem salvar pontuação na nuvem).</span>
                    <Link
                      to="/login"
                      style={{ color: '#5e2a84', fontWeight: 'bold', textDecoration: 'underline' }}
                    >
                      Entrar na conta
                    </Link>
                  </>
                )}
              </div>

              <h1>QUIZ GEOCIÊNCIAS</h1>
              <p>Escolha a área de conhecimento e o nível de dificuldade para começar:</p>

              {/* Seletor de Área */}
              <div style={{ margin: '20px 0', textAlign: 'left' }}>
                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>
                  1. Área de Conhecimento:
                </label>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: '10px',
                  }}
                >
                  {AREAS_CONHECIMENTO.map((area) => {
                    const ativa = areaSelecionada === area.id;
                    return (
                      <button
                        key={area.id}
                        type="button"
                        onClick={() => setAreaSelecionada(area.id)}
                        style={{
                          padding: '12px',
                          borderRadius: '10px',
                          border: ativa ? '2px solid #5e2a84' : '1px solid #ccc',
                          backgroundColor: ativa ? '#f3e8ff' : '#fff',
                          color: '#2d1b4e',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.2s',
                        }}
                      >
                        <div style={{ fontWeight: 'bold', fontSize: '0.95rem' }}>
                          {area.nome}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#555', marginTop: '4px' }}>
                          {area.descricao}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seletor de Nível (sem exibir pontuação) */}
              <div style={{ margin: '20px 0', textAlign: 'left' }}>
                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>
                  2. Nível de Dificuldade:
                </label>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {NIVEIS_DIFICULDADE.map((nivel) => {
                    const ativo = nivelSelecionado === nivel.id;
                    return (
                      <button
                        key={nivel.id}
                        type="button"
                        onClick={() => setNivelSelecionado(nivel.id)}
                        style={{
                          padding: '10px 18px',
                          borderRadius: '8px',
                          border: ativo ? '2px solid #5e2a84' : '1px solid #ccc',
                          backgroundColor: ativo ? '#5e2a84' : '#fff',
                          color: ativo ? '#fff' : '#2d1b4e',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        {nivel.nome}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p style={{ margin: '15px 0', fontWeight: 'bold', color: '#4a1d6e' }}>
                {perguntasFiltradas.length > 0
                  ? `${perguntasFiltradas.length} questão(ões) disponível(is) para este filtro.`
                  : 'Ainda não há questões cadastradas para esta combinação de área e nível.'}
              </p>

              <button
                className="botao-padrao"
                onClick={iniciarJogo}
                disabled={perguntasFiltradas.length === 0}
                style={{
                  opacity: perguntasFiltradas.length === 0 ? 0.5 : 1,
                  cursor: perguntasFiltradas.length === 0 ? 'not-allowed' : 'pointer',
                }}
              >
                INICIAR QUIZ
              </button>
            </div>
          ) : fimDoJogo ? (
            <div className="jogar-fim" style={{ textAlign: 'center', padding: '10px 0' }}>
              <h1 style={{ marginBottom: '12px' }}>FIM DO QUIZ!</h1>

              {/* Badge da Área e Login (somente se autenticado) */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginBottom: '20px',
                }}
              >
                {loginUsuario && (
                  <span
                    style={{
                      backgroundColor: '#ede9fe',
                      color: '#3b0764',
                      padding: '6px 14px',
                      borderRadius: '20px',
                      fontSize: '0.88rem',
                      fontWeight: 'bold',
                    }}
                  >
                    {loginUsuario}
                  </span>
                )}

                <span
                  style={{
                    backgroundColor: '#f3e8ff',
                    color: '#5e2a84',
                    padding: '6px 16px',
                    borderRadius: '20px',
                    fontSize: '0.9rem',
                    fontWeight: 'bold',
                  }}
                >
                  Área: {nomeAreaAtual}
                </span>
              </div>

              {/* Card de Destaque da Pontuação com Emoji Condicional */}
              <div
                style={{
                  maxWidth: '340px',
                  margin: '0 auto 24px',
                  padding: '22px 20px',
                  borderRadius: '16px',
                  background: desempenhoPositivo
                    ? 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)'
                    : 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
                  border: desempenhoPositivo
                    ? '2px solid #86efac'
                    : '2px solid #fca5a5',
                  boxShadow: '0 6px 18px rgba(0, 0, 0, 0.08)',
                }}
              >
                <div style={{ fontSize: '2.8rem', marginBottom: '6px', lineHeight: '1' }}>
                  {desempenhoPositivo ? '🎉' : '😕'}
                </div>

                <span
                  style={{
                    display: 'block',
                    fontSize: '0.8rem',
                    fontWeight: 'bold',
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                    color: desempenhoPositivo ? '#166534' : '#991b1b',
                    marginBottom: '6px',
                  }}
                >
                  Pontuação Total
                </span>

                <div
                  style={{
                    fontSize: '2.6rem',
                    fontWeight: '900',
                    color: desempenhoPositivo ? '#14532d' : '#7f1d1d',
                    lineHeight: '1.1',
                  }}
                >
                  {pontos}{' '}
                  <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>pts</span>
                </div>

                <div
                  style={{
                    marginTop: '14px',
                    paddingTop: '12px',
                    borderTop: desempenhoPositivo
                      ? '1px solid #bbf7d0'
                      : '1px solid #fecaca',
                    fontSize: '0.95rem',
                    color: desempenhoPositivo ? '#166534' : '#991b1b',
                  }}
                >
                  Você acertou <strong>{acertos}</strong> de{' '}
                  <strong>{perguntasFiltradas.length}</strong> perguntas
                </div>

                {autenticado && usuarioResumo && (
                  <div
                    style={{
                      marginTop: '10px',
                      fontSize: '0.88rem',
                      fontWeight: '600',
                      color: '#3b0764',
                    }}
                  >
                    Acumulado na conta: {usuarioResumo.total_pontos ?? 0} pts
                  </div>
                )}
              </div>

              {statusSalvamento && (
                <p style={{ marginBottom: '14px', fontSize: '0.92rem', color: '#4a1d6e' }}>
                  {statusSalvamento}
                </p>
              )}

              <p style={{ marginBottom: '12px' }}>
                <strong>Por favor, preencha nosso formulário de feedback:</strong>
              </p>

              <a
                href="https://forms.gle/EjEWGUVr5GYMDeUD9"
                target="_blank"
                rel="noopener noreferrer"
                className="botao-padrao"
                style={{
                  textDecoration: 'none',
                  display: 'inline-block',
                  marginBottom: '16px',
                  backgroundColor: '#5e2a84',
                  color: '#fff',
                }}
              >
                FEEDBACK DO QUIZ
              </a>

              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  marginTop: '6px',
                }}
              >
                <button className="botao-padrao" onClick={iniciarJogo}>
                  JOGAR NOVAMENTE
                </button>
                <button className="botao-padrao" onClick={voltarParaSelecao}>
                  ESCOLHER OUTRA ÁREA
                </button>
              </div>
            </div>
          ) : (
            <div className="jogar-pergunta-box">
              {/* Cabeçalho com login do usuário apenas quando autenticado */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  marginBottom: '12px',
                }}
              >
                <span className="progresso">
                  Pergunta {indicePergunta + 1} de {perguntasFiltradas.length}
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {loginUsuario && (
                    <span
                      style={{
                        fontSize: '0.8rem',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        backgroundColor: '#ede9fe',
                        color: '#3b0764',
                        fontWeight: 'bold',
                      }}
                    >
                      {loginUsuario}
                    </span>
                  )}

                  <span
                    style={{
                      fontSize: '0.8rem',
                      padding: '4px 10px',
                      borderRadius: '12px',
                      backgroundColor: '#f3e8ff',
                      color: '#5e2a84',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                    }}
                  >
                    {perguntaAtual.area.replace('-', ' ')} • {perguntaAtual.nivel}
                  </span>
                </div>
              </div>

              <h2>{perguntaAtual.pergunta}</h2>

              {perguntaAtual.imagem && (
                <div className="imagem-container">
                  <img src={perguntaAtual.imagem} alt="Ilustração da pergunta" className="pergunta-imagem" />
                </div>
              )}

              {perguntaAtual.imagens && (
                <div className="imagem-container-duplo">
                  {perguntaAtual.imagens.map((imgSrc, idx) => (
                    <img key={idx} src={imgSrc} alt={`Ilustração ${idx + 1}`} className="pergunta-imagem" />
                  ))}
                </div>
              )}

              <div className="opcoes-lista">
                {perguntaAtual.opcoes.map((opcao, index) => {
                  let classeOpcao = 'opcao-btn';

                  if (respondido) {
                    if (index === perguntaAtual.respostaCorreta) {
                      classeOpcao += ' correta';
                    } else if (index === opcaoSelecionada) {
                      classeOpcao += ' incorreta';
                    }
                  } else if (index === opcaoSelecionada) {
                    classeOpcao += ' selecionada';
                  }

                  return (
                    <button
                      key={index}
                      className={classeOpcao}
                      disabled={respondido}
                      onClick={() => setOpcaoSelecionada(index)}
                    >
                      {opcao}
                    </button>
                  );
                })}
              </div>

              {respondido && (
                <>
                  <div
                    className={`feedback-box ${
                      opcaoSelecionada === perguntaAtual.respostaCorreta ? 'sucesso' : 'erro'
                    }`}
                  >
                    {opcaoSelecionada === perguntaAtual.respostaCorreta ? (
                      <p>🎉 Parabéns! Você acertou!</p>
                    ) : (
                      <p>
                        😕 Você errou! A resposta correta é:{' '}
                        <strong>{perguntaAtual.opcoes[perguntaAtual.respostaCorreta]}</strong>
                      </p>
                    )}
                  </div>

                  {perguntaAtual.justificativa && (
                    <div className="justificativa-box">
                      <strong>
                        <u>Explicação:</u>
                      </strong>
                      <p>{perguntaAtual.justificativa}</p>

                      {perguntaAtual.justificativaImagem && (
                        <div className="imagem-container">
                          <img
                            src={perguntaAtual.justificativaImagem}
                            alt="Ilustração da justificativa"
                            className="pergunta-imagem"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="acoes-box">
                {!respondido ? (
                  <button
                    className="botao-padrao"
                    onClick={handleConfirmarResposta}
                    disabled={opcaoSelecionada === null}
                  >
                    CONFIRMAR
                  </button>
                ) : (
                  <button className="botao-padrao" onClick={handleProximaPergunta}>
                    {indicePergunta + 1 < perguntasFiltradas.length
                      ? 'PRÓXIMA PERGUNTA'
                      : 'VER RESULTADO'}
                  </button>
                )}

                <button className="botao-padrao" onClick={handleSair}>
                  SAIR
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="jogar-footer">
        <Link to="/" className="botao-voltar">
          VOLTAR
        </Link>
      </footer>
    </div>
  );
}