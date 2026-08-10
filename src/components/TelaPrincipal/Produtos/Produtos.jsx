import "./Produtos.css";
import {
    AlertTriangle,
    Copy,
    Eye,
    PackageCheck,
    PackageMinus,
    PackageOpen,
    Pencil,
    Plus,
    Power,
    RefreshCw,
    Save,
    Search,
    X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProducts, saveProduct, toggleProductStatus } from "../../../data/inventoryStore";
import { converterCampoMonetario, formatarCampoMonetario, formatarValorParaCampo } from "../../../utils/moneyInput";

const categorias = [
    { valor: "ELETRONICOS", rotulo: "Eletrônicos" },
    { valor: "LIMPEZA", rotulo: "Limpeza" },
    { valor: "BEBIDAS", rotulo: "Bebidas" },
    { valor: "ALIMENTOS", rotulo: "Alimentos" },
    { valor: "OUTROS", rotulo: "Outros" }
];

const formularioVazio = {
    name: "",
    description: "",
    sku: "",
    gtin: "",
    category: "ELETRONICOS",
    minStockQuantity: 10,
    price: "0,00"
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

function Produtos() {
    const navigate = useNavigate();
    const [produtos, setProdutos] = useState(getProducts);
    const [busca, setBusca] = useState("");
    const [categoria, setCategoria] = useState("TODAS");
    const [status, setStatus] = useState("TODOS");
    const [pagina, setPagina] = useState(1);
    const [modalAberto, setModalAberto] = useState(false);
    const [produtoEditando, setProdutoEditando] = useState(null);
    const [formulario, setFormulario] = useState(formularioVazio);
    const [confirmacao, setConfirmacao] = useState(null);
    const [erroFormulario, setErroFormulario] = useState("");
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

    const produtosFiltrados = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR");

        return produtos.filter((produto) => {
            const correspondeBusca = !termo || [produto.name, produto.sku, produto.gtin, produto.description]
                .filter(Boolean)
                .some((campo) => campo.toLocaleLowerCase("pt-BR").includes(termo));
            const correspondeCategoria = categoria === "TODAS" || produto.category === categoria;
            const correspondeStatus = status === "TODOS" || produto.status === status;

            return correspondeBusca && correspondeCategoria && correspondeStatus;
        });
    }, [busca, categoria, produtos, status]);

    const totalPaginas = Math.max(1, Math.ceil(produtosFiltrados.length / itensPorPagina));
    const paginaAtual = Math.min(pagina, totalPaginas);
    const produtosDaPagina = produtosFiltrados.slice(
        (paginaAtual - 1) * itensPorPagina,
        paginaAtual * itensPorPagina
    );

    const resumo = useMemo(() => ({
        total: produtos.length,
        ativos: produtos.filter((produto) => produto.status === "ACTIVE").length,
        estoqueBaixo: produtos.filter((produto) => produto.status === "ACTIVE" && produto.stockQuantity <= produto.minStockQuantity).length
    }), [produtos]);

    function atualizarFiltro(setter, valor) {
        setter(valor);
        setPagina(1);
    }

    function abrirEdicao(produto) {
        setProdutoEditando(produto);
        setFormulario({
            name: produto.name,
            description: produto.description,
            sku: produto.sku,
            gtin: produto.gtin || "",
            category: produto.category,
            minStockQuantity: produto.minStockQuantity,
            price: formatarValorParaCampo(produto.price)
        });
        setErroFormulario("");
        setModalAberto(true);
    }

    function fecharModal() {
        setModalAberto(false);
        setProdutoEditando(null);
        setErroFormulario("");
    }

    function salvarProduto(evento) {
        evento.preventDefault();
        const preco = converterCampoMonetario(formulario.price);

        try {
            saveProduct({ ...formulario, price: preco }, produtoEditando?.id || null);
            setProdutos(getProducts());
            fecharModal();
            setPagina(1);
        } catch (error) {
            setErroFormulario(error.message);
        }
    }

    function alternarStatus() {
        setProdutos(toggleProductStatus(confirmacao.id));
        setConfirmacao(null);
    }

    function limparFiltros() {
        setBusca("");
        setCategoria("TODAS");
        setStatus("TODOS");
        setPagina(1);
    }

    async function copiarCodigoBarras(produto) {
        const codigo = String(produto.gtin || "");
        if (!codigo) return;

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(codigo);
            } else {
                const campoTemporario = document.createElement("textarea");
                campoTemporario.value = codigo;
                campoTemporario.style.position = "fixed";
                campoTemporario.style.opacity = "0";
                document.body.appendChild(campoTemporario);
                campoTemporario.select();
                document.execCommand("copy");
                campoTemporario.remove();
            }

            setCodigoCopiado(produto.id);
            window.setTimeout(() => {
                setCodigoCopiado((idAtual) => idAtual === produto.id ? null : idAtual);
            }, 1800);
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

            <section className="produtos-resumo" aria-label="Resumo dos produtos">
                <div>
                    <span className="resumo-icone azul" aria-hidden="true"><PackageOpen size={25} strokeWidth={2.4}/></span>
                    <p><strong>{resumo.total}</strong><span>Produtos cadastrados</span></p>
                </div>
                <div>
                    <span className="resumo-icone verde" aria-hidden="true"><PackageCheck size={25} strokeWidth={2.4}/></span>
                    <p><strong>{resumo.ativos}</strong><span>Produtos ativos</span></p>
                </div>
                <div>
                    <span className="resumo-icone amarelo" aria-hidden="true"><PackageMinus size={25} strokeWidth={2.4}/></span>
                    <p><strong>{resumo.estoqueBaixo}</strong><span>Com estoque baixo</span></p>
                </div>
            </section>

            <section className="produtos-janela">
                <div className="janela-titulo">
                    <strong>Lista de produtos</strong>
                    <span aria-hidden="true">_ □ ×</span>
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

                    <button className="win98-button limpar-filtros" type="button" onClick={limparFiltros}>
                        <RefreshCw size={16}/>
                        Limpar
                    </button>
                </div>

                <div className="produtos-tabela-container">
                    <table className="produtos-tabela">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Produto</th>
                                <th>SKU</th>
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
                                const estoqueBaixo = produto.stockQuantity <= produto.minStockQuantity;
                                return (
                                    <tr key={produto.id} className={produto.status === "INACTIVE" ? "produto-inativo" : ""}>
                                        <td>#{String(produto.id).padStart(3, "0")}</td>
                                        <td className="produto-nome">
                                            <strong>{produto.name}</strong>
                                            <span>{produto.description}</span>
                                        </td>
                                        <td><code>{produto.sku}</code></td>
                                        <td className="produto-gtin">
                                            <div className="produto-gtin-conteudo">
                                                <code title={produto.gtin || "Não informado"}>{produto.gtin || "—"}</code>
                                                <button
                                                    type="button"
                                                    onClick={() => copiarCodigoBarras(produto)}
                                                    disabled={!produto.gtin}
                                                    title={produto.gtin ? `Copiar código ${produto.gtin}` : "Código de barras não informado"}
                                                    aria-label={produto.gtin ? `Copiar código de barras de ${produto.name}` : `Código de barras de ${produto.name} não informado`}
                                                >
                                                    <Copy size={12} aria-hidden="true"/>
                                                    <span>{codigoCopiado === produto.id ? "COPIADO" : "COPIAR"}</span>
                                                </button>
                                            </div>
                                        </td>
                                        <td>{rotuloCategoria(produto.category)}</td>
                                        <td className="produto-preco">{formatarMoeda(produto.price)}</td>
                                        <td>
                                            <span className={`estoque-badge ${estoqueBaixo ? "baixo" : "normal"}`}>
                                                {estoqueBaixo && <AlertTriangle size={13}/>} {produto.stockQuantity} un.
                                            </span>
                                            <small>Mín. {produto.minStockQuantity}</small>
                                        </td>
                                        <td>
                                            <span className={`status-badge ${produto.status === "ACTIVE" ? "ativo" : "inativo"}`}>
                                                {produto.status === "ACTIVE" ? "ATIVO" : "INATIVO"}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="produto-acoes">
                                                <button type="button" onClick={() => navigate(`/produtos/${produto.id}`)} title="Ver detalhes do produto" aria-label={`Ver detalhes de ${produto.name}`}>
                                                    <Eye size={16}/>
                                                </button>
                                                <button type="button" onClick={() => abrirEdicao(produto)} title="Editar produto" aria-label={`Editar ${produto.name}`}>
                                                    <Pencil size={16}/>
                                                </button>
                                                <button
                                                    type="button"
                                                    className={produto.status === "ACTIVE" ? "acao-desativar" : "acao-ativar"}
                                                    onClick={() => setConfirmacao(produto)}
                                                    title={produto.status === "ACTIVE" ? "Inativar produto" : "Ativar produto"}
                                                    aria-label={`${produto.status === "ACTIVE" ? "Inativar" : "Ativar"} ${produto.name}`}
                                                >
                                                    <Power size={16}/>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {produtosDaPagina.length === 0 && (
                                <tr><td className="sem-resultados" colSpan="9">Nenhum produto encontrado.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <footer className="produtos-paginacao">
                    <span>Exibindo {produtosDaPagina.length} de {produtosFiltrados.length} registro(s)</span>
                    <div>
                        <button type="button" onClick={() => setPagina((valor) => Math.max(1, valor - 1))} disabled={paginaAtual === 1} aria-label="Página anterior">
                            <span className="paginacao-seta" aria-hidden="true">←</span>
                        </button>
                        <strong>Página {paginaAtual} de {totalPaginas}</strong>
                        <button type="button" onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))} disabled={paginaAtual === totalPaginas} aria-label="Próxima página">
                            <span className="paginacao-seta" aria-hidden="true">→</span>
                        </button>
                    </div>
                </footer>
            </section>

            {modalAberto && (
                <div className="modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && fecharModal()}>
                    <section className="produto-modal" role="dialog" aria-modal="true" aria-labelledby="produto-modal-titulo">
                        <div className="janela-titulo">
                            <strong id="produto-modal-titulo">{produtoEditando ? "Editar produto" : "Novo produto"}</strong>
                            <button className="modal-fechar" type="button" onClick={fecharModal} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <form onSubmit={salvarProduto}>
                            <fieldset>
                                <legend>Dados do produto</legend>
                                <div className="form-grid">
                                    <label className="form-campo-largo">
                                        <span>Nome *</span>
                                        <input required maxLength="100" value={formulario.name} onChange={(evento) => setFormulario({ ...formulario, name: evento.target.value })}/>
                                    </label>
                                    <label className="form-campo-largo">
                                        <span>Descrição *</span>
                                        <textarea required rows="3" value={formulario.description} onChange={(evento) => setFormulario({ ...formulario, description: evento.target.value })}/>
                                    </label>
                                    <label>
                                        <span>SKU *</span>
                                        <input required value={formulario.sku} onChange={(evento) => setFormulario({ ...formulario, sku: evento.target.value.toUpperCase() })}/>
                                    </label>
                                    <label>
                                        <span>GTIN / código de barras</span>
                                        <input inputMode="numeric" maxLength="14" value={formulario.gtin} onChange={(evento) => setFormulario({ ...formulario, gtin: evento.target.value.replace(/\D/g, "") })}/>
                                    </label>
                                    <label>
                                        <span>Categoria *</span>
                                        <select value={formulario.category} onChange={(evento) => setFormulario({ ...formulario, category: evento.target.value })}>
                                            {categorias.map((item) => <option key={item.valor} value={item.valor}>{item.rotulo}</option>)}
                                        </select>
                                    </label>
                                    <label>
                                        <span>Estoque mínimo *</span>
                                        <input required type="number" min="10" value={formulario.minStockQuantity} onChange={(evento) => setFormulario({ ...formulario, minStockQuantity: evento.target.value })}/>
                                        <small>O backend exige no mínimo 10.</small>
                                    </label>
                                    <label>
                                        <span>Preço (R$) *</span>
                                        <input required inputMode="numeric" placeholder="0,00" value={formulario.price} onChange={(evento) => setFormulario({ ...formulario, price: formatarCampoMonetario(evento.target.value) })}/>
                                    </label>
                                </div>
                            </fieldset>
                            {erroFormulario && <p className="form-erro" role="alert"><AlertTriangle size={16}/> {erroFormulario}</p>}
                            <p className="form-aviso">O estoque inicial é zero. Entradas e saídas são registradas em Movimentações.</p>
                            <div className="modal-botoes">
                                <button className="win98-button" type="button" onClick={fecharModal}><X size={16}/> Cancelar</button>
                                <button className="win98-button primario" type="submit"><Save size={16}/> Salvar produto</button>
                            </div>
                        </form>
                    </section>
                </div>
            )}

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
