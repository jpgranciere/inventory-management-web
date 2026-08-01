import "./Movimentacoes.css";
import {
    AlertTriangle,
    ArrowDownToLine,
    ArrowUpFromLine,
    CalendarClock,
    ListRestart,
    ChartNoAxesColumnIncreasing,
    Eye,
    Hash,
    History,
    MessageSquareText,
    Minus,
    Package,
    PackageMinus,
    PackagePlus,
    Plus,
    RefreshCw,
    Save,
    Search,
    Square,
    X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getProducts, getStockMovements, registerStockMovement } from "../../../data/inventoryStore";

const formularioInicial = { productId: "", movementType: "ENTRY", quantity: "", observation: "" };

function formatarData(data) {
    return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(new Date(data));
}

function Movimentacoes() {
    const [movimentacoes, setMovimentacoes] = useState(getStockMovements);
    const [produtos, setProdutos] = useState(() => getProducts().map((produto) => ({ ...produto, stock: produto.stockQuantity })));
    const [busca, setBusca] = useState("");
    const [tipo, setTipo] = useState("TODOS");
    const [periodo, setPeriodo] = useState("TODOS");
    const [pagina, setPagina] = useState(1);
    const [modalAberto, setModalAberto] = useState(false);
    const [detalhe, setDetalhe] = useState(null);
    const [formulario, setFormulario] = useState(formularioInicial);
    const [erro, setErro] = useState("");
    const itensPorPagina = 5;

    useEffect(() => {
        function sincronizarDados() {
            setMovimentacoes(getStockMovements());
            setProdutos(getProducts().map((produto) => ({ ...produto, stock: produto.stockQuantity })));
        }

        window.addEventListener("storage", sincronizarDados);
        window.addEventListener("inventory-manager:change", sincronizarDados);
        return () => {
            window.removeEventListener("storage", sincronizarDados);
            window.removeEventListener("inventory-manager:change", sincronizarDados);
        };
    }, []);

    const movimentosFiltrados = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR");
        const agora = new Date();

        return movimentacoes.filter((movimento) => {
            const correspondeBusca = !termo || [movimento.productName, movimento.sku, movimento.observation]
                .some((campo) => campo.toLocaleLowerCase("pt-BR").includes(termo));
            const correspondeTipo = tipo === "TODOS" || movimento.movementType === tipo;
            const dataMovimento = new Date(movimento.movementDate);
            const diferencaDias = Math.floor((agora - dataMovimento) / 86400000);
            const correspondePeriodo = periodo === "TODOS"
                || (periodo === "HOJE" && dataMovimento.toDateString() === agora.toDateString())
                || (periodo === "7_DIAS" && diferencaDias <= 7);

            return correspondeBusca && correspondeTipo && correspondePeriodo;
        });
    }, [busca, movimentacoes, periodo, tipo]);

    const resumo = useMemo(() => {
        const hoje = new Date().toDateString();
        const movimentosHoje = movimentacoes.filter((item) => new Date(item.movementDate).toDateString() === hoje);
        const entradas = movimentosHoje.filter((item) => item.movementType === "ENTRY").reduce((total, item) => total + item.quantity, 0);
        const saidas = movimentosHoje.filter((item) => item.movementType === "EXIT").reduce((total, item) => total + item.quantity, 0);
        return { entradas, saidas, saldo: entradas - saidas };
    }, [movimentacoes]);

    const totalPaginas = Math.max(1, Math.ceil(movimentosFiltrados.length / itensPorPagina));
    const paginaAtual = Math.min(pagina, totalPaginas);
    const movimentosDaPagina = movimentosFiltrados.slice((paginaAtual - 1) * itensPorPagina, paginaAtual * itensPorPagina);
    const produtoSelecionado = produtos.find((produto) => produto.id === Number(formulario.productId));

    function atualizarFiltro(setter, valor) {
        setter(valor);
        setPagina(1);
    }

    function abrirMovimentacao(tipoMovimento = "ENTRY") {
        setFormulario({ ...formularioInicial, movementType: tipoMovimento });
        setErro("");
        setModalAberto(true);
    }

    function fecharModal() {
        setModalAberto(false);
        setErro("");
    }

    function registrarMovimentacao(evento) {
        evento.preventDefault();
        const produto = produtos.find((item) => item.id === Number(formulario.productId));
        const quantidade = Number(formulario.quantity);

        if (!produto) {
            setErro("Selecione um produto para continuar.");
            return;
        }

        if (formulario.movementType === "EXIT" && quantidade > produto.stock) {
            setErro(`Estoque insuficiente. Disponível: ${produto.stock} unidade(s).`);
            return;
        }

        try {
            registerStockMovement({
                productId: produto.id,
                movementType: formulario.movementType,
                quantity: quantidade,
                observation: formulario.observation
            });
            setMovimentacoes(getStockMovements());
            setProdutos(getProducts().map((item) => ({ ...item, stock: item.stockQuantity })));
            setPagina(1);
            fecharModal();
        } catch (error) {
            setErro(error.message);
        }
    }

    function limparFiltros() {
        setBusca("");
        setTipo("TODOS");
        setPeriodo("TODOS");
        setPagina(1);
    }

    return (
        <main className="movimentacoes-page">
            <header className="mov-cabecalho">
                <div>
                    <span className="mov-cabecalho-icone"><ListRestart size={27} strokeWidth={2.3}/></span>
                    <div>
                        <h1>Movimentações de estoque</h1>
                        <p>Registre entradas, saídas e consulte o histórico</p>
                    </div>
                </div>
                <button className="mov-button mov-nova" type="button" onClick={() => abrirMovimentacao()}>
                    <Plus size={18} strokeWidth={3}/>
                    Nova movimentação
                </button>
            </header>

            <section className="mov-resumo" aria-label="Resumo das movimentações de hoje">
                <button type="button" onClick={() => abrirMovimentacao("ENTRY")}>
                    <span className="mov-resumo-icone entrada" aria-hidden="true"><PackagePlus size={26} strokeWidth={2.4}/></span>
                    <span><strong>+{resumo.entradas}</strong><small>Entradas hoje</small></span>
                </button>
                <button type="button" onClick={() => abrirMovimentacao("EXIT")}>
                    <span className="mov-resumo-icone saida" aria-hidden="true"><PackageMinus size={26} strokeWidth={2.4}/></span>
                    <span><strong>-{resumo.saidas}</strong><small>Saídas hoje</small></span>
                </button>
                <div>
                    <span className="mov-resumo-icone saldo" aria-hidden="true"><ChartNoAxesColumnIncreasing size={25} strokeWidth={2.4}/></span>
                    <span><strong>{resumo.saldo > 0 ? "+" : ""}{resumo.saldo}</strong><small>Saldo do dia</small></span>
                </div>
            </section>

            <section className="mov-janela">
                <div className="mov-titulo-janela">
                    <strong className="mov-titulo-com-icone"><History size={17}/> Histórico de movimentações</strong>
                    <span className="mov-controles-janela" aria-hidden="true"><i><Minus size={14}/></i><i><Square size={12}/></i><i><X size={14}/></i></span>
                </div>

                <div className="mov-filtros">
                    <label className="mov-campo-busca">
                        <span>Pesquisar</span>
                        <div>
                            <Search size={17}/>
                            <input type="search" value={busca} onChange={(evento) => atualizarFiltro(setBusca, evento.target.value)} placeholder="Produto, SKU ou observação..."/>
                        </div>
                    </label>
                    <label>
                        <span>Tipo</span>
                        <select value={tipo} onChange={(evento) => atualizarFiltro(setTipo, evento.target.value)}>
                            <option value="TODOS">Todos os tipos</option>
                            <option value="ENTRY">Entradas</option>
                            <option value="EXIT">Saídas</option>
                        </select>
                    </label>
                    <label>
                        <span>Período</span>
                        <select value={periodo} onChange={(evento) => atualizarFiltro(setPeriodo, evento.target.value)}>
                            <option value="TODOS">Todo o período</option>
                            <option value="HOJE">Hoje</option>
                            <option value="7_DIAS">Últimos 7 dias</option>
                        </select>
                    </label>
                    <button className="mov-button mov-limpar" type="button" onClick={limparFiltros}><RefreshCw size={16}/> Limpar</button>
                </div>

                <div className="mov-tabela-container">
                    <table className="mov-tabela">
                        <thead>
                            <tr><th>ID</th><th>Data e hora</th><th>Produto</th><th>Tipo</th><th>Quantidade</th><th>Observação</th><th>Detalhes</th></tr>
                        </thead>
                        <tbody>
                            {movimentosDaPagina.map((movimento) => (
                                <tr key={movimento.id}>
                                    <td>#{String(movimento.id).padStart(4, "0")}</td>
                                    <td className="mov-data">{formatarData(movimento.movementDate)}</td>
                                    <td className="mov-produto"><strong>{movimento.productName}</strong><code>{movimento.sku}</code></td>
                                    <td><span className={`mov-tipo ${movimento.movementType === "ENTRY" ? "entrada" : "saida"}`}>{movimento.movementType === "ENTRY" ? <ArrowDownToLine size={14}/> : <ArrowUpFromLine size={14}/>} {movimento.movementType === "ENTRY" ? "ENTRADA" : "SAÍDA"}</span></td>
                                    <td className={`mov-quantidade ${movimento.movementType === "ENTRY" ? "entrada" : "saida"}`}>{movimento.movementType === "ENTRY" ? "+" : "-"}{movimento.quantity} un.</td>
                                    <td className="mov-observacao" title={movimento.observation}>{movimento.observation}</td>
                                    <td><button className="mov-acao" type="button" onClick={() => setDetalhe(movimento)} aria-label={`Ver movimentação ${movimento.id}`} title="Ver detalhes"><Eye size={16}/></button></td>
                                </tr>
                            ))}
                            {movimentosDaPagina.length === 0 && <tr><td className="mov-sem-resultados" colSpan="7">Nenhuma movimentação encontrada.</td></tr>}
                        </tbody>
                    </table>
                </div>

                <footer className="mov-paginacao">
                    <span>Exibindo {movimentosDaPagina.length} de {movimentosFiltrados.length} registro(s)</span>
                    <div>
                        <button type="button" onClick={() => setPagina((valor) => Math.max(1, valor - 1))} disabled={paginaAtual === 1} aria-label="Página anterior"><span className="paginacao-seta" aria-hidden="true">←</span></button>
                        <strong>Página {paginaAtual} de {totalPaginas}</strong>
                        <button type="button" onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))} disabled={paginaAtual === totalPaginas} aria-label="Próxima página"><span className="paginacao-seta" aria-hidden="true">→</span></button>
                    </div>
                </footer>
            </section>

            {modalAberto && (
                <div className="mov-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && fecharModal()}>
                    <section className="mov-modal" role="dialog" aria-modal="true" aria-labelledby="mov-modal-titulo">
                        <div className="mov-titulo-janela">
                            <strong id="mov-modal-titulo">Nova movimentação</strong>
                            <button className="modal-fechar" type="button" onClick={fecharModal} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <form onSubmit={registrarMovimentacao}>
                            <fieldset>
                                <legend>Dados da movimentação</legend>
                                <div className="mov-form-grid">
                                    <label className="mov-form-largo">
                                        <span>Produto *</span>
                                        <select required value={formulario.productId} onChange={(evento) => { setFormulario({ ...formulario, productId: evento.target.value }); setErro(""); }}>
                                            <option value="">Selecione um produto...</option>
                                            {produtos.map((produto) => <option key={produto.id} value={produto.id}>{produto.name} — {produto.sku}</option>)}
                                        </select>
                                        {produtoSelecionado && <small>Estoque atual: <strong>{produtoSelecionado.stock} unidade(s)</strong></small>}
                                    </label>
                                    <div className="mov-form-largo mov-tipo-escolha">
                                        <span>Tipo da movimentação *</span>
                                        <div>
                                            <label className={`mov-tipo-opcao entrada ${formulario.movementType === "ENTRY" ? "selecionado" : ""}`}>
                                                <input type="radio" name="movementType" value="ENTRY" checked={formulario.movementType === "ENTRY"} onChange={(evento) => { setFormulario({ ...formulario, movementType: evento.target.value }); setErro(""); }}/>
                                                <ArrowDownToLine size={21}/><span><strong>Entrada</strong><small>Adicionar ao estoque</small></span>
                                            </label>
                                            <label className={`mov-tipo-opcao saida ${formulario.movementType === "EXIT" ? "selecionado" : ""}`}>
                                                <input type="radio" name="movementType" value="EXIT" checked={formulario.movementType === "EXIT"} onChange={(evento) => { setFormulario({ ...formulario, movementType: evento.target.value }); setErro(""); }}/>
                                                <ArrowUpFromLine size={21}/><span><strong>Saída</strong><small>Retirar do estoque</small></span>
                                            </label>
                                        </div>
                                    </div>
                                    <label>
                                        <span>Quantidade *</span>
                                        <input required type="number" min="1" value={formulario.quantity} onChange={(evento) => { setFormulario({ ...formulario, quantity: evento.target.value }); setErro(""); }} placeholder="0"/>
                                    </label>
                                    <label className="mov-form-largo">
                                        <span>Observação</span>
                                        <textarea rows="3" maxLength="255" value={formulario.observation} onChange={(evento) => setFormulario({ ...formulario, observation: evento.target.value })} placeholder="Motivo, nota fiscal, fornecedor..."/>
                                        <small>{formulario.observation.length}/255 caracteres</small>
                                    </label>
                                </div>
                            </fieldset>
                            {erro && <p className="mov-erro"><AlertTriangle size={17}/>{erro}</p>}
                            <div className="mov-modal-botoes">
                                <button className="mov-button" type="button" onClick={fecharModal}><X size={16}/> Cancelar</button>
                                <button className="mov-button primario" type="submit"><Save size={16}/> Registrar</button>
                            </div>
                        </form>
                    </section>
                </div>
            )}

            {detalhe && (
                <div className="mov-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setDetalhe(null)}>
                    <section className="mov-detalhe-modal" role="dialog" aria-modal="true" aria-labelledby="mov-detalhe-titulo">
                        <div className="mov-titulo-janela">
                            <strong id="mov-detalhe-titulo"><History size={17}/> Detalhes da movimentação</strong>
                            <button className="modal-fechar" type="button" onClick={() => setDetalhe(null)} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <div className={`mov-detalhe-destaque ${detalhe.movementType === "ENTRY" ? "entrada" : "saida"}`}>
                            <span className="mov-detalhe-icone" aria-hidden="true">
                                {detalhe.movementType === "ENTRY" ? <ArrowDownToLine size={27}/> : <ArrowUpFromLine size={27}/>}
                            </span>
                            <div>
                                <small>Produto movimentado</small>
                                <strong>{detalhe.productName}</strong>
                                <code>{detalhe.sku}</code>
                            </div>
                            <span className={`mov-tipo ${detalhe.movementType === "ENTRY" ? "entrada" : "saida"}`}>
                                {detalhe.movementType === "ENTRY" ? "ENTRADA" : "SAÍDA"}
                            </span>
                        </div>
                        <dl className="mov-detalhe-grade">
                            <div>
                                <dt><Hash size={15}/> Código</dt>
                                <dd>#{String(detalhe.id).padStart(4, "0")}</dd>
                            </div>
                            <div>
                                <dt><CalendarClock size={15}/> Data e hora</dt>
                                <dd>{formatarData(detalhe.movementDate)}</dd>
                            </div>
                            <div className="mov-detalhe-quantidade">
                                <dt><Package size={15}/> Quantidade movimentada</dt>
                                <dd className={detalhe.movementType === "ENTRY" ? "entrada" : "saida"}>
                                    <strong>{detalhe.movementType === "ENTRY" ? "+" : "−"}{detalhe.quantity}</strong>
                                    <span>unidade(s)</span>
                                </dd>
                            </div>
                            <div className="mov-detalhe-largo">
                                <dt><MessageSquareText size={15}/> Observação</dt>
                                <dd>{detalhe.observation || "Sem observação informada."}</dd>
                            </div>
                        </dl>
                        <div className="mov-modal-botoes"><button className="mov-button" type="button" onClick={() => setDetalhe(null)}>Fechar</button></div>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Movimentacoes;
