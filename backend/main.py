import os
from datetime import datetime, timedelta, timezone
from typing import Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, create_engine, func
from sqlalchemy.orm import Session, declarative_base, relationship, sessionmaker

load_dotenv()

# --- CONFIGURAÇÕES ---
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("A variável DATABASE_URL não está definida no ambiente.")

# Compatibilidade caso a URL venha como postgres://
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

SECRET_KEY = os.getenv("SECRET_KEY", "troque-essa-chave-em-producao")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

# Evita conexões mortas após idle em ambientes cloud (Render + Supabase)
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=300,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


# --- MODELOS ---
class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(120), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    login = Column(String(60), unique=True, index=True, nullable=False)
    senha_hash = Column(String(255), nullable=False)
    criado_em = Column(DateTime, default=utc_now)

    pontuacoes = relationship("Pontuacao", back_populates="usuario")


class Pontuacao(Base):
    __tablename__ = "pontuacoes"

    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False)
    area = Column(String(60), nullable=False)
    nivel = Column(String(30), nullable=False)
    acertos = Column(Integer, nullable=False)
    total_perguntas = Column(Integer, nullable=False)
    pontos = Column(Integer, nullable=False)
    criado_em = Column(DateTime, default=utc_now)

    usuario = relationship("Usuario", back_populates="pontuacoes")


Base.metadata.create_all(bind=engine)

# --- SCHEMAS ---
class CadastroRequest(BaseModel):
    nome: str
    email: str
    login: str
    senha: str


class LoginRequest(BaseModel):
    login: str
    senha: str


class PontuacaoRequest(BaseModel):
    area: str
    nivel: str
    acertos: int
    total_perguntas: int
    pontos: int


# --- SEGURANÇA E DEPENDÊNCIAS ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def gerar_hash_senha(senha: str) -> str:
    return pwd_context.hash(senha)


def verificar_senha(senha_plana: str, senha_hash: str) -> bool:
    return pwd_context.verify(senha_plana, senha_hash)


def criar_token(usuario_id: int, login: str) -> str:
    expiracao = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    payload = {"sub": str(usuario_id), "login": login, "exp": expiracao}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def obter_usuario_atual(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db),
) -> Usuario:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de autenticação ausente ou inválido.",
        )

    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        usuario_id = int(payload.get("sub"))
    except (JWTError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido ou expirado.",
        )

    usuario = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário não encontrado.",
        )
    return usuario


# --- APP FASTAPI ---
app = FastAPI(title="API Amethra")

ORIGENS_PADRAO = [
    "https://inspiring-hummingbird-c32127.netlify.app",
    "https://www.amethra.com.br",
    "https://amethra.com.br",
    "http://localhost:5173",
]

cors_env = os.getenv("CORS_ORIGINS", "")
ORIGENS_PERMITIDAS = (
    [origem.strip() for origem in cors_env.split(",") if origem.strip()]
    if cors_env.strip()
    else ORIGENS_PADRAO
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENS_PERMITIDAS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def health_check():
    return {"status": "ok", "servico": "API Amethra"}


@app.post("/auth/cadastro", status_code=status.HTTP_201_CREATED)
def cadastrar_usuario(dados: CadastroRequest, db: Session = Depends(get_db)):
    if len(dados.senha) < 6:
        raise HTTPException(status_code=400, detail="A senha deve ter pelo menos 6 caracteres.")

    if db.query(Usuario).filter(Usuario.login == dados.login).first():
        raise HTTPException(status_code=400, detail="Este login já está em uso.")

    if db.query(Usuario).filter(Usuario.email == dados.email).first():
        raise HTTPException(status_code=400, detail="Este e-mail já está cadastrado.")

    novo_usuario = Usuario(
        nome=dados.nome.strip(),
        email=dados.email.strip().lower(),
        login=dados.login.strip(),
        senha_hash=gerar_hash_senha(dados.senha),
    )
    db.add(novo_usuario)
    db.commit()
    db.refresh(novo_usuario)

    return {"mensagem": "Cadastro realizado com sucesso!", "id": novo_usuario.id}


@app.post("/auth/login")
def autenticar_usuario(dados: LoginRequest, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(Usuario.login == dados.login.strip()).first()

    if not usuario or not verificar_senha(dados.senha, usuario.senha_hash):
        raise HTTPException(status_code=401, detail="Login ou senha inválidos.")

    token = criar_token(usuario.id, usuario.login)
    return {
        "access_token": token,
        "token_type": "bearer",
        "usuario": {
            "id": usuario.id,
            "nome": usuario.nome,
            "login": usuario.login,
            "email": usuario.email,
        },
    }


@app.post("/pontuacoes", status_code=status.HTTP_201_CREATED)
def salvar_pontuacao(
    dados: PontuacaoRequest,
    usuario: Usuario = Depends(obter_usuario_atual),
    db: Session = Depends(get_db),
):
    nova_pontuacao = Pontuacao(
        usuario_id=usuario.id,
        area=dados.area,
        nivel=dados.nivel,
        acertos=dados.acertos,
        total_perguntas=dados.total_perguntas,
        pontos=dados.pontos,
    )
    db.add(nova_pontuacao)
    db.commit()
    db.refresh(nova_pontuacao)

    return {"mensagem": "Pontuação salva com sucesso!", "id": nova_pontuacao.id}


@app.get("/ranking")
def listar_ranking(limite: int = 10, db: Session = Depends(get_db)):
    resultados = (
        db.query(
            Usuario.nome,
            Usuario.login,
            func.coalesce(func.sum(Pontuacao.pontos), 0).label("total_pontos"),
            func.coalesce(func.sum(Pontuacao.acertos), 0).label("total_acertos"),
            func.count(Pontuacao.id).label("total_partidas"),
        )
        .join(Pontuacao, Usuario.id == Pontuacao.usuario_id)
        .group_by(Usuario.id, Usuario.nome, Usuario.login)
        .order_by(
            func.sum(Pontuacao.pontos).desc(),
            func.sum(Pontuacao.acertos).desc(),
            Usuario.nome.asc(),
        )
        .limit(limite)
        .all()
    )

    return [
        {
            "nome": r.nome,
            "login": r.login,
            "total_pontos": int(r.total_pontos or 0),
            "total_acertos": int(r.total_acertos or 0),
            "total_partidas": int(r.total_partidas or 0),
        }
        for r in resultados
    ]


@app.get("/pontuacoes/me")
def meu_resumo_pontuacao(
    usuario: Usuario = Depends(obter_usuario_atual),
    db: Session = Depends(get_db),
):
    totais = (
        db.query(
            func.coalesce(func.sum(Pontuacao.pontos), 0).label("total_pontos"),
            func.coalesce(func.sum(Pontuacao.acertos), 0).label("total_acertos"),
            func.count(Pontuacao.id).label("total_partidas"),
        )
        .filter(Pontuacao.usuario_id == usuario.id)
        .first()
    )

    return {
        "usuario": {
            "id": usuario.id,
            "nome": usuario.nome,
            "login": usuario.login,
        },
        "total_pontos": int(totais.total_pontos or 0),
        "total_acertos": int(totais.total_acertos or 0),
        "total_partidas": int(totais.total_partidas or 0),
    }