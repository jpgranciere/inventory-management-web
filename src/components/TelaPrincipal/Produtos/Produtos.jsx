import "./Produtos.css";
import {
    AlertTriangle,
    Boxes,
    ChevronLeft,
    ChevronRight,
    CheckCircle2,
    PackageSearch,
    Pencil,
    Plus,
    Power,
    RefreshCw,
    Save,
    Search,
    X
} from "lucide-react";
import { useMemo, useState } from "react";

const categorias = [
    { valor: "ELETRONICOS", rotulo: "Eletrônicos" },
    { valor: "LIMPEZA", rotulo: "Limpeza" },
    { valor: "BEBIDAS", rotulo: "Bebidas" },
    { valor: "ALIMENTOS", rotulo: "Alimentos" },
    { valor: "OUTROS", rotulo: "Outros" }
];

const produtosIniciais = [
    { id: 1, name: "Teclado Mecânico", description: "Teclado USB ABNT2", sku: "ELE-001", category: "ELETRONICOS", stockQuantity: 18, minStockQuantity: 10, status: "ACTIVE", price: 189.90 },
    { id: 2, name: "Mouse Óptico", description: "Mouse USB 1200 DPI", sku: "ELE-002", category: "ELETRONICOS", stockQuantity: 8, minStockQuantity: 10, status: "ACTIVE", price: 49.90 },
    { id: 3, name: "Café Tradicional", description: "Pacote de café 500 g", sku: "ALI-014", category: "ALIMENTOS", stockQuantity: 32, minStockQuantity: 15, status: "ACTIVE", price: 18.50 },
    { id: 4, name: "Água Mineral", description: "Garrafa sem gás 500 ml", sku: "BEB-021", category: "BEBIDAS", stockQuantity: 6, minStockQuantity: 20, status: "ACTIVE", price: 3.50 },
    { id: 5, name: "Detergente Neutro", description: "Frasco de 500 ml", sku: "LIM-008", category: "LIMPEZA", stockQuantity: 25, minStockQuantity: 10, status: "ACTIVE", price: 4.75 },
    { id: 6, name: "Cabo HDMI", description: "Cabo HDMI 2.0 com 2 metros", sku: "ELE-019", category: "ELETRONICOS", stockQuantity: 0, minStockQuantity: 10, status: "INACTIVE", price: 34.90 }
];

const formularioVazio = {
    name: "",
    description: "",
    sku: "",
    category: "ELETRONICOS",
    minStockQuantity: 10,
    price: ""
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
    const [produtos, setProdutos] = useState(produtosIniciais);
    const [busca, setBusca] = useState("");
    const [categoria, setCategoria] = useState("TODAS");
    const [status, setStatus] = useState("TODOS");
    const [pagina, setPagina] = useState(1);
    const [modalAberto, setModalAberto] = useState(false);
    const [produtoEditando, setProdutoEditando] = useState(null);
    const [formulario, setFormulario] = useState(formularioVazio);
    const [confirmacao, setConfirmacao] = useState(null);
    const itensPorPagina = 5;

    const produtosFiltrados = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR");

        return produtos.filter((produto) => {
            const correspondeBusca = !termo || [produto.name, produto.sku, produto.description]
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

    function abrirCadastro() {
        setProdutoEditando(null);
        setFormulario(formularioVazio);
        setModalAberto(true);
    }

    function abrirEdicao(produto) {
        setProdutoEditando(produto);
        setFormulario({
            name: produto.name,
            description: produto.description,
            sku: produto.sku,
            category: produto.category,
            minStockQuantity: produto.minStockQuantity,
            price: String(produto.price).replace(".", ",")
        });
        setModalAberto(true);
    }

    function fecharModal() {
        setModalAberto(false);
        setProdutoEditando(null);
    }

    function salvarProduto(evento) {
        evento.preventDefault();
        const preco = Number(String(formulario.price).replace(",", "."));

        if (produtoEditando) {
            setProdutos((lista) => lista.map((produto) => produto.id === produtoEditando.id
                ? { ...produto, ...formulario, minStockQuantity: Number(formulario.minStockQuantity), price: preco }
                : produto));
        } else {
            setProdutos((lista) => [{
                id: Math.max(0, ...lista.map((produto) => produto.id)) + 1,
                ...formulario,
                minStockQuantity: Number(formulario.minStockQuantity),
                stockQuantity: 0,
                status: "ACTIVE",
                price: preco
            }, ...lista]);
        }

        fecharModal();
        setPagina(1);
    }

    function alternarStatus() {
        setProdutos((lista) => lista.map((produto) => produto.id === confirmacao.id
            ? { ...produto, status: produto.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" }
            : produto));
        setConfirmacao(null);
    }

    function limparFiltros() {
        setBusca("");
        setCategoria("TODAS");
        setStatus("TODOS");
        setPagina(1);
    }

    return (
        <main className="produtos-page">
            <header className="produtos-cabecalho">
                <div>
                    <span className="produtos-cabecalho-icone" aria-hidden="true"><PackageSearch size={27} strokeWidth={2.5}/></span>
                    <div>
                        <h1>Produtos</h1>
                        <p>Cadastro e consulta do catálogo de produtos</p>
                    </div>
                </div>
                <button className="win98-button produtos-novo" type="button" onClick={abrirCadastro}>
                    <Plus size={18} strokeWidth={3}/>
                    Novo produto
                </button>
            </header>

            <section className="produtos-resumo" aria-label="Resumo dos produtos">
                <div>
                    <span className="resumo-icone azul"><Boxes size={24}/></span>
                    <p><strong>{resumo.total}</strong><span>Produtos cadastrados</span></p>
                </div>
                <div>
                    <span className="resumo-icone verde"><CheckCircle2 size={24}/></span>
                    <p><strong>{resumo.ativos}</strong><span>Produtos ativos</span></p>
                </div>
                <div>
                    <span className="resumo-icone amarelo"><AlertTriangle size={24}/></span>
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
                                placeholder="Nome, SKU ou descrição..."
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
                                <tr><td className="sem-resultados" colSpan="8">Nenhum produto encontrado.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <footer className="produtos-paginacao">
                    <span>Exibindo {produtosDaPagina.length} de {produtosFiltrados.length} registro(s)</span>
                    <div>
                        <button type="button" onClick={() => setPagina((valor) => Math.max(1, valor - 1))} disabled={paginaAtual === 1} aria-label="Página anterior">
                            <ChevronLeft size={16}/>
                        </button>
                        <strong>Página {paginaAtual} de {totalPaginas}</strong>
                        <button type="button" onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))} disabled={paginaAtual === totalPaginas} aria-label="Próxima página">
                            <ChevronRight size={16}/>
                        </button>
                    </div>
                </footer>
            </section>

            {modalAberto && (
                <div className="modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && fecharModal()}>
                    <section className="produto-modal" role="dialog" aria-modal="true" aria-labelledby="produto-modal-titulo">
                        <div className="janela-titulo">
                            <strong id="produto-modal-titulo">{produtoEditando ? "Editar produto" : "Novo produto"}</strong>
                            <button type="button" onClick={fecharModal} aria-label="Fechar"><X size={16}/></button>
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
                                        <input required inputMode="decimal" pattern="[0-9]+([,.][0-9]{1,2})?" placeholder="0,00" value={formulario.price} onChange={(evento) => setFormulario({ ...formulario, price: evento.target.value })}/>
                                    </label>
                                </div>
                            </fieldset>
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
                            <button type="button" onClick={() => setConfirmacao(null)} aria-label="Fechar"><X size={16}/></button>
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
