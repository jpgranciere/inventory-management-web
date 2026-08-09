import "./Dashboard.css";
import { AlertTriangle, ChartNoAxesCombined, Package, PackageOpen, ShoppingBag, Wallet, WalletCards, Warehouse } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { getCashRegisterSummary, getOpenCashRegister, getProducts, getSales } from "../../../data/inventoryStore";

const paymentLabels = {
    PIX: "PIX",
    DEBIT_CARD: "DÉBITO",
    CREDIT_CARD: "CRÉDITO",
    CASH: "DINHEIRO"
};

const paymentClasses = {
    PIX: "pix",
    DEBIT_CARD: "debito",
    CREDIT_CARD: "credito",
    CASH: "dinheiro"
};

function moeda(valor = 0) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function hora(valor) {
    return valor
        ? new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date(valor))
        : "--:--";
}

function carregarDados() {
    return {
        caixa: getOpenCashRegister(),
        produtos: getProducts(),
        vendas: getSales()
    };
}

function Dashboard() {
    const [dados, setDados] = useState(carregarDados);
    const { caixa, produtos, vendas } = dados;
    const caixaAberto = Boolean(caixa);

    useEffect(() => {
        function sincronizarDados() {
            setDados(carregarDados());
        }

        window.addEventListener("storage", sincronizarDados);
        window.addEventListener("inventory-manager:change", sincronizarDados);
        return () => {
            window.removeEventListener("storage", sincronizarDados);
            window.removeEventListener("inventory-manager:change", sincronizarDados);
        };
    }, []);

    const resumo = caixa
        ? getCashRegisterSummary(caixa.id)
        : { totalCash: 0, totalDebit: 0, totalCredit: 0, totalPix: 0, totalAmount: 0, salesCount: 0, supplies: 0, withdrawals: 0, expectedCashBalance: 0 };
    const vendasHoje = vendas.filter((venda) => new Date(venda.createdAt).toDateString() === new Date().toDateString());
    const faturamentoHoje = vendasHoje.reduce((total, venda) => total + venda.total, 0);
    const estoqueTotal = produtos.reduce((total, produto) => total + produto.stockQuantity, 0);
    const produtosBaixos = produtos.filter((produto) => produto.status === "ACTIVE" && produto.stockQuantity <= produto.minStockQuantity).slice(0, 4);
    const vendasRecentes = vendas.slice(0, 5);

    return(
        <main className="main-dashboard">
            <header className="cabecalho-dashboard">
                <div className="cabecalho-dashboard-conteudo">
                    <span className="cabecalho-dashboard-icone"><ChartNoAxesCombined size={25} strokeWidth={2.3}/></span>
                    <div><h1>Visão Geral</h1><p>Resumo dos dados persistidos neste navegador</p></div>
                </div>
                <div className="dashboard-controles" aria-hidden="true"><span>_</span><span>□</span><span>×</span></div>
            </header>

            <div className="cards">
                <div className="produtos-cadastrados">
                    <div className="card-icone" aria-hidden="true"><PackageOpen size={28} strokeWidth={2.3}/></div>
                    <div className="card-informacoes">
                        <p>Produtos cadastrados</p>
                        <span className="quantidade-produtos">{produtos.length}</span>
                        <div className="status-produtos">
                            <span className="produtos-ativos">Ativos: {produtos.filter((produto) => produto.status === "ACTIVE").length}</span>
                            <span className="produtos-inativos">Inativos: {produtos.filter((produto) => produto.status === "INACTIVE").length}</span>
                        </div>
                    </div>
                </div>

                <div className="vendas-hoje">
                    <div className="card-icone" aria-hidden="true"><ShoppingBag size={28} strokeWidth={2.3}/></div>
                    <div className="card-informacoes">
                        <span>Vendas hoje</span>
                        <span className="valor-vendas">{moeda(faturamentoHoje)}</span>
                        <span>{vendasHoje.length} venda(s) realizada(s)</span>
                    </div>
                </div>

                <div className="estoque-total">
                    <div className="card-icone" aria-hidden="true"><Warehouse size={28} strokeWidth={2.3}/></div>
                    <div className="card-informacoes">
                        <span>Estoque total</span>
                        <span className="quantidade-estoque">{estoqueTotal}</span>
                        <span>Itens em estoque</span>
                    </div>
                </div>

                <div className={`caixa-aberto ${caixaAberto ? "" : "caixa-encerrado"}`}>
                    <div className="card-icone" aria-hidden="true"><WalletCards size={28} strokeWidth={2.3}/></div>
                    <div className="card-informacoes">
                        <span>Caixa {caixaAberto ? `#${caixa.id} aberto` : "fechado"}</span>
                        <span>{caixaAberto ? `Desde ${hora(caixa.openedAt)}` : "PDV bloqueado"}</span>
                    </div>
                    <span className={`status-caixa ${caixaAberto ? "aberto" : "fechado"}`}>{caixaAberto ? "Aberto" : "Fechado"}</span>
                </div>
            </div>

            <section className="dashboard-detalhes">
                <article className={`painel-dashboard estoque-baixo ${produtosBaixos.length ? "com-alerta" : "sem-alerta"}`}>
                    <h2>{produtosBaixos.length > 0 && <AlertTriangle size={19} aria-hidden="true"/>} Produtos com estoque baixo</h2>
                    <ul className="lista-estoque-baixo">
                        {produtosBaixos.map((produto) => (
                            <li key={produto.id}>
                                <div className="produto-imagem" aria-hidden="true"><Package size={25}/></div>
                                <div className="produto-dados"><strong>{produto.name}</strong><span>Estoque atual: {produto.stockQuantity}</span></div>
                                <span className="estoque-minimo">Mínimo: {produto.minStockQuantity}</span>
                            </li>
                        ))}
                        {!produtosBaixos.length && <li><div className="produto-dados"><strong>Estoque em dia</strong><span>Nenhum produto ativo abaixo do mínimo.</span></div></li>}
                    </ul>
                </article>

                <article className="painel-dashboard vendas-recentes">
                    <div className="painel-titulo"><h2>Vendas recentes</h2><Link to="/vendas">Ver todas</Link></div>
                    <div className="tabela-container">
                        <table>
                            <thead><tr><th>ID</th><th>Caixa</th><th>Data</th><th>Itens</th><th>Total</th><th>Pagamento</th></tr></thead>
                            <tbody>
                                {vendasRecentes.map((venda) => (
                                    <tr key={venda.id}>
                                        <td>#{venda.id}</td>
                                        <td>#{venda.cashRegisterId}</td>
                                        <td>{new Date(venda.createdAt).toLocaleDateString("pt-BR")}</td>
                                        <td>{venda.items.reduce((total, item) => total + item.quantity, 0)}</td>
                                        <td>{moeda(venda.total)}</td>
                                        <td>
                                            <div className="dashboard-pagamentos">
                                                {venda.payments.map((item) => (
                                                    <span className={`pagamento ${paymentClasses[item.paymentMethod]}`} key={item.paymentMethod}>
                                                        {paymentLabels[item.paymentMethod]}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {!vendasRecentes.length && <tr><td colSpan="6">Nenhuma venda registrada.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </article>

                <article className="painel-dashboard resumo-caixa">
                    <h2>Resumo do caixa atual</h2>
                    <div className="resumo-caixa-tabelas">
                        <section className="resumo-caixa-grupo">
                            <h3>Vendas</h3>
                            <dl className="resumo-vendas">
                                <div><dt>Vendas em dinheiro</dt><dd className="valor-dinheiro">{moeda(resumo.totalCash)}</dd></div>
                                <div><dt>Vendas no cartão de débito</dt><dd className="valor-debito">{moeda(resumo.totalDebit)}</dd></div>
                                <div><dt>Vendas no cartão de crédito</dt><dd className="valor-credito">{moeda(resumo.totalCredit)}</dd></div>
                                <div><dt>Vendas via PIX</dt><dd className="valor-pix">{moeda(resumo.totalPix)}</dd></div>
                                <div className="total-vendas"><dt>Total de vendas</dt><dd>{moeda(resumo.totalAmount)}</dd></div>
                            </dl>
                        </section>
                        <div className="resumo-caixa-movimentos">
                            <section className="resumo-caixa-grupo resumo-caixa-suprimentos">
                                <h3>Suprimentos</h3>
                                <dl>
                                    <div><dt>Total registrado</dt><dd className="valor-suprimento">+ {moeda(resumo.supplies)}</dd></div>
                                </dl>
                            </section>
                            <section className="resumo-caixa-grupo resumo-caixa-sangrias">
                                <h3>Sangrias</h3>
                                <dl>
                                    <div><dt>Total registrado</dt><dd className="valor-sangria">− {moeda(resumo.withdrawals)}</dd></div>
                                </dl>
                            </section>
                        </div>
                        <dl className="resumo-saldo-esperado">
                            <div className="saldo-esperado"><dt>Saldo esperado em dinheiro</dt><dd>{moeda(resumo.expectedCashBalance)}</dd></div>
                        </dl>
                    </div>
                    <Link to="/caixa" className="btn-fechar-caixa"><Wallet size={18}/><span>{caixaAberto ? "Gerenciar Caixa" : "Abrir Caixa"}</span></Link>
                </article>
            </section>
        </main>
    );
}

export default Dashboard;
