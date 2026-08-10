import "./DetalhesProduto.css";
import {
    AlertTriangle,
    ArrowDownRight,
    ArrowLeft,
    ArrowUpRight,
    Barcode,
    Box,
    CalendarClock,
    CircleDollarSign,
    ClipboardList,
    PackageCheck,
    PackageSearch,
    Pencil,
    ReceiptText,
    ScanBarcode,
    ShoppingCart,
    Tag
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProducts, getSales, getStockMovements } from "../../../data/inventoryStore";
import EditarProdutoModal from "./EditarProdutoModal";

const categorias = {
    ELETRONICOS: "Eletrônicos",
    LIMPEZA: "Limpeza",
    BEBIDAS: "Bebidas",
    ALIMENTOS: "Alimentos",
    OUTROS: "Outros"
};

const pagamentos = {
    PIX: "PIX",
    DEBIT_CARD: "Débito",
    CREDIT_CARD: "Crédito",
    CASH: "Dinheiro"
};

function moeda(valor) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor || 0);
}

function dataHora(valor) {
    return new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short"
    }).format(new Date(valor));
}

function lerDetalhes(produtoId) {
    const produto = getProducts().find((item) => item.id === produtoId) || null;
    const movimentacoes = getStockMovements()
        .filter((item) => item.productId === produtoId)
        .sort((a, b) => new Date(b.movementDate) - new Date(a.movementDate));
    const vendas = getSales()
        .filter((venda) => venda.items.some((item) => item.productId === produtoId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return { produto, movimentacoes, vendas };
}

function DetalhesProduto() {
    const { id } = useParams();
    const produtoId = Number(id);
    const [dados, setDados] = useState(() => lerDetalhes(produtoId));
    const [editando, setEditando] = useState(false);

    useEffect(() => {
        function sincronizarDados() {
            setDados(lerDetalhes(produtoId));
        }

        sincronizarDados();
        window.addEventListener("storage", sincronizarDados);
        window.addEventListener("inventory-manager:change", sincronizarDados);
        return () => {
            window.removeEventListener("storage", sincronizarDados);
            window.removeEventListener("inventory-manager:change", sincronizarDados);
        };
    }, [produtoId]);

    const resumo = useMemo(() => {
        const entradas = dados.movimentacoes
            .filter((item) => item.movementType === "ENTRY")
            .reduce((total, item) => total + item.quantity, 0);
        const saidas = dados.movimentacoes
            .filter((item) => item.movementType === "EXIT")
            .reduce((total, item) => total + item.quantity, 0);
        const unidadesVendidas = dados.vendas.reduce((total, venda) => total + venda.items
            .filter((item) => item.productId === produtoId)
            .reduce((subtotal, item) => subtotal + item.quantity, 0), 0);
        const faturamento = dados.vendas.reduce((total, venda) => total + venda.items
            .filter((item) => item.productId === produtoId)
            .reduce((subtotal, item) => subtotal + item.subTotal, 0), 0);

        return { entradas, saidas, unidadesVendidas, faturamento };
    }, [dados.movimentacoes, dados.vendas, produtoId]);

    if (!dados.produto) {
        return (
            <main className="produto-detalhes-page">
                <section className="produto-nao-encontrado">
                    <PackageSearch size={52} aria-hidden="true"/>
                    <span>ARQUIVO NÃO LOCALIZADO</span>
                    <h1>Produto não encontrado</h1>
                    <p>O registro solicitado não existe ou não está mais disponível no catálogo.</p>
                    <Link to="/produtos"><ArrowLeft size={18}/> Voltar aos produtos</Link>
                </section>
            </main>
        );
    }

    const produto = dados.produto;
    const estoqueZerado = produto.stockQuantity === 0;
    const estoqueBaixo = produto.stockQuantity <= produto.minStockQuantity;
    const diferencaMinimo = produto.stockQuantity - produto.minStockQuantity;
    const proporcaoEstoque = produto.minStockQuantity > 0
        ? Math.min(100, Math.round((produto.stockQuantity / produto.minStockQuantity) * 100))
        : 100;
    const ultimasVendas = dados.vendas.slice(0, 5);

    return (
        <main className="produto-detalhes-page">
            <header className="produto-detalhes-cabecalho">
                <div className="produto-detalhes-identificacao">
                    <span className="produto-detalhes-icone" aria-hidden="true"><PackageSearch size={30}/></span>
                    <div>
                        <span className="produto-detalhes-codigo">FICHA OPERACIONAL · #{String(produto.id).padStart(3, "0")}</span>
                        <h1>Detalhes do produto</h1>
                        <p>Estoque, movimentações e desempenho comercial</p>
                    </div>
                </div>
                <div className="produto-detalhes-acoes">
                    <button className="produto-detalhes-editar" type="button" onClick={() => setEditando(true)}><Pencil size={18}/> Editar produto</button>
                    <Link className="produto-detalhes-voltar" to="/produtos"><ArrowLeft size={18}/> Voltar ao catálogo</Link>
                </div>
            </header>

            <section className="produto-ficha-principal">
                <div className="produto-ficha-marca" aria-hidden="true">
                    <Box size={48} strokeWidth={1.8}/>
                    <span>{String(produto.id).padStart(3, "0")}</span>
                </div>
                <div className="produto-ficha-conteudo">
                    <div className="produto-ficha-titulo">
                        <div>
                            <span className="produto-ficha-setor">UNIDADE DE CATÁLOGO</span>
                            <h2>{produto.name}</h2>
                            <p>{produto.description || "Produto sem descrição cadastrada."}</p>
                        </div>
                        <span className={`produto-ficha-status ${produto.status === "ACTIVE" ? "ativo" : "inativo"}`}>
                            {produto.status === "ACTIVE" ? "ATIVO" : "INATIVO"}
                        </span>
                    </div>
                    <dl className="produto-ficha-dados">
                        <div><dt><Tag size={15}/> SKU</dt><dd>{produto.sku}</dd></div>
                        <div><dt><Barcode size={15}/> GTIN</dt><dd>{produto.gtin || "Não informado"}</dd></div>
                        <div><dt><ClipboardList size={15}/> Categoria</dt><dd>{categorias[produto.category] || produto.category}</dd></div>
                        <div><dt><CircleDollarSign size={15}/> Preço unitário</dt><dd>{moeda(produto.price)}</dd></div>
                    </dl>
                </div>
            </section>

            <section className="produto-estoque-grade" aria-label="Situação do estoque">
                <article className={`produto-estoque-destaque ${estoqueBaixo ? "alerta" : "normal"}`}>
                    <div className="produto-estoque-rotulo">
                        <span>ESTOQUE ATUAL</span>
                        {estoqueBaixo ? <AlertTriangle size={23}/> : <PackageCheck size={23}/>}
                    </div>
                    <strong>{produto.stockQuantity}</strong>
                    <small>unidades disponíveis</small>
                    <div className="produto-estoque-regua" aria-label={`${proporcaoEstoque}% do estoque mínimo`}>
                        <span style={{ width: `${proporcaoEstoque}%` }}/>
                    </div>
                </article>

                <article className="produto-estoque-cartao minimo">
                    <span>ESTOQUE MÍNIMO</span>
                    <strong>{produto.minStockQuantity}</strong>
                    <small>limite operacional</small>
                </article>

                <article className="produto-estoque-cartao balanco">
                    <span>BALANÇO DO LIMITE</span>
                    <strong>{diferencaMinimo > 0 ? "+" : ""}{diferencaMinimo}</strong>
                    <small>{diferencaMinimo >= 0 ? "acima do mínimo" : "abaixo do mínimo"}</small>
                </article>

                <article className={`produto-estoque-cartao situacao ${estoqueBaixo ? "alerta" : "normal"}`}>
                    <span>SITUAÇÃO</span>
                    <strong>{estoqueZerado ? "RUPTURA" : estoqueBaixo ? "REPOR" : "NORMAL"}</strong>
                    <small>{estoqueZerado ? "sem unidades" : estoqueBaixo ? "atenção necessária" : "operação regular"}</small>
                </article>
            </section>

            <section className="produto-indicadores" aria-label="Indicadores do produto">
                <article><ArrowUpRight size={20}/><div><strong>{resumo.entradas}</strong><span>Unidades recebidas</span></div></article>
                <article><ArrowDownRight size={20}/><div><strong>{resumo.saidas}</strong><span>Unidades retiradas</span></div></article>
                <article><ShoppingCart size={20}/><div><strong>{resumo.unidadesVendidas}</strong><span>Unidades vendidas</span></div></article>
                <article><CircleDollarSign size={20}/><div><strong>{moeda(resumo.faturamento)}</strong><span>Receita do produto</span></div></article>
            </section>

            <section className="produto-historico-grid">
                <article className="produto-historico-janela movimentacoes">
                    <header>
                        <div><ScanBarcode size={20}/><div><span>REGISTRO 01</span><h2>Histórico de movimentações</h2></div></div>
                        <strong>{dados.movimentacoes.length} registro(s)</strong>
                    </header>
                    <div className="produto-historico-tabela-container">
                        <table>
                            <thead><tr><th>Data e hora</th><th>Operação</th><th>Quantidade</th><th>Observação</th></tr></thead>
                            <tbody>
                                {dados.movimentacoes.map((movimento) => (
                                    <tr key={movimento.id}>
                                        <td>{dataHora(movimento.movementDate)}</td>
                                        <td><span className={`produto-movimento-tipo ${movimento.movementType === "ENTRY" ? "entrada" : "saida"}`}>{movimento.movementType === "ENTRY" ? "ENTRADA" : "SAÍDA"}</span></td>
                                        <td className={movimento.movementType === "ENTRY" ? "quantidade-entrada" : "quantidade-saida"}>{movimento.movementType === "ENTRY" ? "+" : "−"}{movimento.quantity} un.</td>
                                        <td>{movimento.observation}</td>
                                    </tr>
                                ))}
                                {!dados.movimentacoes.length && <tr><td className="produto-historico-vazio" colSpan="4">Nenhuma movimentação registrada para este produto.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                    <footer><Link to="/movimentacoes">Abrir central de movimentações <ArrowUpRight size={16}/></Link></footer>
                </article>

                <article className="produto-historico-janela vendas">
                    <header>
                        <div><ReceiptText size={20}/><div><span>REGISTRO 02</span><h2>Últimas vendas</h2></div></div>
                        <strong>{dados.vendas.length} venda(s)</strong>
                    </header>
                    <div className="produto-historico-tabela-container">
                        <table>
                            <thead><tr><th>Venda</th><th>Data</th><th>Qtd.</th><th>Subtotal</th><th>Pagamento</th></tr></thead>
                            <tbody>
                                {ultimasVendas.map((venda) => {
                                    const itensProduto = venda.items.filter((item) => item.productId === produtoId);
                                    const quantidade = itensProduto.reduce((total, item) => total + item.quantity, 0);
                                    const subtotal = itensProduto.reduce((total, item) => total + item.subTotal, 0);
                                    return (
                                        <tr key={venda.id}>
                                            <td><strong>#{String(venda.id).padStart(4, "0")}</strong></td>
                                            <td>{dataHora(venda.createdAt)}</td>
                                            <td>{quantidade} un.</td>
                                            <td className="produto-venda-total">{moeda(subtotal)}</td>
                                            <td><div className="produto-venda-pagamentos">{venda.payments.map((pagamento) => <span key={pagamento.paymentMethod}>{pagamentos[pagamento.paymentMethod] || pagamento.paymentMethod}</span>)}</div></td>
                                        </tr>
                                    );
                                })}
                                {!ultimasVendas.length && <tr><td className="produto-historico-vazio" colSpan="5">Este produto ainda não aparece em nenhuma venda.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                    <footer><Link to="/vendas">Abrir histórico de vendas <ArrowUpRight size={16}/></Link></footer>
                </article>
            </section>

            <aside className="produto-detalhes-rodape">
                <CalendarClock size={18}/>
                <p><strong>Leitura operacional:</strong> os valores refletem os registros armazenados neste ambiente demonstrativo.</p>
                <span>CONTROLE · ESTOQUE · OPERAÇÃO</span>
            </aside>

            {editando && (
                <EditarProdutoModal
                    key={produto.id}
                    produto={produto}
                    aoFechar={() => setEditando(false)}
                    aoSalvar={() => {
                        setDados(lerDetalhes(produtoId));
                        setEditando(false);
                    }}
                />
            )}
        </main>
    );
}

export default DetalhesProduto;
