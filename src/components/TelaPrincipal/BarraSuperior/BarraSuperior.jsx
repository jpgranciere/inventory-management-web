import "./BarraSuperior.css"
import { AlertOctagon, AlertTriangle, ArrowLeft, ArrowRight, Bell, ChevronLeft, ChevronRight, LogOut, Menu, Package, PackageX, TrendingDown, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getProducts } from "../../../data/inventoryStore";

const configuracaoAlertas = {
    SEM_ESTOQUE: { rotulo: "Sem estoque", classe: "sem-estoque", prioridade: 0, Icone: PackageX, codigo: "00" },
    CRITICO: { rotulo: "Crítico", classe: "critico", prioridade: 1, Icone: AlertOctagon, codigo: "!" },
    BAIXO: { rotulo: "Baixo", classe: "baixo", prioridade: 2, Icone: TrendingDown, codigo: "↓" }
};

function classificarAlerta(produto) {
    if (produto.stockQuantity <= 0) return "SEM_ESTOQUE";
    if (produto.stockQuantity <= Math.ceil(produto.minStockQuantity / 2)) return "CRITICO";
    return "BAIXO";
}

function buscarProdutosComEstoqueBaixo() {
    return getProducts()
        .filter((produto) => produto.status === "ACTIVE" && produto.stockQuantity < produto.minStockQuantity)
        .sort((produtoA, produtoB) => {
            const prioridade = configuracaoAlertas[classificarAlerta(produtoA)].prioridade - configuracaoAlertas[classificarAlerta(produtoB)].prioridade;
            if (prioridade !== 0) return prioridade;
            return (produtoB.minStockQuantity - produtoB.stockQuantity) - (produtoA.minStockQuantity - produtoA.stockQuantity);
        });
}

function obterContextoDaRota(pathname) {
    if (pathname === "/" || pathname === "/inicio") return "Início";
    if (pathname === "/visao-geral" || pathname === "/dashboard") return "Visão geral";
    if (pathname === "/produtos/novo") return "Novo produto";
    if (/^\/produtos\/[^/]+$/.test(pathname)) return "Detalhes do produto";
    if (pathname === "/produtos") return "Catálogo de produtos";
    if (pathname === "/movimentacoes") return "Movimentações";
    if (pathname === "/pdv") return "Ponto de venda";
    if (pathname === "/vendas") return "Histórico de vendas";
    if (pathname === "/caixa") return "Controle de caixa";
    if (pathname === "/relatorios") return "Relatórios";
    return "Central operacional";
}

function BarraSuperior({ menuMinimizado, menuMobileAberto, aoAlternarMenu, aoAlternarMenuMobile, modoPDV = false, aoVoltar, aoSair }){
    const location = useLocation();
    const notificacoesRef = useRef(null);
    const [notificacoesAbertas, setNotificacoesAbertas] = useState(false);
    const [produtosComEstoqueBaixo, setProdutosComEstoqueBaixo] = useState(buscarProdutosComEstoqueBaixo);

    useEffect(() => {
        function sincronizarNotificacoes() {
            setProdutosComEstoqueBaixo(buscarProdutosComEstoqueBaixo());
        }

        window.addEventListener("storage", sincronizarNotificacoes);
        window.addEventListener("inventory-manager:change", sincronizarNotificacoes);
        return () => {
            window.removeEventListener("storage", sincronizarNotificacoes);
            window.removeEventListener("inventory-manager:change", sincronizarNotificacoes);
        };
    }, []);

    useEffect(() => {
        function fecharAoClicarFora(evento) {
            if (notificacoesRef.current && !notificacoesRef.current.contains(evento.target)) {
                setNotificacoesAbertas(false);
            }
        }

        function fecharComEscape(evento) {
            if (evento.key === "Escape") setNotificacoesAbertas(false);
        }

        document.addEventListener("pointerdown", fecharAoClicarFora);
        document.addEventListener("keydown", fecharComEscape);
        return () => {
            document.removeEventListener("pointerdown", fecharAoClicarFora);
            document.removeEventListener("keydown", fecharComEscape);
        };
    }, []);

    const gruposDeAlertas = Object.keys(configuracaoAlertas)
        .map((tipo) => ({ tipo, produtos: produtosComEstoqueBaixo.filter((produto) => classificarAlerta(produto) === tipo) }))
        .filter((grupo) => grupo.produtos.length > 0);
    const contextoAtual = obterContextoDaRota(location.pathname);

    return(
        <div className={`barra-superior ${modoPDV ? "barra-superior-pdv" : ""}`}>
            {modoPDV ? (
                <button className="btn-voltar-pdv" type="button" onClick={aoVoltar} aria-label="Voltar à Visão Geral" title="Voltar à Visão Geral">
                    <ArrowLeft size={19}/><span>Voltar à Visão Geral</span>
                </button>
            ) : (
                <>
                    <button
                        className="btn-menu-lateral"
                        type="button"
                        onClick={aoAlternarMenu}
                        aria-controls="menu-lateral"
                        aria-expanded={!menuMinimizado}
                        aria-label={menuMinimizado ? "Expandir menu lateral" : "Minimizar menu lateral"}
                        title={menuMinimizado ? "Expandir menu lateral" : "Minimizar menu lateral"}
                    >
                        {menuMinimizado ? <ChevronRight size={20}/> : <ChevronLeft size={20}/>}
                    </button>
                    <button
                        className="btn-menu-mobile"
                        type="button"
                        onClick={aoAlternarMenuMobile}
                        aria-controls="menu-lateral"
                        aria-expanded={menuMobileAberto}
                        aria-label={menuMobileAberto ? "Fechar menu" : "Abrir menu"}
                        title={menuMobileAberto ? "Fechar menu" : "Abrir menu"}
                    >
                        {menuMobileAberto ? <X size={21}/> : <Menu size={21}/>}
                    </button>
                </>
            )}

            <div className="barra-superior-titulo">
                <strong className="marca-zapas" aria-label="ZAPAS">
                    <span className="marca-zapas-frente">ZAPAS</span>
                    <span className="marca-zapas-verso" aria-hidden="true">ЗАПАС</span>
                </strong>
                <span className="barra-superior-separador" aria-hidden="true">/</span>
                <span className="barra-superior-contexto" title={contextoAtual}>{contextoAtual}</span>
            </div>

            {!modoPDV && (
                <>
                    <div className="notificacoes-area" ref={notificacoesRef}>
                        <button
                            className={`btn-notificacoes ${notificacoesAbertas ? "ativo" : ""}`}
                            type="button"
                            onClick={() => setNotificacoesAbertas((abertas) => !abertas)}
                            aria-label={`${produtosComEstoqueBaixo.length} notificações de estoque baixo`}
                            aria-controls="painel-notificacoes"
                            aria-expanded={notificacoesAbertas}
                            title="Notificações de estoque"
                        >
                            <Bell size={20}/>
                            {produtosComEstoqueBaixo.length > 0 && (
                                <span className="notificacoes-contador" aria-hidden="true">
                                    {produtosComEstoqueBaixo.length > 99 ? "99+" : produtosComEstoqueBaixo.length}
                                </span>
                            )}
                        </button>

                        <section
                            id="painel-notificacoes"
                            className={`notificacoes-painel ${notificacoesAbertas ? "aberto" : ""}`}
                            aria-hidden={!notificacoesAbertas}
                            aria-labelledby="notificacoes-titulo"
                        >
                            <header>
                                <div>
                                    <AlertTriangle size={19} aria-hidden="true"/>
                                    <span><small>CENTRAL OPERACIONAL</small><strong id="notificacoes-titulo">Alertas de estoque</strong></span>
                                </div>
                                <b>{produtosComEstoqueBaixo.length}</b>
                            </header>

                            <div className="notificacoes-lista">
                                {gruposDeAlertas.map((grupo) => (
                                    <section className={`notificacoes-grupo ${configuracaoAlertas[grupo.tipo].classe}`} key={grupo.tipo} aria-label={configuracaoAlertas[grupo.tipo].rotulo}>
                                        <header><strong>{configuracaoAlertas[grupo.tipo].rotulo}</strong><span>{grupo.produtos.length}</span></header>
                                        {grupo.produtos.map((produto) => {
                                            const percentual = Math.max(0, Math.min(100, Math.round((produto.stockQuantity / produto.minStockQuantity) * 100)));
                                            const IconeAlerta = configuracaoAlertas[grupo.tipo].Icone;
                                            return (
                                                <Link className="notificacao-linha" key={produto.id} to={`/produtos/${produto.id}`} onClick={() => setNotificacoesAbertas(false)}>
                                                    <span className="notificacao-produto-icone" aria-hidden="true">
                                                        <IconeAlerta size={19}/>
                                                        <b>{configuracaoAlertas[grupo.tipo].codigo}</b>
                                                    </span>
                                                    <span className="notificacao-produto-dados">
                                                        <span><strong title={produto.name}>{produto.name}</strong><b>Faltam {Math.max(0, produto.minStockQuantity - produto.stockQuantity)}</b></span>
                                                        <small>{produto.sku} · {produto.stockQuantity} / mín. {produto.minStockQuantity}</small>
                                                        <span className="notificacao-progresso" aria-hidden="true"><i style={{ width: `${percentual}%` }}/></span>
                                                    </span>
                                                    <ChevronRight size={17} aria-hidden="true"/>
                                                </Link>
                                            );
                                        })}
                                    </section>
                                ))}

                                {!produtosComEstoqueBaixo.length && (
                                    <div className="notificacoes-vazio">
                                        <Package size={34} aria-hidden="true"/>
                                        <strong>Estoque em dia</strong>
                                        <span>Nenhum produto abaixo do mínimo.</span>
                                    </div>
                                )}
                            </div>

                            {produtosComEstoqueBaixo.length > 0 && (
                                <footer><Link to="/produtos?estoque=ALERTA" onClick={() => setNotificacoesAbertas(false)}>Ver produtos em atenção <ArrowRight size={17}/></Link></footer>
                            )}
                        </section>
                    </div>

                    <button className="btn-sair" type="button" onClick={aoSair} aria-label="Sair" title="Sair">
                        <LogOut size={20}/>
                    </button>
                </>
            )}
        </div>
    )
}

export default BarraSuperior;
