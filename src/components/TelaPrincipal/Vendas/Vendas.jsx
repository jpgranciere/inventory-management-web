import "./Vendas.css";
import {
    ArrowUpDown,
    BadgeDollarSign,
    Banknote,
    CalendarClock,
    CalendarRange,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    CreditCard,
    Download,
    Eye,
    Filter,
    Hash,
    Package,
    Printer,
    ReceiptText,
    RefreshCw,
    Search,
    ShoppingBag,
    ShoppingCart,
    X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getSales } from "../../../data/inventoryStore";

const pagamentos = {
    PIX: "PIX",
    DEBIT_CARD: "Débito",
    CREDIT_CARD: "Crédito",
    CASH: "Dinheiro"
};

function moeda(valor = 0) {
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

function quantidadeItens(venda) {
    return venda.items.reduce((soma, item) => soma + item.quantity, 0);
}

function codigoVenda(venda) {
    return String(venda.id).slice(-6).padStart(4, "0");
}

function resumoProdutos(venda) {
    const nomes = venda.items.slice(0, 2).map((item) => item.productName);
    return `${nomes.join(", ")}${venda.items.length > 2 ? ` +${venda.items.length - 2}` : ""}`;
}

function escaparCsv(valor) {
    const texto = String(valor ?? "");
    return `"${texto.replaceAll('"', '""')}"`;
}

function BadgesPagamento({ venda }) {
    return (
        <div className="vendas-operacional-pagamentos">
            {venda.payments.map((item) => (
                <span className={item.paymentMethod.toLowerCase()} key={item.paymentMethod}>
                    {pagamentos[item.paymentMethod]}
                </span>
            ))}
        </div>
    );
}

function Vendas() {
    const [parametros, setParametros] = useSearchParams();
    const [vendas, setVendas] = useState(getSales);
    const [busca, setBusca] = useState("");
    const [pagamento, setPagamento] = useState("TODOS");
    const [periodo, setPeriodo] = useState("TODOS");
    const [dataInicial, setDataInicial] = useState("");
    const [dataFinal, setDataFinal] = useState("");
    const [caixaSelecionado, setCaixaSelecionado] = useState("TODOS");
    const [ordenacao, setOrdenacao] = useState("RECENTES");
    const [pagina, setPagina] = useState(1);
    const [itensPorPagina, setItensPorPagina] = useState(10);
    const [detalhe, setDetalhe] = useState(null);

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

    const vendaSolicitada = parametros.get("venda");

    useEffect(() => {
        if (!vendaSolicitada) return;
        const venda = vendas.find((item) => item.id === Number(vendaSolicitada));
        if (venda) setDetalhe(venda);
    }, [vendaSolicitada, vendas]);

    const caixas = useMemo(() => [...new Set(vendas.map((venda) => venda.cashRegisterId))].sort((a, b) => b - a), [vendas]);

    const vendasFiltradas = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR").replace("#", "");
        const agora = new Date();
        const inicioHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());

        const filtradas = vendas.filter((venda) => {
            const correspondeBusca = !termo
                || String(venda.id).includes(termo)
                || String(venda.cashRegisterId).includes(termo)
                || venda.items.some((item) => item.productName.toLocaleLowerCase("pt-BR").includes(termo)
                    || String(item.sku || "").toLocaleLowerCase("pt-BR").includes(termo));
            const correspondePagamento = pagamento === "TODOS"
                || venda.payments.some((item) => item.paymentMethod === pagamento);
            const correspondeCaixa = caixaSelecionado === "TODOS"
                || String(venda.cashRegisterId) === caixaSelecionado;
            const dataVenda = new Date(venda.createdAt);
            let correspondePeriodo = true;

            if (periodo === "HOJE") correspondePeriodo = dataVenda >= inicioHoje;
            if (periodo === "7_DIAS") correspondePeriodo = dataVenda >= new Date(inicioHoje.getTime() - 6 * 86400000);
            if (periodo === "30_DIAS") correspondePeriodo = dataVenda >= new Date(inicioHoje.getTime() - 29 * 86400000);
            if (periodo === "PERSONALIZADO") {
                const inicio = dataInicial ? new Date(`${dataInicial}T00:00:00`) : null;
                const fim = dataFinal ? new Date(`${dataFinal}T23:59:59.999`) : null;
                correspondePeriodo = (!inicio || dataVenda >= inicio) && (!fim || dataVenda <= fim);
            }

            return correspondeBusca && correspondePagamento && correspondeCaixa && correspondePeriodo;
        });

        return filtradas.sort((a, b) => {
            if (ordenacao === "ANTIGAS") return new Date(a.createdAt) - new Date(b.createdAt);
            if (ordenacao === "MAIOR_TOTAL") return b.total - a.total;
            if (ordenacao === "MENOR_TOTAL") return a.total - b.total;
            if (ordenacao === "MAIS_ITENS") return quantidadeItens(b) - quantidadeItens(a);
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
    }, [busca, caixaSelecionado, dataFinal, dataInicial, ordenacao, pagamento, periodo, vendas]);

    const resumo = useMemo(() => {
        const faturamento = vendasFiltradas.reduce((soma, venda) => soma + venda.total, 0);
        const itens = vendasFiltradas.reduce((soma, venda) => soma + quantidadeItens(venda), 0);
        return {
            quantidade: vendasFiltradas.length,
            faturamento,
            ticket: vendasFiltradas.length ? faturamento / vendasFiltradas.length : 0,
            itens
        };
    }, [vendasFiltradas]);

    const filtrosAtivos = [
        Boolean(busca.trim()),
        pagamento !== "TODOS",
        periodo !== "TODOS",
        caixaSelecionado !== "TODOS"
    ].filter(Boolean).length;
    const totalPaginas = Math.max(1, Math.ceil(vendasFiltradas.length / itensPorPagina));
    const paginaAtual = Math.min(pagina, totalPaginas);
    const vendasDaPagina = vendasFiltradas.slice((paginaAtual - 1) * itensPorPagina, paginaAtual * itensPorPagina);

    function atualizarFiltro(setter, valor) {
        setter(valor);
        setPagina(1);
    }

    function limparFiltros() {
        setBusca("");
        setPagamento("TODOS");
        setPeriodo("TODOS");
        setDataInicial("");
        setDataFinal("");
        setCaixaSelecionado("TODOS");
        setOrdenacao("RECENTES");
        setPagina(1);
    }

    function abrirDetalhe(venda) {
        setDetalhe(venda);
        setParametros({ venda: String(venda.id) }, { replace: true });
    }

    function fecharDetalhe() {
        setDetalhe(null);
        if (vendaSolicitada) setParametros({}, { replace: true });
    }

    function imprimirVenda(venda) {
        abrirDetalhe(venda);
        requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
    }

    function exportarCsv() {
        const cabecalho = ["Venda", "Data e hora", "Caixa", "Produtos", "Unidades", "Pagamentos", "Recebido", "Troco", "Total"];
        const linhas = vendasFiltradas.map((venda) => [
            `#${codigoVenda(venda)}`,
            dataHora(venda.createdAt),
            `#${venda.cashRegisterId}`,
            venda.items.map((item) => `${item.productName} (${item.sku}) x${item.quantity}`).join(" | "),
            quantidadeItens(venda),
            venda.payments.map((item) => pagamentos[item.paymentMethod]).join(" + "),
            totalRecebido(venda).toFixed(2).replace(".", ","),
            trocoTotal(venda).toFixed(2).replace(".", ","),
            venda.total.toFixed(2).replace(".", ",")
        ]);
        const conteudo = [cabecalho, ...linhas].map((linha) => linha.map(escaparCsv).join(";")).join("\n");
        const endereco = URL.createObjectURL(new Blob([`\ufeff${conteudo}`], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = endereco;
        link.download = `vendas-filtradas-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(endereco);
    }

    return (
        <main className="vendas-operacional-page">
            <header className="vendas-operacional-cabecalho">
                <div className="vendas-operacional-identidade">
                    <span><ClipboardList size={29}/></span>
                    <div><small>ARQUIVO COMERCIAL · SETOR 03</small><h1>Histórico de vendas</h1><p>Consulte, filtre e confira todas as operações registradas.</p></div>
                </div>
                <div className="vendas-operacional-cabecalho-acoes">
                    <button type="button" onClick={exportarCsv} disabled={!vendasFiltradas.length}><Download size={18}/> Exportar CSV</button>
                    <Link to="/pdv"><ShoppingCart size={18}/> Abrir PDV</Link>
                </div>
            </header>

            <section className="vendas-operacional-indicadores" aria-label="Resumo das vendas filtradas">
                <article><span><ReceiptText size={22}/></span><div><small>VENDAS FILTRADAS</small><strong>{resumo.quantidade}</strong><p>Operações encontradas</p></div></article>
                <article><span><BadgeDollarSign size={22}/></span><div><small>FATURAMENTO</small><strong>{moeda(resumo.faturamento)}</strong><p>Total do período</p></div></article>
                <article><span><Banknote size={22}/></span><div><small>TICKET MÉDIO</small><strong>{moeda(resumo.ticket)}</strong><p>Média por venda</p></div></article>
                <article><span><ShoppingBag size={22}/></span><div><small>ITENS VENDIDOS</small><strong>{resumo.itens}</strong><p>Unidades no resultado</p></div></article>
            </section>

            <section className="vendas-operacional-janela vendas-operacional-filtros">
                <header><div><Filter size={19}/><span><small>CONSULTA DO ARQUIVO</small><h2>Filtros e ordenação</h2></span></div><strong>{filtrosAtivos} ATIVO(S)</strong></header>
                <div className="vendas-operacional-filtros-grade">
                    <label className="busca"><span>Pesquisar</span><div><Search size={17}/><input value={busca} onChange={(evento) => atualizarFiltro(setBusca, evento.target.value)} placeholder="Venda, produto, SKU ou caixa..."/></div></label>
                    <label><span>Período</span><select value={periodo} onChange={(evento) => atualizarFiltro(setPeriodo, evento.target.value)}><option value="TODOS">Todo o período</option><option value="HOJE">Hoje</option><option value="7_DIAS">Últimos 7 dias</option><option value="30_DIAS">Últimos 30 dias</option><option value="PERSONALIZADO">Personalizado</option></select></label>
                    <label><span>Caixa</span><select value={caixaSelecionado} onChange={(evento) => atualizarFiltro(setCaixaSelecionado, evento.target.value)}><option value="TODOS">Todos os caixas</option>{caixas.map((numero) => <option key={numero} value={numero}>Caixa #{numero}</option>)}</select></label>
                    <label><span>Pagamento</span><select value={pagamento} onChange={(evento) => atualizarFiltro(setPagamento, evento.target.value)}><option value="TODOS">Todos</option>{Object.entries(pagamentos).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}</select></label>
                    <label><span>Ordenar por</span><div className="vendas-operacional-select-icone"><ArrowUpDown size={16}/><select value={ordenacao} onChange={(evento) => atualizarFiltro(setOrdenacao, evento.target.value)}><option value="RECENTES">Mais recentes</option><option value="ANTIGAS">Mais antigas</option><option value="MAIOR_TOTAL">Maior valor</option><option value="MENOR_TOTAL">Menor valor</option><option value="MAIS_ITENS">Mais itens</option></select></div></label>
                    {periodo === "PERSONALIZADO" && <label><span>Data inicial</span><div className="vendas-operacional-data"><CalendarRange size={16}/><input type="date" value={dataInicial} max={dataFinal || undefined} onChange={(evento) => atualizarFiltro(setDataInicial, evento.target.value)}/></div></label>}
                    {periodo === "PERSONALIZADO" && <label><span>Data final</span><div className="vendas-operacional-data"><CalendarRange size={16}/><input type="date" value={dataFinal} min={dataInicial || undefined} onChange={(evento) => atualizarFiltro(setDataFinal, evento.target.value)}/></div></label>}
                    <button className="vendas-operacional-limpar" type="button" onClick={limparFiltros}><RefreshCw size={17}/> Limpar filtros</button>
                </div>
            </section>

            <section className="vendas-operacional-janela vendas-operacional-listagem">
                <header><div><ReceiptText size={19}/><span><small>REGISTRO CRONOLÓGICO</small><h2>Vendas encontradas</h2></span></div><strong>{vendasFiltradas.length} REGISTRO(S)</strong></header>
                <div className="vendas-operacional-tabela-wrap">
                    <table>
                        <thead><tr><th>Venda / caixa</th><th>Data e hora</th><th>Produtos</th><th>Itens</th><th>Pagamento</th><th>Total</th><th>Ações</th></tr></thead>
                        <tbody>
                            {vendasDaPagina.map((venda) => (
                                <tr key={venda.id}>
                                    <td><strong>#{codigoVenda(venda)}</strong><small>Caixa #{venda.cashRegisterId}</small></td>
                                    <td><strong>{dataHora(venda.createdAt)}</strong></td>
                                    <td className="produtos"><strong>{resumoProdutos(venda)}</strong><small>{venda.items.length} produto(s) diferente(s)</small></td>
                                    <td><strong>{quantidadeItens(venda)}</strong><small>unidades</small></td>
                                    <td><BadgesPagamento venda={venda}/></td>
                                    <td className="total">{moeda(venda.total)}</td>
                                    <td><div className="vendas-operacional-acoes"><button type="button" onClick={() => abrirDetalhe(venda)} aria-label={`Ver detalhes da venda ${codigoVenda(venda)}`} title="Ver detalhes"><Eye size={17}/></button><button type="button" onClick={() => imprimirVenda(venda)} aria-label={`Imprimir venda ${codigoVenda(venda)}`} title="Imprimir comprovante"><Printer size={17}/></button></div></td>
                                </tr>
                            ))}
                            {!vendasDaPagina.length && <tr><td className="vendas-operacional-vazio" colSpan="7"><ReceiptText size={31}/><strong>Nenhuma venda encontrada</strong><span>Ajuste os filtros ou registre uma nova venda no PDV.</span></td></tr>}
                        </tbody>
                    </table>
                </div>

                <div className="vendas-operacional-cartoes">
                    {vendasDaPagina.map((venda) => (
                        <article key={`cartao-${venda.id}`}>
                            <header><div><span>VENDA</span><strong>#{codigoVenda(venda)}</strong></div><b>{moeda(venda.total)}</b></header>
                            <div className="vendas-operacional-cartao-corpo">
                                <p><CalendarClock size={16}/><span><small>DATA E HORA</small><strong>{dataHora(venda.createdAt)}</strong></span></p>
                                <p><Hash size={16}/><span><small>CAIXA</small><strong>#{venda.cashRegisterId}</strong></span></p>
                                <p className="produtos"><Package size={16}/><span><small>PRODUTOS</small><strong>{resumoProdutos(venda)}</strong></span></p>
                                <p><ShoppingBag size={16}/><span><small>ITENS</small><strong>{quantidadeItens(venda)} unidade(s)</strong></span></p>
                                <BadgesPagamento venda={venda}/>
                            </div>
                            <footer><button type="button" onClick={() => abrirDetalhe(venda)}><Eye size={17}/> Detalhes</button><button type="button" onClick={() => imprimirVenda(venda)}><Printer size={17}/> Imprimir</button></footer>
                        </article>
                    ))}
                    {!vendasDaPagina.length && <div className="vendas-operacional-cartoes-vazio"><ReceiptText size={31}/><strong>Nenhuma venda encontrada</strong></div>}
                </div>

                <footer className="vendas-operacional-paginacao">
                    <label><span>Exibir</span><select value={itensPorPagina} onChange={(evento) => { setItensPorPagina(Number(evento.target.value)); setPagina(1); }}><option value="10">10</option><option value="25">25</option><option value="50">50</option></select><span>por página</span></label>
                    <span>Mostrando {vendasDaPagina.length} de {vendasFiltradas.length}</span>
                    <div><button type="button" aria-label="Página anterior" disabled={paginaAtual === 1} onClick={() => setPagina((valor) => Math.max(1, valor - 1))}><ChevronLeft size={18}/></button><strong>Página {paginaAtual} de {totalPaginas}</strong><button type="button" aria-label="Próxima página" disabled={paginaAtual === totalPaginas} onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))}><ChevronRight size={18}/></button></div>
                </footer>
            </section>

            {detalhe && (
                <div className="vendas-operacional-modal-fundo" onMouseDown={(evento) => evento.target === evento.currentTarget && fecharDetalhe()}>
                    <section className="vendas-operacional-modal" role="dialog" aria-modal="true" aria-labelledby="venda-detalhe-titulo">
                        <header><div><ReceiptText size={20}/><span><small>REGISTRO DA OPERAÇÃO</small><strong id="venda-detalhe-titulo">Venda #{codigoVenda(detalhe)}</strong></span></div><button type="button" onClick={fecharDetalhe} aria-label="Fechar"><X size={18}/></button></header>
                        <div className="vendas-operacional-modal-conteudo">
                            <div className="vendas-operacional-detalhe-destaque"><span><ReceiptText size={28}/></span><div><small>TOTAL DA VENDA</small><strong>{moeda(detalhe.total)}</strong></div><BadgesPagamento venda={detalhe}/></div>
                            <dl className="vendas-operacional-detalhe-grade">
                                <div><dt><CalendarClock size={16}/> Data e hora</dt><dd>{dataHora(detalhe.createdAt)}</dd></div>
                                <div><dt><Banknote size={16}/> Caixa vinculado</dt><dd>Caixa #{detalhe.cashRegisterId}</dd></div>
                                <div><dt><CreditCard size={16}/> Pagamento</dt><dd>{detalhe.payments.length} forma(s)</dd></div>
                                <div><dt><Package size={16}/> Itens vendidos</dt><dd>{quantidadeItens(detalhe)} unidade(s)</dd></div>
                            </dl>
                            <div className="vendas-operacional-itens-detalhe"><table><thead><tr><th>Produto</th><th>SKU</th><th>Qtd.</th><th>Unitário</th><th>Subtotal</th></tr></thead><tbody>{detalhe.items.map((item, indice) => <tr key={`${item.productName}-${indice}`}><td>{item.productName}</td><td>{item.sku}</td><td>{item.quantity}</td><td>{moeda(item.unitPrice)}</td><td><strong>{moeda(item.subTotal)}</strong></td></tr>)}</tbody></table></div>
                            <div className="vendas-operacional-pagamentos-detalhe"><h3>Composição do pagamento</h3>{detalhe.payments.map((item) => <div key={item.paymentMethod}><span className={`metodo ${item.paymentMethod.toLowerCase()}`}>{pagamentos[item.paymentMethod]}</span><p><small>Destinado</small><strong>{moeda(item.amount)}</strong></p><p><small>Recebido</small><strong>{moeda(item.amountReceived)}</strong></p><p><small>Troco</small><strong>{moeda(item.changeAmount)}</strong></p></div>)}</div>
                            <div className="vendas-operacional-detalhe-totais"><p><span>Total</span><strong>{moeda(detalhe.total)}</strong></p><p><span>Valor recebido</span><strong>{moeda(totalRecebido(detalhe))}</strong></p><p><span>Troco</span><strong>{moeda(trocoTotal(detalhe))}</strong></p></div>

                            <section className="vendas-operacional-cupom" aria-label={`Comprovante da venda ${codigoVenda(detalhe)}`}>
                                <header><strong>ZAPAS</strong><span>CONTROLE DE ESTOQUE E VENDAS</span><b>COMPROVANTE NÃO FISCAL</b></header>
                                <dl><div><dt>VENDA</dt><dd>#{codigoVenda(detalhe)}</dd></div><div><dt>CAIXA</dt><dd>#{detalhe.cashRegisterId}</dd></div><div><dt>EMISSÃO</dt><dd>{dataHora(detalhe.createdAt)}</dd></div></dl>
                                <div className="itens"><div className="cabecalho"><span>ITEM</span><span>VALOR</span></div>{detalhe.items.map((item, indice) => <article key={`${item.productName}-cupom-${indice}`}><strong>{item.productName}</strong><div><span>{item.quantity} × {moeda(item.unitPrice)}</span><b>{moeda(item.subTotal)}</b></div></article>)}</div>
                                <div className="pagamentos">{detalhe.payments.map((item) => <p key={`${item.paymentMethod}-cupom`}><span>{pagamentos[item.paymentMethod]}</span><strong>{moeda(item.amount)}</strong></p>)}</div>
                                <div className="totais"><p><span>TOTAL</span><strong>{moeda(detalhe.total)}</strong></p><p><span>RECEBIDO</span><strong>{moeda(totalRecebido(detalhe))}</strong></p><p><span>TROCO</span><strong>{moeda(trocoTotal(detalhe))}</strong></p></div>
                                <footer><span>DOCUMENTO SEM VALOR FISCAL</span><strong>OBRIGADO PELA PREFERÊNCIA</strong></footer>
                            </section>

                            <div className="vendas-operacional-modal-acoes"><button type="button" onClick={fecharDetalhe}>Fechar</button><button className="imprimir" type="button" onClick={() => window.print()}><Printer size={17}/> Imprimir comprovante</button></div>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Vendas;
