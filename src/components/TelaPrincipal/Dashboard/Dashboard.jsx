import "./Dashboard.css";
import {
    AlertTriangle,
    ArrowRight,
    Banknote,
    Boxes,
    ChartNoAxesCombined,
    CircleDollarSign,
    Clock3,
    ListRestart,
    Package,
    PackagePlus,
    ReceiptText,
    ScanBarcode,
    ShoppingBag,
    TrendingUp,
    WalletCards
} from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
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

function dataAtual() {
    return new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long"
    }).format(new Date());
}

function codigoVenda(venda) {
    return String(venda.id).slice(-6).padStart(4, "0");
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

    const painel = useMemo(() => {
        const resumoCaixa = caixa
            ? getCashRegisterSummary(caixa.id)
            : { totalCash: 0, totalDebit: 0, totalCredit: 0, totalPix: 0, totalAmount: 0, salesCount: 0, supplies: 0, withdrawals: 0, expectedCashBalance: 0 };
        const hoje = new Date().toDateString();
        const vendasHoje = vendas.filter((venda) => new Date(venda.createdAt).toDateString() === hoje);
        const faturamentoHoje = vendasHoje.reduce((total, venda) => total + venda.total, 0);
        const unidadesHoje = vendasHoje.reduce((total, venda) => total + venda.items
            .reduce((subtotal, item) => subtotal + item.quantity, 0), 0);
        const ticketMedio = vendasHoje.length ? faturamentoHoje / vendasHoje.length : 0;
        const produtosCriticos = produtos
            .filter((produto) => produto.status === "ACTIVE" && produto.stockQuantity <= produto.minStockQuantity)
            .sort((a, b) => a.stockQuantity - b.stockQuantity || a.name.localeCompare(b.name, "pt-BR"));
        const pagamentosCaixa = [
            { metodo: "PIX", valor: resumoCaixa.totalPix },
            { metodo: "DEBIT_CARD", valor: resumoCaixa.totalDebit },
            { metodo: "CREDIT_CARD", valor: resumoCaixa.totalCredit },
            { metodo: "CASH", valor: resumoCaixa.totalCash }
        ];

        return {
            resumoCaixa,
            vendasHoje,
            faturamentoHoje,
            unidadesHoje,
            ticketMedio,
            produtosCriticos,
            pagamentosCaixa,
            vendasRecentes: vendas.slice(0, 6),
            produtosAtivos: produtos.filter((produto) => produto.status === "ACTIVE").length,
            estoqueTotal: produtos.reduce((total, produto) => total + produto.stockQuantity, 0)
        };
    }, [caixa, produtos, vendas]);

    return (
        <main className="dashboard-operacional-page">
            <header className="dashboard-operacional-cabecalho">
                <div className="dashboard-operacional-identidade">
                    <span aria-hidden="true"><ChartNoAxesCombined size={31}/></span>
                    <div>
                        <small>CENTRAL DE COMANDO · ZP-01</small>
                        <h1>Visão Geral</h1>
                        <p>Controle da operação diária em um único painel</p>
                    </div>
                </div>
                <div className="dashboard-operacional-cabecalho-acoes">
                    <time><Clock3 size={16}/>{dataAtual()}</time>
                    <Link to="/pdv"><ScanBarcode size={19}/> Abrir PDV</Link>
                </div>
            </header>

            <section className={`dashboard-status-faixa ${caixaAberto ? "aberto" : "fechado"}`}>
                <div>
                    <span className="dashboard-status-sinal" aria-hidden="true"/>
                    <strong>{caixaAberto ? `CAIXA #${caixa.id} ABERTO` : "CAIXA FECHADO"}</strong>
                    <small>{caixaAberto ? `Operação iniciada às ${hora(caixa.openedAt)}` : "Abra o caixa para liberar o ponto de venda"}</small>
                </div>
                <div className="dashboard-status-numeros">
                    <span><small>VENDAS NO CAIXA</small><strong>{painel.resumoCaixa.salesCount}</strong></span>
                    <span><small>MOVIMENTO DO CAIXA</small><strong>{moeda(painel.resumoCaixa.totalAmount)}</strong></span>
                    <Link to="/caixa">{caixaAberto ? "Gerenciar caixa" : "Abrir caixa"}<ArrowRight size={16}/></Link>
                </div>
            </section>

            <nav className="dashboard-acoes-rapidas" aria-label="Ações rápidas">
                <span>AÇÕES RÁPIDAS</span>
                <Link to="/pdv"><ScanBarcode size={18}/><strong>Nova venda</strong><small>Abrir o PDV</small></Link>
                <Link to="/movimentacoes"><ListRestart size={18}/><strong>Movimentar estoque</strong><small>Entrada ou saída</small></Link>
                <Link to="/produtos/novo"><PackagePlus size={18}/><strong>Novo produto</strong><small>Cadastrar item</small></Link>
                <Link to="/caixa"><WalletCards size={18}/><strong>Operar caixa</strong><small>Saldo e fechamento</small></Link>
            </nav>

            <section className="dashboard-kpis" aria-label="Indicadores de hoje">
                <Link to="/vendas" className="faturamento">
                    <span><CircleDollarSign size={24}/></span>
                    <div><small>Faturamento hoje</small><strong>{moeda(painel.faturamentoHoje)}</strong><p>{painel.vendasHoje.length} venda(s) concluída(s)</p></div>
                </Link>
                <Link to="/vendas" className="ticket">
                    <span><TrendingUp size={24}/></span>
                    <div><small>Ticket médio</small><strong>{moeda(painel.ticketMedio)}</strong><p>Média das vendas de hoje</p></div>
                </Link>
                <Link to="/vendas" className="unidades">
                    <span><ShoppingBag size={24}/></span>
                    <div><small>Unidades vendidas</small><strong>{painel.unidadesHoje}</strong><p>Itens entregues hoje</p></div>
                </Link>
                <Link to="/produtos" className={`criticos ${painel.produtosCriticos.length ? "com-alerta" : "normal"}`}>
                    <span>{painel.produtosCriticos.length ? <AlertTriangle size={24}/> : <Boxes size={24}/>}</span>
                    <div><small>Estoque crítico</small><strong>{painel.produtosCriticos.length}</strong><p>{painel.produtosCriticos.length ? "Produto(s) exigem atenção" : "Estoque dentro dos limites"}</p></div>
                </Link>
            </section>

            <section className="dashboard-operacional-grade">
                <article className="dashboard-operacional-janela dashboard-vendas-recentes">
                    <header>
                        <div><ReceiptText size={20}/><span><small>REGISTRO 01</small><h2>Últimas vendas</h2></span></div>
                        <Link to="/vendas">Ver histórico completo <ArrowRight size={15}/></Link>
                    </header>
                    <div className="dashboard-vendas-tabela">
                        <table>
                            <thead><tr><th>Venda</th><th>Hora</th><th>Itens</th><th>Pagamento</th><th>Total</th><th>Ação</th></tr></thead>
                            <tbody>
                                {painel.vendasRecentes.map((venda) => (
                                    <tr key={venda.id}>
                                        <td><strong>#{codigoVenda(venda)}</strong><small>Caixa #{venda.cashRegisterId}</small></td>
                                        <td>{hora(venda.createdAt)}</td>
                                        <td>{venda.items.reduce((total, item) => total + item.quantity, 0)} un.</td>
                                        <td><div className="dashboard-pagamentos">{venda.payments.map((item) => <span className={paymentClasses[item.paymentMethod]} key={item.paymentMethod}>{paymentLabels[item.paymentMethod]}</span>)}</div></td>
                                        <td className="dashboard-venda-total">{moeda(venda.total)}</td>
                                        <td><Link className="dashboard-tabela-acao" to={`/vendas?venda=${venda.id}`} aria-label={`Abrir detalhes da venda ${codigoVenda(venda)}`}><ArrowRight size={15}/></Link></td>
                                    </tr>
                                ))}
                                {!painel.vendasRecentes.length && <tr><td className="dashboard-tabela-vazia" colSpan="6"><ReceiptText size={30}/><strong>Nenhuma venda registrada</strong><span>Abra o caixa e acesse o PDV para começar.</span></td></tr>}
                            </tbody>
                        </table>
                    </div>
                    <footer><span>{painel.vendasRecentes.length} registro(s) recentes</span><strong>{painel.produtosAtivos} produtos ativos · {painel.estoqueTotal} unidades em estoque</strong></footer>
                </article>

                <aside className={`dashboard-operacional-janela dashboard-alertas ${painel.produtosCriticos.length ? "com-alerta" : "normal"}`}>
                    <header>
                        <div>{painel.produtosCriticos.length ? <AlertTriangle size={20}/> : <Package size={20}/>}<span><small>REGISTRO 02</small><h2>Atenção necessária</h2></span></div>
                        <b>{painel.produtosCriticos.length}</b>
                    </header>
                    <div className="dashboard-alertas-lista">
                        {painel.produtosCriticos.slice(0, 5).map((produto) => {
                            const falta = Math.max(0, produto.minStockQuantity - produto.stockQuantity);
                            return (
                                <Link to={`/produtos/${produto.id}`} key={produto.id}>
                                    <span className="dashboard-alerta-icone"><Package size={21}/></span>
                                    <span className="dashboard-alerta-produto"><strong>{produto.name}</strong><small>{produto.sku} · faltam {falta} para o mínimo</small></span>
                                    <span className={`dashboard-alerta-quantidade ${produto.stockQuantity === 0 ? "zerado" : "baixo"}`}><strong>{produto.stockQuantity}</strong><small>mín. {produto.minStockQuantity}</small></span>
                                </Link>
                            );
                        })}
                        {!painel.produtosCriticos.length && <div className="dashboard-alertas-vazio"><Package size={39}/><strong>Estoque em ordem</strong><span>Nenhum produto ativo abaixo do mínimo.</span></div>}
                    </div>
                    <Link className="dashboard-alertas-rodape" to="/produtos">Abrir catálogo de produtos <ArrowRight size={15}/></Link>
                </aside>
            </section>

            <section className={`dashboard-operacional-janela dashboard-caixa-resumo ${caixaAberto ? "" : "caixa-fechado"}`}>
                <header>
                    <div><WalletCards size={20}/><span><small>REGISTRO 03</small><h2>Resumo do caixa atual</h2></span></div>
                    <Link to="/caixa">Gerenciar operação <ArrowRight size={15}/></Link>
                </header>
                <div className="dashboard-caixa-conteudo">
                    <div className="dashboard-caixa-pagamentos">
                        {painel.pagamentosCaixa.map((pagamento) => {
                            const percentual = painel.resumoCaixa.totalAmount ? (pagamento.valor / painel.resumoCaixa.totalAmount) * 100 : 0;
                            return (
                                <div key={pagamento.metodo}>
                                    <span><b className={paymentClasses[pagamento.metodo]}>{paymentLabels[pagamento.metodo]}</b><strong>{moeda(pagamento.valor)}</strong></span>
                                    <div><i className={paymentClasses[pagamento.metodo]} style={{ width: `${percentual}%` }}/></div>
                                </div>
                            );
                        })}
                    </div>
                    <dl className="dashboard-caixa-balanco">
                        <div><dt>Suprimentos</dt><dd className="positivo">+ {moeda(painel.resumoCaixa.supplies)}</dd></div>
                        <div><dt>Sangrias</dt><dd className="negativo">− {moeda(painel.resumoCaixa.withdrawals)}</dd></div>
                        <div className="saldo"><dt><Banknote size={17}/> Saldo esperado em dinheiro</dt><dd>{moeda(painel.resumoCaixa.expectedCashBalance)}</dd></div>
                    </dl>
                </div>
            </section>
        </main>
    );
}

export default Dashboard;
