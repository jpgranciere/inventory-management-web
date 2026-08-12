import "./Produtos.css";
import {
    AlertTriangle,
    ArrowDownToLine,
    ArrowUpFromLine,
    ChevronLeft,
    ChevronRight,
    Copy,
    Eye,
    MoreHorizontal,
    PackageCheck,
    PackageMinus,
    PackageOpen,
    Pencil,
    Plus,
    Power,
    RefreshCw,
    Search,
    X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getProducts, toggleProductStatus } from "../../../data/inventoryStore";
import EditarProdutoModal from "./EditarProdutoModal";

const categorias = [
    { valor: "ELETRONICOS", rotulo: "Eletrônicos" },
    { valor: "LIMPEZA", rotulo: "Limpeza" },
    { valor: "BEBIDAS", rotulo: "Bebidas" },
    { valor: "ALIMENTOS", rotulo: "Alimentos" },
    { valor: "OUTROS", rotulo: "Outros" }
];

const situacoesEstoque = {
    SEM_ESTOQUE: { rotulo: "SEM ESTOQUE", classe: "sem-estoque" },
    CRITICO: { rotulo: "CRÍTICO", classe: "critico" },
    BAIXO: { rotulo: "BAIXO", classe: "baixo" },
    NORMAL: { rotulo: "NORMAL", classe: "normal" }
};

function formatarMoeda(valor) {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL"
    }).format(valor);
}

function rotuloCategoria(categoria) {
    return categorias.find((item) => item.valor === categoria)?.rotulo ?? categoria;
}

function classificarEstoque(produto) {
    const atual = Number(produto.stockQuantity) || 0;
    const minimo = Math.max(0, Number(produto.minStockQuantity) || 0);

    if (atual <= 0) return "SEM_ESTOQUE";
    if (minimo > 0 && atual <= Math.ceil(minimo / 2)) return "CRITICO";
    if (atual <= minimo) return "BAIXO";
    return "NORMAL";
}

function Produtos() {
    const navigate = useNavigate();
    const [parametros] = useSearchParams();
    const [produtos, setProdutos] = useState(getProducts);
    const [busca, setBusca] = useState("");
    const [categoria, setCategoria] = useState("TODAS");
    const [status, setStatus] = useState("TODOS");
    const [estoque, setEstoque] = useState("TODOS");
    const [pagina, setPagina] = useState(1);
    const [produtoEditando, setProdutoEditando] = useState(null);
    const [produtoGerenciando, setProdutoGerenciando] = useState(null);
    const [confirmacao, setConfirmacao] = useState(null);
    const [codigoCopiado, setCodigoCopiado] = useState(null);
    const itensPorPagina = 10;

    useEffect(() => {
        function sincronizarProdutos() {
            setProdutos(getProducts());
        }

        window.addEventListener("storage", sincronizarProdutos);
        window.addEventListener("inventory-manager:change", sincronizarProdutos);
        return () => {
            window.removeEventListener("storage", sincronizarProdutos);
            window.removeEventListener("inventory-manager:change", sincronizarProdutos);
        };
    }, []);

    useEffect(() => {
        const filtroSolicitado = parametros.get("estoque");
        if (!["ALERTA", "ATENCAO", "SEM_ESTOQUE", "CRITICO", "BAIXO", "NORMAL"].includes(filtroSolicitado)) return;
        setEstoque(filtroSolicitado);
        setPagina(1);
    }, [parametros]);

    const produtosFiltrados = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR");

        return produtos.filter((produto) => {
            const situacao = classificarEstoque(produto);
            const correspondeBusca = !termo || [produto.name, produto.sku, produto.gtin, produto.description]
                .filter(Boolean)
                .some((campo) => campo.toLocaleLowerCase("pt-BR").includes(termo));
            const correspondeCategoria = categoria === "TODAS" || produto.category === categoria;
            const correspondeStatus = status === "TODOS" || produto.status === status;
            const correspondeEstoque = estoque === "TODOS"
                || situacao === estoque
                || (estoque === "ALERTA" && ["SEM_ESTOQUE", "CRITICO", "BAIXO"].includes(situacao))
                || (estoque === "ATENCAO" && ["CRITICO", "BAIXO"].includes(situacao));

            return correspondeBusca && correspondeCategoria && correspondeStatus && correspondeEstoque;
        });
    }, [busca, categoria, estoque, produtos, status]);

    const totalPaginas = Math.max(1, Math.ceil(produtosFiltrados.length / itensPorPagina));
    const paginaAtual = Math.min(pagina, totalPaginas);
    const produtosDaPagina = produtosFiltrados.slice(
        (paginaAtual - 1) * itensPorPagina,
        paginaAtual * itensPorPagina
    );

    const resumo = useMemo(() => ({
        total: produtos.length,
        ativos: produtos.filter((produto) => produto.status === "ACTIVE").length,
        estoqueBaixo: produtos.filter((produto) => ["CRITICO", "BAIXO"].includes(classificarEstoque(produto))).length,
        semEstoque: produtos.filter((produto) => classificarEstoque(produto) === "SEM_ESTOQUE").length
    }), [produtos]);

    function atualizarFiltro(setter, valor) {
        setter(valor);
        setPagina(1);
    }

    function aplicarFiltroRapido(tipo) {
        setBusca("");
        setCategoria("TODAS");
        setStatus(tipo === "ATIVOS" ? "ACTIVE" : "TODOS");
        setEstoque(tipo === "ATENCAO" || tipo === "SEM_ESTOQUE" ? tipo : "TODOS");
        setPagina(1);
    }

    function abrirEdicao(produto) {
        setProdutoEditando(produto);
    }

    function fecharModal() {
        setProdutoEditando(null);
    }

    function concluirEdicao() {
        setProdutos(getProducts());
        setProdutoEditando(null);
        setPagina(1);
    }

    function alternarStatus() {
        setProdutos(toggleProductStatus(confirmacao.id));
        setConfirmacao(null);
    }

    function limparFiltros() {
        setBusca("");
        setCategoria("TODAS");
        setStatus("TODOS");
        setEstoque("TODOS");
        setPagina(1);
    }

    function abrirMovimentacao(produto, tipo) {
        navigate(`/movimentacoes?tipo=${tipo}&produto=${produto.id}`);
    }

    function editarProdutoGerenciado() {
        const produto = produtoGerenciando;
        setProdutoGerenciando(null);
        abrirEdicao(produto);
    }

    function alterarStatusProdutoGerenciado() {
        setConfirmacao(produtoGerenciando);
        setProdutoGerenciando(null);
    }

    async function copiarCodigoBarras(produto) {
        if (!produto.gtin) return;

        try {
            const codigo = String(produto.gtin);
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(codigo);
            } else {
                const campo = document.createElement("textarea");
                campo.value = codigo;
                campo.style.position = "fixed";
                campo.style.opacity = "0";
                document.body.appendChild(campo);
                campo.select();
                document.execCommand("copy");
                campo.remove();
            }
            setCodigoCopiado(produto.id);
            window.setTimeout(() => setCodigoCopiado((id) => id === produto.id ? null : id), 1600);
        } catch {
            setCodigoCopiado(null);
        }
    }

    return (
        <main className="produtos-page">
            <header className="produtos-cabecalho">
                <div>
                    <span className="produtos-cabecalho-icone" aria-hidden="true"><PackageOpen size={27} strokeWidth={2.3}/></span>
                    <div>
                        <h1>Produtos</h1>
                        <p>Cadastro e consulta do catálogo de produtos</p>
                    </div>
                </div>
                <button className="win98-button produtos-novo" type="button" onClick={() => navigate("/produtos/novo")}>
                    <Plus size={18} strokeWidth={3}/>
                    Novo produto
                </button>
            </header>

            <section className="produtos-resumo" aria-label="Filtros rápidos de produtos">
                <button
                    className={status === "TODOS" && estoque === "TODOS" ? "selecionado" : ""}
                    type="button"
                    onClick={() => aplicarFiltroRapido("TODOS")}
                    aria-pressed={status === "TODOS" && estoque === "TODOS"}
                >
                    <span className="resumo-icone azul" aria-hidden="true"><PackageOpen size={25} strokeWidth={2.4}/></span>
                    <p><strong>{resumo.total}</strong><span>Produtos cadastrados</span><small>Mostrar todos</small></p>
                </button>
                <button
                    className={status === "ACTIVE" && estoque === "TODOS" ? "selecionado" : ""}
                    type="button"
                    onClick={() => aplicarFiltroRapido("ATIVOS")}
                    aria-pressed={status === "ACTIVE" && estoque === "TODOS"}
                >
                    <span className="resumo-icone verde" aria-hidden="true"><PackageCheck size={25} strokeWidth={2.4}/></span>
                    <p><strong>{resumo.ativos}</strong><span>Produtos ativos</span><small>Filtrar ativos</small></p>
                </button>
                <button
                    className={estoque === "ATENCAO" ? "selecionado" : ""}
                    type="button"
                    onClick={() => aplicarFiltroRapido("ATENCAO")}
                    aria-pressed={estoque === "ATENCAO"}
                >
                    <span className="resumo-icone amarelo" aria-hidden="true"><AlertTriangle size={25} strokeWidth={2.4}/></span>
                    <p><strong>{resumo.estoqueBaixo}</strong><span>Estoque em atenção</span><small>Crítico ou baixo</small></p>
                </button>
                <button
                    className={estoque === "SEM_ESTOQUE" ? "selecionado" : ""}
                    type="button"
                    onClick={() => aplicarFiltroRapido("SEM_ESTOQUE")}
                    aria-pressed={estoque === "SEM_ESTOQUE"}
                >
                    <span className="resumo-icone vermelho" aria-hidden="true"><PackageMinus size={25} strokeWidth={2.4}/></span>
                    <p><strong>{resumo.semEstoque}</strong><span>Sem estoque</span><small>Exige reposição</small></p>
                </button>
            </section>

            <section className="produtos-janela">
                <div className="produtos-lista-titulo">
                    <strong>Lista de produtos</strong>
                    <span>{produtosFiltrados.length} REGISTRO(S)</span>
                </div>

                <div className="produtos-filtros">
                    <label className="campo-busca">
                        <span>Pesquisar</span>
                        <div>
                            <Search size={17}/>
                            <input
                                type="search"
                                value={busca}
                                onChange={(evento) => atualizarFiltro(setBusca, evento.target.value)}
                                placeholder="Nome, SKU, código de barras..."
                            />
                        </div>
                    </label>

                    <label>
                        <span>Categoria</span>
                        <select value={categoria} onChange={(evento) => atualizarFiltro(setCategoria, evento.target.value)}>
                            <option value="TODAS">Todas as categorias</option>
                            {categorias.map((item) => <option key={item.valor} value={item.valor}>{item.rotulo}</option>)}
                        </select>
                    </label>

                    <label>
                        <span>Status</span>
                        <select value={status} onChange={(evento) => atualizarFiltro(setStatus, evento.target.value)}>
                            <option value="TODOS">Todos</option>
                            <option value="ACTIVE">Ativos</option>
                            <option value="INACTIVE">Inativos</option>
                        </select>
                    </label>

                    <label>
                        <span>Estoque</span>
                        <select value={estoque} onChange={(evento) => atualizarFiltro(setEstoque, evento.target.value)}>
                            <option value="TODOS">Todas as situações</option>
                            <option value="ALERTA">Todos os alertas</option>
                            <option value="ATENCAO">Crítico ou baixo</option>
                            <option value="SEM_ESTOQUE">Sem estoque</option>
                            <option value="CRITICO">Crítico</option>
                            <option value="BAIXO">Baixo</option>
                            <option value="NORMAL">Normal</option>
                        </select>
                    </label>

                    <button className="win98-button limpar-filtros" type="button" onClick={limparFiltros}>
                        <RefreshCw size={16}/>
                        Limpar
                    </button>
                </div>

                <div className="produtos-tabela-container">
                    <table className="produtos-tabela">
                        <thead>
                            <tr>
                                <th>Produto</th>
                                <th>Cód. de barras</th>
                                <th>Categoria</th>
                                <th>Preço</th>
                                <th>Estoque</th>
                                <th>Status</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {produtosDaPagina.map((produto) => {
                                const situacao = situacoesEstoque[classificarEstoque(produto)];
                                return (
                                    <tr key={produto.id} className={produto.status === "INACTIVE" ? "produto-inativo" : ""}>
                                        <td className="produto-nome">
                                            <Link className="produto-link" to={`/produtos/${produto.id}`}>
                                                <small>#{String(produto.id).padStart(3, "0")} · {produto.sku}</small>
                                                <strong>{produto.name}</strong>
                                                <span>{produto.description}</span>
                                            </Link>
                                        </td>
                                        <td className="produto-gtin">
                                            <div className="produto-gtin-linha">
                                                <code title={produto.gtin || "Não informado"}>{produto.gtin || "—"}</code>
                                                <button className={codigoCopiado === produto.id ? "copiado" : ""} type="button" disabled={!produto.gtin} onClick={() => copiarCodigoBarras(produto)} title={codigoCopiado === produto.id ? "Código copiado" : "Copiar código de barras"} aria-label={`Copiar código de barras de ${produto.name}`}><Copy size={14}/></button>
                                            </div>
                                        </td>
                                        <td>{rotuloCategoria(produto.category)}</td>
                                        <td className="produto-preco">{formatarMoeda(produto.price)}</td>
                                        <td>
                                            <span className={`estoque-badge ${situacao.classe}`}>
                                                {situacao.classe !== "normal" && <AlertTriangle size={13}/>} {situacao.rotulo}
                                            </span>
                                            <small>{produto.stockQuantity} un. · Mín. {produto.minStockQuantity}</small>
                                        </td>
                                        <td>
                                            <span className={`status-badge ${produto.status === "ACTIVE" ? "ativo" : "inativo"}`}>
                                                {produto.status === "ACTIVE" ? "ATIVO" : "INATIVO"}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="produto-acoes">
                                                <button className="produto-gerenciar" type="button" onClick={() => setProdutoGerenciando(produto)} aria-label={`Abrir ações de ${produto.name}`}><MoreHorizontal size={18}/> Ações</button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {produtosDaPagina.length === 0 && (
                                <tr><td className="sem-resultados" colSpan="7">Nenhum produto encontrado.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="produtos-cards">
                    {produtosDaPagina.map((produto) => {
                        const situacao = situacoesEstoque[classificarEstoque(produto)];
                        return (
                            <article key={`card-${produto.id}`} className={produto.status === "INACTIVE" ? "produto-inativo" : ""}>
                                <header>
                                    <Link className="produto-card-link" to={`/produtos/${produto.id}`}><small>#{String(produto.id).padStart(3, "0")} · {produto.sku}</small><strong>{produto.name}</strong><span>{produto.description}</span></Link>
                                    <span className={`estoque-badge ${situacao.classe}`}>{situacao.rotulo}</span>
                                </header>
                                <dl>
                                    <div><dt>Preço</dt><dd>{formatarMoeda(produto.price)}</dd></div>
                                    <div><dt>Categoria</dt><dd>{rotuloCategoria(produto.category)}</dd></div>
                                    <div><dt>Estoque atual</dt><dd>{produto.stockQuantity} un.</dd></div>
                                    <div><dt>Estoque mínimo</dt><dd>{produto.minStockQuantity} un.</dd></div>
                                    <div><dt>Status</dt><dd><span className={`status-badge ${produto.status === "ACTIVE" ? "ativo" : "inativo"}`}>{produto.status === "ACTIVE" ? "ATIVO" : "INATIVO"}</span></dd></div>
                                    <div className="codigo"><dt>Código de barras</dt><dd><code>{produto.gtin || "Não informado"}</code>{produto.gtin && <button className={codigoCopiado === produto.id ? "copiado" : ""} type="button" onClick={() => copiarCodigoBarras(produto)} aria-label={`Copiar código de barras de ${produto.name}`}><Copy size={14}/></button>}</dd></div>
                                </dl>
                                <footer>
                                    <button type="button" onClick={() => setProdutoGerenciando(produto)}><MoreHorizontal size={17}/> Gerenciar produto</button>
                                </footer>
                            </article>
                        );
                    })}
                    {produtosDaPagina.length === 0 && <div className="produtos-cards-vazio">Nenhum produto encontrado.</div>}
                </div>

                <footer className="produtos-paginacao">
                    <span>Exibindo {produtosDaPagina.length} de {produtosFiltrados.length} registro(s)</span>
                    <div>
                        <button type="button" onClick={() => setPagina((valor) => Math.max(1, valor - 1))} disabled={paginaAtual === 1} aria-label="Página anterior"><ChevronLeft size={18}/></button>
                        <strong>Página {paginaAtual} de {totalPaginas}</strong>
                        <button type="button" onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))} disabled={paginaAtual === totalPaginas} aria-label="Próxima página"><ChevronRight size={18}/></button>
                    </div>
                </footer>
            </section>

            {produtoGerenciando && (
                <div className="produtos-gerenciar-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setProdutoGerenciando(null)}>
                    <section className="produtos-gerenciar-modal" role="dialog" aria-modal="true" aria-labelledby="produto-gerenciar-titulo">
                        <header>
                            <div><small>PAINEL OPERACIONAL</small><strong id="produto-gerenciar-titulo">Gerenciar produto</strong></div>
                            <button type="button" onClick={() => setProdutoGerenciando(null)} aria-label="Fechar"><X size={18}/></button>
                        </header>
                        <div className="produtos-gerenciar-identidade">
                            <span><PackageOpen size={25}/></span>
                            <div><small>{produtoGerenciando.sku}</small><strong>{produtoGerenciando.name}</strong><p>{produtoGerenciando.stockQuantity} un. em estoque · mínimo {produtoGerenciando.minStockQuantity}</p></div>
                            <b className={`estoque-badge ${situacoesEstoque[classificarEstoque(produtoGerenciando)].classe}`}>{situacoesEstoque[classificarEstoque(produtoGerenciando)].rotulo}</b>
                        </div>
                        <div className="produtos-gerenciar-secao">
                            <small>CADASTRO E CONSULTA</small>
                            <div>
                                <button type="button" onClick={() => navigate(`/produtos/${produtoGerenciando.id}`)}><Eye size={18}/><span><strong>Abrir detalhes</strong><small>Histórico, vendas e informações completas</small></span></button>
                                <button type="button" onClick={editarProdutoGerenciado}><Pencil size={18}/><span><strong>Editar cadastro</strong><small>Nome, categoria, preço e estoque mínimo</small></span></button>
                            </div>
                        </div>
                        <div className="produtos-gerenciar-secao estoque">
                            <small>CONTROLE DE ESTOQUE</small>
                            <div>
                                <button className="entrada" type="button" onClick={() => abrirMovimentacao(produtoGerenciando, "ENTRY")}><ArrowDownToLine size={18}/><span><strong>Registrar entrada</strong><small>Adicionar unidades ao estoque</small></span></button>
                                <button className="saida" type="button" disabled={produtoGerenciando.stockQuantity <= 0} onClick={() => abrirMovimentacao(produtoGerenciando, "EXIT")}><ArrowUpFromLine size={18}/><span><strong>Registrar saída</strong><small>{produtoGerenciando.stockQuantity <= 0 ? "Indisponível: produto sem estoque" : "Retirar unidades com justificativa"}</small></span></button>
                            </div>
                        </div>
                        <footer>
                            <button className={produtoGerenciando.status === "ACTIVE" ? "inativar" : "ativar"} type="button" onClick={alterarStatusProdutoGerenciado}><Power size={17}/>{produtoGerenciando.status === "ACTIVE" ? "Inativar produto" : "Ativar produto"}</button>
                            <button type="button" onClick={() => setProdutoGerenciando(null)}>Fechar painel</button>
                        </footer>
                    </section>
                </div>
            )}

            {produtoEditando && <EditarProdutoModal key={produtoEditando.id} produto={produtoEditando} aoFechar={fecharModal} aoSalvar={concluirEdicao}/>}

            {confirmacao && (
                <div className="modal-fundo" role="presentation">
                    <section className="confirmacao-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirmacao-titulo">
                        <div className="janela-titulo">
                            <strong id="confirmacao-titulo">Confirmar alteração</strong>
                            <button className="modal-fechar" type="button" onClick={() => setConfirmacao(null)} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <div className="confirmacao-conteudo">
                            <AlertTriangle size={40}/>
                            <p>Deseja realmente <strong>{confirmacao.status === "ACTIVE" ? "inativar" : "ativar"}</strong> o produto “{confirmacao.name}”?</p>
                        </div>
                        <div className="modal-botoes">
                            <button className="win98-button" type="button" onClick={() => setConfirmacao(null)}>Cancelar</button>
                            <button className="win98-button primario" type="button" onClick={alternarStatus}>Confirmar</button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Produtos;
