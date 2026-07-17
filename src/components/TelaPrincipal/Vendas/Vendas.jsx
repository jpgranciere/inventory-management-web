import "./Vendas.css";
import {
    Banknote,
    ChevronLeft,
    ChevronRight,
    Eye,
    ReceiptText,
    RefreshCw,
    Search,
    ShoppingCart,
    X
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

const vendasDemonstrativas = [
    { id: 105, createdAt: "2026-07-17T15:42:00", total: 84.90, paymentMethod: "PIX", amountPaid: 84.90, changeAmount: 0, items: [{ productName: "Mouse Óptico", quantity: 1, unitPrice: 49.90, subTotal: 49.90 }, { productName: "Cabo USB-C", quantity: 1, unitPrice: 35.00, subTotal: 35.00 }] },
    { id: 104, createdAt: "2026-07-17T14:05:00", total: 126.50, paymentMethod: "DEBIT_CARD", amountPaid: 126.50, changeAmount: 0, items: [{ productName: "Café Tradicional", quantity: 5, unitPrice: 18.50, subTotal: 92.50 }, { productName: "Biscoito Integral", quantity: 5, unitPrice: 6.80, subTotal: 34.00 }] },
    { id: 103, createdAt: "2026-07-17T11:18:00", total: 47.80, paymentMethod: "CREDIT_CARD", amountPaid: 47.80, changeAmount: 0, items: [{ productName: "Detergente Neutro", quantity: 4, unitPrice: 4.75, subTotal: 19.00 }, { productName: "Refrigerante Cola", quantity: 2, unitPrice: 8.90, subTotal: 17.80 }, { productName: "Água Mineral", quantity: 2, unitPrice: 5.50, subTotal: 11.00 }] },
    { id: 102, createdAt: "2026-07-17T09:37:00", total: 18.00, paymentMethod: "CASH", amountPaid: 20.00, changeAmount: 2.00, items: [{ productName: "Água Mineral", quantity: 4, unitPrice: 4.50, subTotal: 18.00 }] },
    { id: 101, createdAt: "2026-07-16T17:25:00", total: 95.40, paymentMethod: "CREDIT_CARD", amountPaid: 95.40, changeAmount: 0, items: [{ productName: "Café Tradicional", quantity: 4, unitPrice: 18.50, subTotal: 74.00 }, { productName: "Detergente Neutro", quantity: 4, unitPrice: 5.35, subTotal: 21.40 }] },
    { id: 100, createdAt: "2026-07-15T13:10:00", total: 189.90, paymentMethod: "PIX", amountPaid: 189.90, changeAmount: 0, items: [{ productName: "Teclado Mecânico", quantity: 1, unitPrice: 189.90, subTotal: 189.90 }] }
];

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

function carregarVendas() {
    try {
        const locais = JSON.parse(localStorage.getItem("inventory-demo-sales") || "[]");
        return [...locais, ...vendasDemonstrativas];
    } catch {
        return vendasDemonstrativas;
    }
}

function Vendas() {
    const [vendas] = useState(carregarVendas);
    const [busca, setBusca] = useState("");
    const [pagamento, setPagamento] = useState("TODOS");
    const [periodo, setPeriodo] = useState("TODOS");
    const [pagina, setPagina] = useState(1);
    const [detalhe, setDetalhe] = useState(null);
    const itensPorPagina = 5;

    const vendasFiltradas = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR").replace("#", "");
        const hoje = new Date("2026-07-17T23:59:59");
        return vendas.filter((venda) => {
            const correspondeBusca = !termo || String(venda.id).includes(termo)
                || venda.items.some((item) => item.productName.toLocaleLowerCase("pt-BR").includes(termo));
            const correspondePagamento = pagamento === "TODOS" || venda.paymentMethod === pagamento;
            const data = new Date(venda.createdAt);
            const diferenca = Math.floor((hoje - data) / 86400000);
            const correspondePeriodo = periodo === "TODOS"
                || (periodo === "HOJE" && data.toDateString() === hoje.toDateString())
                || (periodo === "7_DIAS" && diferenca <= 7);
            return correspondeBusca && correspondePagamento && correspondePeriodo;
        });
    }, [busca, pagamento, periodo, vendas]);

    const resumo = useMemo(() => {
        const hoje = "2026-07-17";
        const vendasHoje = vendas.filter((venda) => venda.createdAt.startsWith(hoje));
        const faturamento = vendasHoje.reduce((soma, venda) => soma + venda.total, 0);
        const dinheiro = vendasHoje.filter((venda) => venda.paymentMethod === "CASH").reduce((soma, venda) => soma + venda.total, 0);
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
                <div><span><ReceiptText size={27}/></span><div><h1>Histórico de Vendas</h1><p>Consulte o histórico e os detalhes das vendas</p></div></div>
                <Link to="/pdv"><ShoppingCart size={18}/> Abrir PDV</Link>
            </header>

            <section className="vendas-resumo">
                <div><span className="azul">▤</span><p><strong>{resumo.quantidade}</strong><small>Vendas hoje</small></p></div>
                <div><span className="verde">R$</span><p><strong>{moeda(resumo.faturamento)}</strong><small>Faturamento hoje</small></p></div>
                <div><span className="amarelo">Ø</span><p><strong>{moeda(resumo.ticket)}</strong><small>Ticket médio</small></p></div>
                <div><span className="turquesa"><Banknote size={23}/></span><p><strong>{moeda(resumo.dinheiro)}</strong><small>Recebido em dinheiro</small></p></div>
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
                        <thead><tr><th>Venda</th><th>Data e hora</th><th>Itens</th><th>Total</th><th>Pagamento</th><th>Valor recebido</th><th>Troco</th><th>Detalhes</th></tr></thead>
                        <tbody>
                            {vendasDaPagina.map((venda) => (
                                <tr key={venda.id}>
                                    <td><strong>#{String(venda.id).slice(-6).padStart(4, "0")}</strong></td>
                                    <td className="vendas-data">{dataHora(venda.createdAt)}</td>
                                    <td>{venda.items.reduce((soma, item) => soma + item.quantity, 0)} un. <small>{venda.items.length} produto(s)</small></td>
                                    <td className="vendas-total">{moeda(venda.total)}</td>
                                    <td><span className={`vendas-pagamento ${venda.paymentMethod.toLowerCase()}`}>{pagamentos[venda.paymentMethod]}</span></td>
                                    <td>{moeda(venda.amountPaid)}</td>
                                    <td className="vendas-troco">{moeda(venda.changeAmount)}</td>
                                    <td><button className="vendas-acao" type="button" onClick={() => setDetalhe(venda)} aria-label={`Ver venda ${venda.id}`}><Eye size={16}/></button></td>
                                </tr>
                            ))}
                            {!vendasDaPagina.length && <tr><td className="vendas-vazio" colSpan="8">Nenhuma venda encontrada.</td></tr>}
                        </tbody>
                    </table>
                </div>
                <footer className="vendas-paginacao"><span>Exibindo {vendasDaPagina.length} de {vendasFiltradas.length} registro(s)</span><div><button type="button" disabled={paginaAtual === 1} onClick={() => setPagina((valor) => Math.max(1, valor - 1))}><ChevronLeft size={16}/></button><strong>Página {paginaAtual} de {totalPaginas}</strong><button type="button" disabled={paginaAtual === totalPaginas} onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))}><ChevronRight size={16}/></button></div></footer>
            </section>

            {detalhe && (
                <div className="vendas-modal-fundo" onMouseDown={(evento) => evento.target === evento.currentTarget && setDetalhe(null)}>
                    <section className="vendas-modal" role="dialog" aria-modal="true" aria-labelledby="venda-detalhe-titulo">
                        <div className="vendas-titulo"><strong id="venda-detalhe-titulo">Venda #{String(detalhe.id).slice(-6)}</strong><button type="button" onClick={() => setDetalhe(null)}><X size={16}/></button></div>
                        <dl><div><dt>Data e hora</dt><dd>{dataHora(detalhe.createdAt)}</dd></div><div><dt>Pagamento</dt><dd>{pagamentos[detalhe.paymentMethod]}</dd></div></dl>
                        <div className="vendas-itens-detalhe"><table><thead><tr><th>Produto</th><th>Qtd.</th><th>Unitário</th><th>Subtotal</th></tr></thead><tbody>{detalhe.items.map((item, indice) => <tr key={`${item.productName}-${indice}`}><td>{item.productName}</td><td>{item.quantity}</td><td>{moeda(item.unitPrice)}</td><td><strong>{moeda(item.subTotal)}</strong></td></tr>)}</tbody></table></div>
                        <div className="vendas-detalhe-totais"><p><span>Total</span><strong>{moeda(detalhe.total)}</strong></p><p><span>Valor recebido</span><strong>{moeda(detalhe.amountPaid)}</strong></p><p><span>Troco</span><strong>{moeda(detalhe.changeAmount)}</strong></p></div>
                        <div className="vendas-modal-acoes"><button className="vendas-button" type="button" onClick={() => setDetalhe(null)}>Fechar</button></div>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Vendas;
