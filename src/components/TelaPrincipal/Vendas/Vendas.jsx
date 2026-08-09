import "./Vendas.css";
import {
    Banknote,
    BadgeDollarSign,
    CalendarClock,
    ClipboardList,
    CreditCard,
    Eye,
    Package,
    ReceiptText,
    RefreshCw,
    Search,
    ShoppingBag,
    ShoppingCart,
    TrendingUp,
    X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getSales } from "../../../data/inventoryStore";

const pagamentos = {
    PIX: "PIX",
    DEBIT_CARD: "Débito",
    CREDIT_CARD: "Crédito",
    CASH: "Dinheiro"
};

function moeda(valor) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function dataHora(valor) {
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(valor));
}

function totalRecebido(venda) {
    return venda.payments.reduce((soma, item) => soma + item.amountReceived, 0);
}

function trocoTotal(venda) {
    return venda.payments.reduce((soma, item) => soma + item.changeAmount, 0);
}

function BadgesPagamento({ venda }) {
    return (
        <div className="vendas-pagamentos">
            {venda.payments.map((item) => (
                <span className={`vendas-pagamento ${item.paymentMethod.toLowerCase()}`} key={item.paymentMethod}>
                    {pagamentos[item.paymentMethod]}
                </span>
            ))}
        </div>
    );
}

function Vendas() {
    const [vendas, setVendas] = useState(getSales);
    const [busca, setBusca] = useState("");
    const [pagamento, setPagamento] = useState("TODOS");
    const [periodo, setPeriodo] = useState("TODOS");
    const [pagina, setPagina] = useState(1);
    const [detalhe, setDetalhe] = useState(null);
    const itensPorPagina = 5;

    useEffect(() => {
        function sincronizarVendas() {
            setVendas(getSales());
        }

        window.addEventListener("storage", sincronizarVendas);
        window.addEventListener("inventory-manager:change", sincronizarVendas);
        return () => {
            window.removeEventListener("storage", sincronizarVendas);
            window.removeEventListener("inventory-manager:change", sincronizarVendas);
        };
    }, []);

    const vendasFiltradas = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR").replace("#", "");
        const hoje = new Date();
        return vendas.filter((venda) => {
            const correspondeBusca = !termo || String(venda.id).includes(termo)
                || venda.items.some((item) => item.productName.toLocaleLowerCase("pt-BR").includes(termo));
            const correspondePagamento = pagamento === "TODOS"
                || venda.payments.some((item) => item.paymentMethod === pagamento);
            const data = new Date(venda.createdAt);
            const diferenca = Math.floor((hoje - data) / 86400000);
            const correspondePeriodo = periodo === "TODOS"
                || (periodo === "HOJE" && data.toDateString() === hoje.toDateString())
                || (periodo === "7_DIAS" && diferenca <= 7);
            return correspondeBusca && correspondePagamento && correspondePeriodo;
        });
    }, [busca, pagamento, periodo, vendas]);

    const resumo = useMemo(() => {
        const hoje = new Date().toDateString();
        const vendasHoje = vendas.filter((venda) => new Date(venda.createdAt).toDateString() === hoje);
        const faturamento = vendasHoje.reduce((soma, venda) => soma + venda.total, 0);
        const dinheiro = vendasHoje.reduce((soma, venda) => soma + venda.payments
            .filter((item) => item.paymentMethod === "CASH")
            .reduce((subtotal, item) => subtotal + item.amount, 0), 0);
        return { quantidade: vendasHoje.length, faturamento, ticket: vendasHoje.length ? faturamento / vendasHoje.length : 0, dinheiro };
    }, [vendas]);

    const totalPaginas = Math.max(1, Math.ceil(vendasFiltradas.length / itensPorPagina));
    const paginaAtual = Math.min(pagina, totalPaginas);
    const vendasDaPagina = vendasFiltradas.slice((paginaAtual - 1) * itensPorPagina, paginaAtual * itensPorPagina);

    function atualizarFiltro(setter, valor) { setter(valor); setPagina(1); }
    function limparFiltros() { setBusca(""); setPagamento("TODOS"); setPeriodo("TODOS"); setPagina(1); }

    return (
        <main className="vendas-page">
            <header className="vendas-cabecalho">
                <div><span><ClipboardList size={27} strokeWidth={2.3}/></span><div><h1>Histórico de Vendas</h1><p>Consulte o histórico e os detalhes das vendas</p></div></div>
                <Link to="/pdv"><ShoppingCart size={18}/> Abrir PDV</Link>
            </header>

            <section className="vendas-resumo">
                <div><span className="azul" aria-hidden="true"><ShoppingBag size={24} strokeWidth={2.4}/></span><p><strong>{resumo.quantidade}</strong><small>Vendas hoje</small></p></div>
                <div><span className="verde" aria-hidden="true"><BadgeDollarSign size={25} strokeWidth={2.4}/></span><p><strong>{moeda(resumo.faturamento)}</strong><small>Faturamento hoje</small></p></div>
                <div><span className="amarelo" aria-hidden="true"><TrendingUp size={25} strokeWidth={2.4}/></span><p><strong>{moeda(resumo.ticket)}</strong><small>Ticket médio</small></p></div>
                <div><span className="turquesa" aria-hidden="true"><Banknote size={25} strokeWidth={2.4}/></span><p><strong>{moeda(resumo.dinheiro)}</strong><small>Recebido em dinheiro</small></p></div>
            </section>

            <section className="vendas-janela">
                <div className="vendas-titulo"><strong>Histórico de vendas</strong><span>_ □ ×</span></div>
                <div className="vendas-filtros">
                    <label className="vendas-busca"><span>Pesquisar</span><div><Search size={17}/><input value={busca} onChange={(evento) => atualizarFiltro(setBusca, evento.target.value)} placeholder="Código da venda ou produto..."/></div></label>
                    <label><span>Pagamento</span><select value={pagamento} onChange={(evento) => atualizarFiltro(setPagamento, evento.target.value)}><option value="TODOS">Todos</option>{Object.entries(pagamentos).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}</select></label>
                    <label><span>Período</span><select value={periodo} onChange={(evento) => atualizarFiltro(setPeriodo, evento.target.value)}><option value="TODOS">Todo o período</option><option value="HOJE">Hoje</option><option value="7_DIAS">Últimos 7 dias</option></select></label>
                    <button className="vendas-button" type="button" onClick={limparFiltros}><RefreshCw size={16}/> Limpar</button>
                </div>

                <div className="vendas-tabela-container">
                    <table className="vendas-tabela">
                        <thead><tr><th>Venda</th><th>Caixa</th><th>Data e hora</th><th>Itens</th><th>Total</th><th>Pagamento</th><th>Valor recebido</th><th>Troco</th><th>Detalhes</th></tr></thead>
                        <tbody>
                            {vendasDaPagina.map((venda) => (
                                <tr key={venda.id}>
                                    <td><strong>#{String(venda.id).slice(-6).padStart(4, "0")}</strong></td>
                                    <td><strong>#{venda.cashRegisterId}</strong></td>
                                    <td className="vendas-data">{dataHora(venda.createdAt)}</td>
                                    <td>{venda.items.reduce((soma, item) => soma + item.quantity, 0)} un. <small>{venda.items.length} produto(s)</small></td>
                                    <td className="vendas-total">{moeda(venda.total)}</td>
                                    <td><BadgesPagamento venda={venda}/></td>
                                    <td>{moeda(totalRecebido(venda))}</td>
                                    <td className="vendas-troco">{moeda(trocoTotal(venda))}</td>
                                    <td>
                                        <button
                                            className="vendas-acao"
                                            type="button"
                                            onClick={() => setDetalhe(venda)}
                                            aria-label={`Ver detalhes da venda ${venda.id}`}
                                            title="Ver detalhes"
                                        >
                                            <Eye size={16}/>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {!vendasDaPagina.length && <tr><td className="vendas-vazio" colSpan="9">Nenhuma venda registrada. Abra um caixa e acesse o PDV para começar.</td></tr>}
                        </tbody>
                    </table>
                </div>
                <footer className="vendas-paginacao"><span>Exibindo {vendasDaPagina.length} de {vendasFiltradas.length} registro(s)</span><div><button type="button" aria-label="Página anterior" disabled={paginaAtual === 1} onClick={() => setPagina((valor) => Math.max(1, valor - 1))}><span className="paginacao-seta" aria-hidden="true">←</span></button><strong>Página {paginaAtual} de {totalPaginas}</strong><button type="button" aria-label="Próxima página" disabled={paginaAtual === totalPaginas} onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))}><span className="paginacao-seta" aria-hidden="true">→</span></button></div></footer>
            </section>

            {detalhe && (
                <div className="vendas-modal-fundo" onMouseDown={(evento) => evento.target === evento.currentTarget && setDetalhe(null)}>
                    <section className="vendas-modal" role="dialog" aria-modal="true" aria-labelledby="venda-detalhe-titulo">
                        <div className="vendas-titulo"><strong id="venda-detalhe-titulo"><ReceiptText size={17}/> Venda #{String(detalhe.id).slice(-6)}</strong><button className="modal-fechar" type="button" onClick={() => setDetalhe(null)} aria-label="Fechar"><X size={16}/></button></div>
                        <div className="vendas-detalhe-destaque">
                            <span aria-hidden="true"><ReceiptText size={28}/></span>
                            <div><small>Total da venda</small><strong>{moeda(detalhe.total)}</strong></div>
                            <BadgesPagamento venda={detalhe}/>
                        </div>
                        <dl className="vendas-detalhe-grade">
                            <div><dt><CalendarClock size={15}/> Data e hora</dt><dd>{dataHora(detalhe.createdAt)}</dd></div>
                            <div><dt><Banknote size={15}/> Caixa vinculado</dt><dd>Caixa #{detalhe.cashRegisterId}</dd></div>
                            <div><dt><CreditCard size={15}/> Pagamento</dt><dd>{detalhe.payments.length} forma(s)</dd></div>
                            <div><dt><Package size={15}/> Itens vendidos</dt><dd>{detalhe.items.reduce((soma, item) => soma + item.quantity, 0)} unidade(s)</dd></div>
                        </dl>
                        <div className="vendas-itens-detalhe"><table><thead><tr><th>Produto</th><th>Qtd.</th><th>Unitário</th><th>Subtotal</th></tr></thead><tbody>{detalhe.items.map((item, indice) => <tr key={`${item.productName}-${indice}`}><td>{item.productName}</td><td>{item.quantity}</td><td>{moeda(item.unitPrice)}</td><td><strong>{moeda(item.subTotal)}</strong></td></tr>)}</tbody></table></div>
                        <div className="vendas-pagamentos-detalhe">
                            <h3>Composição do pagamento</h3>
                            {detalhe.payments.map((item) => (
                                <div key={item.paymentMethod}>
                                    <span className={`vendas-pagamento ${item.paymentMethod.toLowerCase()}`}>{pagamentos[item.paymentMethod]}</span>
                                    <p><small>Destinado</small><strong>{moeda(item.amount)}</strong></p>
                                    <p><small>Recebido</small><strong>{moeda(item.amountReceived)}</strong></p>
                                    <p><small>Troco</small><strong>{moeda(item.changeAmount)}</strong></p>
                                </div>
                            ))}
                        </div>
                        <div className="vendas-detalhe-totais"><p><span>Total</span><strong>{moeda(detalhe.total)}</strong></p><p><span>Valor recebido</span><strong>{moeda(totalRecebido(detalhe))}</strong></p><p><span>Troco</span><strong>{moeda(trocoTotal(detalhe))}</strong></p></div>
                        <div className="vendas-modal-acoes"><button className="vendas-button" type="button" onClick={() => setDetalhe(null)}>Fechar</button></div>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Vendas;
