import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import '../styles/jogar.css';
import {
  BANCO_DE_PERGUNTAS,
  AREAS_CONHECIMENTO,
  NIVEIS_DIFICULDADE,
  PONTOS_POR_NIVEL,
} from '../data/perguntas';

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
  };

  const handleConfirmarResposta = () => {
    if (opcaoSelecionada === null) return;

    setRespondido(true);
    if (opcaoSelecionada === perguntaAtual.respostaCorreta) {
      setAcertos((prev) => prev + 1);
      setPontos((prev) => prev + pontosQuestaoAtual);
    }
  };

  // Salva e envia a soma final ao encerrar a partida
  const finalizarESalvarPartida = (pontosFinais, acertosFinais) => {
    setFimDoJogo(true);

    const registroPartida = {
      data: new Date().toISOString(),
      area: areaSelecionada,
      nivel: nivelSelecionado,
      acertos: acertosFinais,
      totalPerguntas: perguntasFiltradas.length,
      pontos: pontosFinais,
    };

    const historicoAtual = JSON.parse(localStorage.getItem('amethra_historico') || '[]');
    historicoAtual.push(registroPartida);
    localStorage.setItem('amethra_historico', JSON.stringify(historicoAtual));

    // FUTURO (quando integrar autenticação/banco de dados):
    // if (usuarioLogado) {
    //   await supabase.from('pontuacoes').insert({ user_id: usuarioLogado.id, ...registroPartida });
    // }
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

              {/* Badge da Área */}
              <div
                style={{
                  display: 'inline-block',
                  backgroundColor: '#f3e8ff',
                  color: '#5e2a84',
                  padding: '6px 16px',
                  borderRadius: '20px',
                  fontSize: '0.9rem',
                  fontWeight: 'bold',
                  marginBottom: '20px',
                }}
              >
                Área: {nomeAreaAtual}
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
              </div>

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
              {/* Cabeçalho limpo sem valores de pontos */}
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