import "./Login.css";
import "./Login.css";
import { Eye, EyeOff, LockKeyhole, LogIn, UserRound } from "lucide-react";
import { useState } from "react";
import zapasPoster from "../../assets/zapas-soviet-poster.jpg";

const USUARIO_DEMO = {
    login: "admin@email.com",
    senha: "admin123"
};

function Login({ aoEntrar }) {
    const [login, setLogin] = useState("");
    const [senha, setSenha] = useState("");
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [erro, setErro] = useState("");

    function autenticar(evento) {
        evento.preventDefault();

        const credenciaisValidas = login.trim().toLocaleLowerCase("pt-BR") === USUARIO_DEMO.login
            && senha === USUARIO_DEMO.senha;

        if (!credenciaisValidas) {
            setErro("Identificação ou senha incorretas. Verifique os dados e tente novamente.");
            return;
        }

        setErro("");
        aoEntrar();
    }

    return (
        <main className="login-page">
            <div className="login-selo login-selo-superior" aria-hidden="true">
                <span>01</span>
                Central de operações
            </div>

            <section className="login-card" aria-labelledby="login-titulo">
                <div className="login-apresentacao">
                    <img
                        className="login-poster"
                        src={zapasPoster}
                        alt="Mascote da ZAPAS em estilo de cartaz construtivista"
                    />
                    <div className="login-apresentacao-rodape">
                        <span>Controle • Estoque • Operação</span>
                        <strong>Sistema central de inventário</strong>
                    </div>
                </div>

                <div className="login-acesso">
                    <header className="login-cabecalho">
                        <span className="login-codigo">ZP—01</span>
                        <p>Acesso restrito</p>
                    </header>

                    <form className="login-formulario" onSubmit={autenticar}>
                        <div className="login-formulario-titulo">
                            <span className="login-eyebrow">Identificação do operador</span>
                            <h1 id="login-titulo">Entre na central.</h1>
                            <p>Use suas credenciais para acessar o controle da ZAPAS.</p>
                        </div>

                        <label htmlFor="login-usuario">Usuário ou e-mail</label>
                        <div className="login-campo">
                            <UserRound size={19} aria-hidden="true"/>
                            <input
                                id="login-usuario"
                                type="text"
                                value={login}
                                onChange={(evento) => {
                                    setLogin(evento.target.value);
                                    setErro("");
                                }}
                                placeholder="Informe sua identificação"
                                autoComplete="username"
                                required
                                autoFocus
                            />
                        </div>

                        <label htmlFor="login-senha">Senha de acesso</label>
                        <div className="login-campo">
                            <LockKeyhole size={19} aria-hidden="true"/>
                            <input
                                id="login-senha"
                                type={mostrarSenha ? "text" : "password"}
                                value={senha}
                                onChange={(evento) => {
                                    setSenha(evento.target.value);
                                    setErro("");
                                }}
                                placeholder="Digite sua senha"
                                autoComplete="current-password"
                                required
                            />
                            <button
                                className="login-mostrar-senha"
                                type="button"
                                onClick={() => setMostrarSenha((valorAtual) => !valorAtual)}
                                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                                title={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                            >
                                {mostrarSenha ? <EyeOff size={19}/> : <Eye size={19}/>}
                            </button>
                        </div>

                        {erro && <p className="login-erro" role="alert">{erro}</p>}

                        <button className="login-entrar" type="submit">
                            Acessar sistema
                            <LogIn size={20}/>
                        </button>

                        <p className="login-aviso">
                            Ambiente demonstrativo • credenciais protegidas nesta sessão
                        </p>
                    </form>
                </div>
            </section>

            <div className="login-selo login-selo-inferior" aria-hidden="true">
                ZAPAS / 2026
            </div>
        </main>
    );
}

export default Login;
