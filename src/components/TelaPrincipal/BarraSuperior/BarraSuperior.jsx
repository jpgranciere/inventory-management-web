import "./BarraSuperior.css"
import { AlertTriangle, ArrowLeft, Bell, ChevronLeft, ChevronRight, LogOut, Menu, Monitor, Package, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getProducts } from "../../../data/inventoryStore";

function buscarProdutosComEstoqueBaixo() {
    return getProducts()
        .filter((produto) => produto.stockQuantity < produto.minStockQuantity)
        .sort((produtoA, produtoB) =>
            (produtoB.minStockQuantity - produtoB.stockQuantity) -
            (produtoA.minStockQuantity - produtoA.stockQuantity)
        );
}

function BarraSuperior({ menuMinimizado, menuMobileAberto, aoAlternarMenu, aoAlternarMenuMobile, modoPDV = false, aoVoltar, aoSair }){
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

        document.addEventListener("pointerdown", fecharAoClicarFora);
        return () => document.removeEventListener("pointerdown", fecharAoClicarFora);
    }, []);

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
                <Monitor size={18}/>
                {modoPDV ? (
                    <strong>Ponto de Venda</strong>
                ) : (
                    <strong className="marca-zapas" aria-label="ZAPAS">
                        <span className="marca-zapas-frente">ZAPAS</span>
                        <span className="marca-zapas-verso" aria-hidden="true">ЗАПАС</span>
                    </strong>
                )}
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
                                    <strong id="notificacoes-titulo">Estoque baixo</strong>
                                </div>
                                <span>{produtosComEstoqueBaixo.length} produto(s)</span>
                            </header>

                            <div className="notificacoes-lista">
                                {produtosComEstoqueBaixo.map((produto) => (
                                    <article key={produto.id} className={produto.status === "INACTIVE" ? "inativo" : ""}>
                                        <span className="notificacao-produto-icone" aria-hidden="true"><Package size={18}/></span>
                                        <div>
                                            <strong title={produto.name}>{produto.name}</strong>
                                            <small>{produto.sku}{produto.status === "INACTIVE" ? " · INATIVO" : ""}</small>
                                            <p>Atual: <b>{produto.stockQuantity}</b> · Mínimo: <b>{produto.minStockQuantity}</b></p>
                                        </div>
                                        <span className="notificacao-falta">
                                            Faltam {Math.max(0, produto.minStockQuantity - produto.stockQuantity)}
                                        </span>
                                    </article>
                                ))}

                                {!produtosComEstoqueBaixo.length && (
                                    <div className="notificacoes-vazio">
                                        <Package size={34} aria-hidden="true"/>
                                        <strong>Estoque em dia</strong>
                                        <span>Nenhum produto abaixo do mínimo.</span>
                                    </div>
                                )}
                            </div>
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
