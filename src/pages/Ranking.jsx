import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import '../styles/jogar.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function Ranking() {
  const [jogadores, setJogadores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregarRanking = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const resp = await fetch(`${API_URL}/ranking?limite=20`);
      if (!resp.ok) {
        throw new Error('Não foi possível carregar o ranking.');
      }
      const data = await resp.json();
      setJogadores(Array.isArray(data) ? data : []);
    } catch (err) {
      setErro(err.message || 'Erro ao buscar ranking.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarRanking();
  }, [carregarRanking]);

  const formatarColocacao = (posicao) => {
    const lugar = posicao + 1;
    if (posicao === 0) return '🥇 1º lugar';
    if (posicao === 1) return '🥈 2º lugar';
    if (posicao === 2) return '🥉 3º lugar';
    return `${lugar}º lugar`;
  };

  return (
    <div className="jogar-container">
      <main className="jogar-main">
        <div className="jogar-card" style={{ maxWidth: '760px', width: '100%' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '20px',
            }}
          >
            <h1 style={{ color: '#5e2a84', margin: 0 }}>RANKING AMETHRA</h1>
            <button
              type="button"
              className="botao-padrao"
              onClick={carregarRanking}
              disabled={carregando}
            >
              {carregando ? 'ATUALIZANDO...' : 'ATUALIZAR'}
            </button>
          </div>

          {carregando ? (
            <p style={{ textAlign: 'center', padding: '24px 0' }}>Carregando ranking...</p>
          ) : erro ? (
            <p style={{ textAlign: 'center', color: '#991b1b', padding: '24px 0' }}>{erro}</p>
          ) : jogadores.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '24px 0' }}>
              Ainda não há pontuações registradas no ranking.
            </p>
          ) : (
            <>
              {/* Resumo rápido do top 3 */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '10px',
                  marginBottom: '20px',
                }}
              >
                {jogadores.slice(0, 3).map((jogador, idx) => (
                  <div
                    key={`top-${jogador.login}-${idx}`}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: '#f3e8ff',
                      border: '1px solid #d8b4fe',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontWeight: 'bold', color: '#4a1d6e', fontSize: '0.9rem' }}>
                      {formatarColocacao(idx)}
                    </div>
                    <div style={{ fontWeight: '700', color: '#2d1b4e', marginTop: '4px' }}>
                      {jogador.nome || jogador.login}
                    </div>
                    <div style={{ color: '#5e2a84', fontWeight: 'bold', marginTop: '2px' }}>
                      {jogador.total_pontos} pts
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    textAlign: 'left',
                    fontSize: '0.95rem',
                  }}
                >
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e9d5ff', color: '#4a1d6e' }}>
                      <th style={{ padding: '10px 8px' }}>Colocação</th>
                      <th style={{ padding: '10px 8px' }}>Nome</th>
                      <th style={{ padding: '10px 8px', textAlign: 'right' }}>Pontuação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jogadores.map((jogador, idx) => (
                      <tr
                        key={`${jogador.login}-${idx}`}
                        style={{
                          borderBottom: '1px solid #f3e8ff',
                          backgroundColor: idx < 3 ? '#faf5ff' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '12px 8px', fontWeight: 'bold', color: '#4a1d6e' }}>
                          {formatarColocacao(idx)}
                        </td>
                        <td style={{ padding: '12px 8px', fontWeight: '600', color: '#2d1b4e' }}>
                          {jogador.nome || jogador.login}
                        </td>
                        <td
                          style={{
                            padding: '12px 8px',
                            textAlign: 'right',
                            fontWeight: 'bold',
                            color: '#5e2a84',
                          }}
                        >
                          {jogador.total_pontos} pts
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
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