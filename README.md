# AMETHRA - Quiz de Geociências 💎

Um Web App interativo full-stack desenvolvido em React e FastAPI para testar conhecimentos nas áreas de Cristalografia, Mineralogia e Gemologia. O projeto apresenta um quiz dinâmico com 30 questões, suporte a renderização de imagens técnicas, explicações detalhadas em cada resposta, sistema de autenticação de usuários, ranking global em tempo real e uma interface responsiva baseada em gamificação.

---

## 🚀 Funcionalidades

- **Quiz Dinâmico:** Banco de 30 perguntas com múltipla escolha e validação em tempo real.
- **Suporte a Mídia & Justificativas:** Renderização de imagens únicas e duplas tanto no enunciado das questões quanto nas imagens explicativas dentro do painel de justificativa.
- **Feedback Visual Instantâneo:** Indicadores de acerto e erro com estilização condicional e caixas explicativas destacadas.
- **Autenticação de Usuários (JWT):** Cadastro e login completos com senhas criptografadas (`passlib`/`bcrypt`) e persistência de sessão via token (`localStorage`).
- **Sistema de Pontuação & Ranking Global:** Registro das pontuações no banco de dados PostgreSQL e exibição do Top 20 jogadores com destaque para o pódio (1º, 2º e 3º lugar).
- **Acesso ao Ranking:** Botão visível para todos na página inicial, com possibilidade de exigir login antes de acessar o placar (configurável nas rotas).
- **Design Responsivo:** Layout adaptável otimizado para telas Desktop e Mobile.
- **Animações CSS:** Botões interativos com efeitos de transição avançados inspirados no Uiverse.

---

## 🛠️ Tecnologias Utilizadas

### Frontend
- **React (Vite):** Biblioteca para construção de interfaces reativas e gerenciamento de estado.
- **React Router Dom:** Gerenciamento de rotas e navegação entre Home, Regras, Sobre Nós, Login, Jogo e Ranking.
- **CSS3:** Flexbox, gradientes lineares, variáveis e Media Queries para responsividade.
- **JavaScript (ES6+):** Estrutura de dados do quiz, consumo da API REST e lógica de controle.

### Backend & Banco de Dados
- **Python & FastAPI:** API RESTful para autenticação, gravação de pontuações e consulta do ranking.
- **Uvicorn:** Servidor ASGI de alta performance.
- **SQLAlchemy & Psycopg 3 (`psycopg[binary]`):** ORM e driver de conexão com o banco de dados.
- **PostgreSQL (Supabase):** Banco de dados relacional em nuvem com *Connection Pooler*.
- **Python-JOSE & Passlib:** Geração/validação de tokens JWT e hash seguro de senhas com `bcrypt`.

---

## 📂 Estrutura do Projeto

```text
Projeto-Amethra/
 ├── backend/
 │   ├── main.py              # Aplicação FastAPI, modelos SQLAlchemy e rotas da API
 │   └── requirements.txt     # Dependências Python do backend
 ├── public/
 │   └── _redirects           # Redirecionamento SPA para o Netlify
 ├── src/
 │   ├── assets/
 │   │   ├── Justificativa2.jpeg
 │   │   ├── Justificativa5.jpeg
 │   │   ├── Justificativa7.jpeg
 │   │   └── ...              # Imagens do quiz e mascotes (Otto e Sicilia)
 │   ├── pages/
 │   │   ├── Home.jsx         # Tela inicial com controle de sessão na navbar
 │   │   ├── Jogar.jsx        # Lógica do Quiz, temporizador e envio de pontuação
 │   │   ├── Login.jsx        # Autenticação e cadastro de usuários
 │   │   ├── Ranking.jsx      # Tabela e pódio do Ranking Amethra
 │   │   ├── Regras.jsx       # Instruções do jogo
 │   │   └── SobreNos.jsx     # Informações sobre o projeto
 │   ├── styles/
 │   │   ├── inicial.css      # Estilos da Home e páginas informativas
 │   │   ├── jogar.css        # Estilos do painel do jogo, ranking e justificativas
 │   │   └── login.css        # Estilos específicos da tela de Login
 │   ├── App.jsx              # Configuração global de rotas
 │   └── main.jsx             # Ponto de entrada da aplicação
 ├── package.json
 └── vite.config.js

⚙️ Como executar o projeto localmente
1. Clonar o repositório
Bash
git clone [https://github.com/cayogarcia/Projeto-Amethra.git](https://github.com/cayogarcia/Projeto-Amethra.git)
cd Projeto-Amethra
2. Executar o Backend (FastAPI)
Bash
cd backend
python -m venv venv
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
Crie um arquivo .env dentro de backend/ com as seguintes variáveis:

Snippet de código
DATABASE_URL=postgresql://usuario:senha@host:porta/postgres?sslmode=require
SECRET_KEY=sua-chave-secreta-longa-e-aleatoria
CORS_ORIGINS=http://localhost:5173
Inicie o servidor da API:

Bash
uvicorn main:app --reload
A API estará disponível em http://localhost:8000 (documentação interativa em http://localhost:8000/docs).

3. Executar o Frontend (React + Vite)
Em outro terminal, na raiz do projeto:

Bash
npm install
npm run dev
Acesse http://localhost:5173 no seu navegador.

(Opcional) Para apontar o frontend para outra URL de API, defina a variável VITE_API_URL no .env da raiz.

🌐 Deploy
O projeto utiliza deploy separado para frontend, backend e banco de dados:

Banco de Dados (Supabase): PostgreSQL hospedado em nuvem utilizando a URI do Connection Pooler.

Backend (Render): Web Service configurado com Root Directory: backend, Build Command pip install -r requirements.txt e Start Command uvicorn main:app --host 0.0.0.0 --port $PORT.

Variáveis de ambiente obrigatórias no Render: DATABASE_URL, SECRET_KEY e CORS_ORIGINS (incluindo a URL do frontend no Netlify).

Frontend (Netlify): Configurado com a variável de ambiente VITE_API_URL apontando para a URL pública do serviço no Render.

Importante: Mantenha o arquivo _redirects na pasta public/ com o conteúdo /* /index.html 200 para garantir que o redirecionamento de rotas do React Router funcione corretamente em produção.

Desenvolvido por Cayo Gonçalves Garcia