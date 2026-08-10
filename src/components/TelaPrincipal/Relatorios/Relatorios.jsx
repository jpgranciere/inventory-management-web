import "./Relatorios.css";
import {
    AlertTriangle,
    Banknote,
    BarChart3,
    CalendarDays,
    ChartNoAxesCombined,
    CircleDollarSign,
    Download,
    PackageOpen,
    ReceiptText,
    RefreshCw,
    ShoppingCart,
    TrendingUp,
    Warehouse,
    Zap
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getProducts, getSales, getStockMovements } from "../../../data/inventoryStore";

const periodos = {
    HOJE: "Hoje",
    "7_DIAS": "Últimos 7 dias",
    "30_DIAS": "Últimos 30 dias",
    TODOS: "Todo o período"
};

const pagamentos = {
    PIX: "PIX",
    DEBIT_CARD: "Débito",
    CREDIT_CARD: "Crédito",
    CASH: "Dinheiro"
};

const pagamentoClasses = {
    PIX: "pix",
    DEBIT_CARD: "debito",
    CREDIT_CARD: "credito",
    CASH: "dinheiro"
};

function moeda(valor = 0) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function dataCurta(valor) {
    return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" }).format(new Date(valor));
}

function dataHora(valor) {
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(valor));
}

function chaveData(valor) {
    const data = new Date(valor);
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function inicioDoPeriodo(periodo) {
    if (periodo === "TODOS") return null;

    const data = new Date();
    data.setHours(0, 0, 0, 0);
    if (periodo === "7_DIAS") data.setDate(data.getDate() - 6);
    if (periodo === "30_DIAS") data.setDate(data.getDate() - 29);
    return data;
}

function escaparCsv(valor) {
    return `"${String(valor ?? "").replaceAll('"', '""')}"`;
}

function carregarDados() {
    return {
        produtos: getProducts(),
        vendas: getSales(),
        movimentacoes: getStockMovements()
    };
}

function Relatorios() {
    const [periodo, setPeriodo] = useState("30_DIAS");
    const [dados, setDados] = useState(carregarDados);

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

    const relatorio = useMemo(() => {
        const inicio = inicioDoPeriodo(periodo);
        const vendas = dados.vendas
            .filter((venda) => !inicio || new Date(venda.createdAt) >= inicio)
            .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        const faturamento = vendas.reduce((total, venda) => total + venda.total, 0);
        const unidades = vendas.reduce((total, venda) => total + venda.items
            .reduce((subtotal, item) => subtotal + item.quantity, 0), 0);
        const ticketMedio = vendas.length ? faturamento / vendas.length : 0;

        const produtosVendidos = new Map();
        vendas.forEach((venda) => venda.items.forEach((item) => {
            const registro = produtosVendidos.get(item.productId) || {
                id: item.productId,
                nome: item.productName,
                sku: item.sku,
                quantidade: 0,
                receita: 0
            };
            registro.quantidade += item.quantity;
            registro.receita += item.subTotal;
            produtosVendidos.set(item.productId, registro);
        }));
        const rankingProdutos = [...produtosVendidos.values()]
            .sort((a, b) => b.quantidade - a.quantidade || b.receita - a.receita)
            .slice(0, 8);

        const porPagamento = Object.keys(pagamentos).map((metodo) => {
            let valor = 0;
            let ocorrencias = 0;
            vendas.forEach((venda) => venda.payments.forEach((pagamento) => {
                if (pagamento.paymentMethod === metodo) {
                    valor += pagamento.amount;
                    ocorrencias += 1;
                }
            }));
            return { metodo, valor, ocorrencias, percentual: faturamento ? (valor / faturamento) * 100 : 0 };
        }).sort((a, b) => b.valor - a.valor);

        const vendasPorDia = new Map();
        vendas.forEach((venda) => {
            const chave = chaveData(venda.createdAt);
            const atual = vendasPorDia.get(chave) || { data: venda.createdAt, valor: 0, quantidade: 0 };
            atual.valor += venda.total;
            atual.quantidade += 1;
            vendasPorDia.set(chave, atual);
        });
        const serieDiaria = [...vendasPorDia.values()].slice(-14);
        const maiorValorDiario = Math.max(1, ...serieDiaria.map((item) => item.valor));

        const alertasEstoque = dados.produtos
            .filter((produto) => produto.status === "ACTIVE" && produto.stockQuantity <= produto.minStockQuantity)
            .sort((a, b) => a.stockQuantity - b.stockQuantity);
        const idsMovimentados = new Set(dados.movimentacoes.map((movimento) => movimento.productId));
        const semMovimentacao = dados.produtos
            .filter((produto) => !idsMovimentados.has(produto.id))
            .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

        return {
            vendas,
            faturamento,
            unidades,
            ticketMedio,
            rankingProdutos,
            porPagamento,
            serieDiaria,
            maiorValorDiario,
            alertasEstoque,
            semMovimentacao
        };
    }, [dados, periodo]);

    function exportarCsv() {
        const cabecalho = ["Venda", "Data", "Caixa", "Produtos", "Unidades", "Pagamentos", "Total"];
        const linhas = relatorio.vendas.map((venda) => [
            `#${String(venda.id).padStart(4, "0")}`,
            dataHora(venda.createdAt),
            `#${venda.cashRegisterId}`,
            venda.items.map((item) => `${item.productName} (${item.quantity})`).join(" | "),
            venda.items.reduce((total, item) => total + item.quantity, 0),
            venda.payments.map((item) => pagamentos[item.paymentMethod]).join(" + "),
            venda.total.toFixed(2).replace(".", ",")
        ]);
        const csv = `\uFEFF${[cabecalho, ...linhas].map((linha) => linha.map(escaparCsv).join(";")).join("\r\n")}`;
        const arquivo = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(arquivo);
        const link = document.createElement("a");
        link.href = url;
        link.download = `relatorio-vendas-${periodo.toLowerCase()}-${chaveData(new Date())}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }

    return (
        <main className="relatorios-page">
            <header className="relatorios-cabecalho">
                <div className="relatorios-identidade">
                    <span aria-hidden="true"><ChartNoAxesCombined size={29}/></span>
                    <div><small>CENTRAL ANALÍTICA · ZP-04</small><h1>Relatórios</h1><p>Vendas, pagamentos e situação operacional do estoque</p></div>
                </div>
                <div className="relatorios-acoes">
                    <label><CalendarDays size={17}/><span>Período</span><select value={periodo} onChange={(evento) => setPeriodo(evento.target.value)}>{Object.entries(periodos).map(([valor, rotulo]) => <option value={valor} key={valor}>{rotulo}</option>)}</select></label>
                    <button type="button" onClick={exportarCsv} disabled={!relatorio.vendas.length}><Download size={18}/> Exportar CSV</button>
                </div>
            </header>

            <section className="relatorios-faixa-periodo">
                <span><Zap size={15}/> RECORTE ATIVO</span>
                <strong>{periodos[periodo]}</strong>
                <small>{relatorio.vendas.length ? `${dataHora(relatorio.vendas[0].createdAt)} — ${dataHora(relatorio.vendas.at(-1).createdAt)}` : "Nenhuma venda registrada no período"}</small>
            </section>

            <section className="relatorios-indicadores" aria-label="Indicadores do período">
                <article className="receita"><span><CircleDollarSign size={24}/></span><div><small>Faturamento</small><strong>{moeda(relatorio.faturamento)}</strong><p>Receita total no período</p></div></article>
                <article className="vendas"><span><ReceiptText size={24}/></span><div><small>Vendas</small><strong>{relatorio.vendas.length}</strong><p>Operações concluídas</p></div></article>
                <article className="ticket"><span><TrendingUp size={24}/></span><div><small>Ticket médio</small><strong>{moeda(relatorio.ticketMedio)}</strong><p>Valor médio por venda</p></div></article>
                <article className="unidades"><span><ShoppingCart size={24}/></span><div><small>Unidades vendidas</small><strong>{relatorio.unidades}</strong><p>Itens entregues aos clientes</p></div></article>
            </section>

            <section className="relatorios-grade-principal">
                <article className="relatorios-janela evolucao">
                    <header><div><BarChart3 size={19}/><h2>Faturamento por dia</h2></div><span>ÚLTIMOS {relatorio.serieDiaria.length} DIAS COM VENDAS</span></header>
                    {relatorio.serieDiaria.length ? (
                        <div className="relatorios-grafico" aria-label="Gráfico de faturamento diário">
                            {relatorio.serieDiaria.map((item) => (
                                <div className="relatorios-barra-coluna" key={chaveData(item.data)} title={`${dataCurta(item.data)}: ${moeda(item.valor)}`}>
                                    <strong>{moeda(item.valor)}</strong>
                                    <div><span style={{ height: `${Math.max(8, (item.valor / relatorio.maiorValorDiario) * 100)}%` }}/></div>
                                    <small>{dataCurta(item.data)}</small>
                                </div>
                            ))}
                        </div>
                    ) : <div className="relatorios-vazio"><BarChart3 size={34}/><strong>Sem dados para o gráfico</strong><span>As vendas realizadas aparecerão aqui.</span></div>}
                </article>

                <article className="relatorios-janela pagamentos">
                    <header><div><Banknote size={19}/><h2>Formas de pagamento</h2></div><span>DISTRIBUIÇÃO DA RECEITA</span></header>
                    <div className="relatorios-pagamentos-lista">
                        {relatorio.porPagamento.map((item) => (
                            <div key={item.metodo}>
                                <div><span className={`relatorios-pagamento-marca ${pagamentoClasses[item.metodo]}`}>{pagamentos[item.metodo]}</span><strong>{moeda(item.valor)}</strong></div>
                                <div className="relatorios-progresso"><span className={pagamentoClasses[item.metodo]} style={{ width: `${item.percentual}%` }}/></div>
                                <small>{item.percentual.toFixed(1).replace(".", ",")}% · {item.ocorrencias} uso(s)</small>
                            </div>
                        ))}
                    </div>
                </article>
            </section>

            <section className="relatorios-grade-secundaria">
                <article className="relatorios-janela ranking">
                    <header><div><PackageOpen size={19}/><h2>Produtos mais vendidos</h2></div><span>RANKING POR UNIDADES</span></header>
                    <div className="relatorios-tabela-container">
                        <table>
                            <thead><tr><th>Pos.</th><th>Produto</th><th>Unidades</th><th>Receita</th></tr></thead>
                            <tbody>
                                {relatorio.rankingProdutos.map((produto, indice) => <tr key={produto.id}><td><strong>{String(indice + 1).padStart(2, "0")}</strong></td><td><b>{produto.nome}</b><small>{produto.sku}</small></td><td>{produto.quantidade}</td><td>{moeda(produto.receita)}</td></tr>)}
                                {!relatorio.rankingProdutos.length && <tr><td className="relatorios-tabela-vazia" colSpan="4">Nenhum produto vendido neste período.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </article>

                <article className="relatorios-janela estoque">
                    <header><div><Warehouse size={19}/><h2>Vigilância de estoque</h2></div><span>POSIÇÃO ATUAL</span></header>
                    <div className="relatorios-estoque-resumo">
                        <div className="alerta"><AlertTriangle size={22}/><span><strong>{relatorio.alertasEstoque.length}</strong> abaixo do mínimo</span></div>
                        <div className="parado"><RefreshCw size={22}/><span><strong>{relatorio.semMovimentacao.length}</strong> sem movimentação</span></div>
                    </div>
                    <div className="relatorios-estoque-colunas">
                        <section>
                            <h3>REPOSIÇÃO NECESSÁRIA</h3>
                            <ul>
                                {relatorio.alertasEstoque.slice(0, 6).map((produto) => <li key={produto.id}><span><strong>{produto.name}</strong><small>{produto.sku}</small></span><b className={produto.stockQuantity === 0 ? "zerado" : "baixo"}>{produto.stockQuantity}/{produto.minStockQuantity}</b></li>)}
                                {!relatorio.alertasEstoque.length && <li className="sem-registros">Todos os produtos estão acima do mínimo.</li>}
                            </ul>
                        </section>
                        <section>
                            <h3>SEM HISTÓRICO</h3>
                            <ul>
                                {relatorio.semMovimentacao.slice(0, 6).map((produto) => <li key={produto.id}><span><strong>{produto.name}</strong><small>{produto.sku}</small></span><b className="neutro">{produto.stockQuantity} un.</b></li>)}
                                {!relatorio.semMovimentacao.length && <li className="sem-registros">Todos os produtos possuem movimentações.</li>}
                            </ul>
                        </section>
                    </div>
                </article>
            </section>
        </main>
    );
}

export default Relatorios;
