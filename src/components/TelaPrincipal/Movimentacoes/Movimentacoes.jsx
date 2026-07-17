import "./Movimentacoes.css";
import {
    AlertTriangle,
    ArrowDownToLine,
    ArrowLeftRight,
    ArrowUpFromLine,
    ChevronLeft,
    ChevronRight,
    Eye,
    History,
    Minus,
    Plus,
    RefreshCw,
    Save,
    Search,
    Scale,
    Square,
    X
} from "lucide-react";
import { useMemo, useState } from "react";

const produtosIniciais = [
    { id: 1, name: "Teclado Mecânico", sku: "ELE-001", stock: 18 },
    { id: 2, name: "Mouse Óptico", sku: "ELE-002", stock: 8 },
    { id: 3, name: "Café Tradicional", sku: "ALI-014", stock: 32 },
    { id: 4, name: "Água Mineral", sku: "BEB-021", stock: 6 },
    { id: 5, name: "Detergente Neutro", sku: "LIM-008", stock: 25 }
];

const movimentacoesIniciais = [
    { id: 108, productId: 2, productName: "Mouse Óptico", sku: "ELE-002", quantity: 4, movementType: "EXIT", observation: "Reposição do setor de atendimento", movementDate: "2026-07-17T15:42:00" },
    { id: 107, productId: 3, productName: "Café Tradicional", sku: "ALI-014", quantity: 20, movementType: "ENTRY", observation: "Compra do fornecedor Café Brasil", movementDate: "2026-07-17T14:18:00" },
    { id: 106, productId: 4, productName: "Água Mineral", sku: "BEB-021", quantity: 6, movementType: "EXIT", observation: "Venda no caixa #105", movementDate: "2026-07-17T11:35:00" },
    { id: 105, productId: 1, productName: "Teclado Mecânico", sku: "ELE-001", quantity: 10, movementType: "ENTRY", observation: "Nota fiscal 4589", movementDate: "2026-07-17T09:10:00" },
    { id: 104, productId: 5, productName: "Detergente Neutro", sku: "LIM-008", quantity: 5, movementType: "EXIT", observation: "Uso interno", movementDate: "2026-07-16T16:22:00" },
    { id: 103, productId: 2, productName: "Mouse Óptico", sku: "ELE-002", quantity: 12, movementType: "ENTRY", observation: "Entrada inicial de estoque", movementDate: "2026-07-16T10:05:00" },
    { id: 102, productId: 3, productName: "Café Tradicional", sku: "ALI-014", quantity: 3, movementType: "EXIT", observation: "Venda no caixa #098", movementDate: "2026-07-15T17:30:00" }
];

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
    const [movimentacoes, setMovimentacoes] = useState(movimentacoesIniciais);
    const [produtos, setProdutos] = useState(produtosIniciais);
    const [busca, setBusca] = useState("");
    const [tipo, setTipo] = useState("TODOS");
    const [periodo, setPeriodo] = useState("TODOS");
    const [pagina, setPagina] = useState(1);
    const [modalAberto, setModalAberto] = useState(false);
    const [detalhe, setDetalhe] = useState(null);
    const [formulario, setFormulario] = useState(formularioInicial);
    const [erro, setErro] = useState("");
    const itensPorPagina = 5;

    const movimentosFiltrados = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR");
        const agora = new Date("2026-07-17T23:59:59");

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
        const hoje = "2026-07-17";
        const movimentosHoje = movimentacoes.filter((item) => item.movementDate.startsWith(hoje));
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

        const novaMovimentacao = {
            id: Math.max(0, ...movimentacoes.map((item) => item.id)) + 1,
            productId: produto.id,
            productName: produto.name,
            sku: produto.sku,
            quantity: quantidade,
            movementType: formulario.movementType,
            observation: formulario.observation.trim() || "Sem observação",
            movementDate: new Date().toISOString()
        };

        setMovimentacoes((lista) => [novaMovimentacao, ...lista]);
        setProdutos((lista) => lista.map((item) => item.id === produto.id
            ? { ...item, stock: item.stock + (formulario.movementType === "ENTRY" ? quantidade : -quantidade) }
            : item));
        setPagina(1);
        fecharModal();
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
                    <span className="mov-cabecalho-icone"><ArrowLeftRight size={27}/></span>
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
                    <span className="mov-resumo-icone entrada"><ArrowDownToLine size={25}/></span>
                    <span><strong>+{resumo.entradas}</strong><small>Entradas hoje</small></span>
                </button>
                <button type="button" onClick={() => abrirMovimentacao("EXIT")}>
                    <span className="mov-resumo-icone saida"><ArrowUpFromLine size={25}/></span>
                    <span><strong>-{resumo.saidas}</strong><small>Saídas hoje</small></span>
                </button>
                <div>
                    <span className="mov-resumo-icone saldo"><Scale size={24}/></span>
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
                        <button type="button" onClick={() => setPagina((valor) => Math.max(1, valor - 1))} disabled={paginaAtual === 1} aria-label="Página anterior"><ChevronLeft size={16}/></button>
                        <strong>Página {paginaAtual} de {totalPaginas}</strong>
                        <button type="button" onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))} disabled={paginaAtual === totalPaginas} aria-label="Próxima página"><ChevronRight size={16}/></button>
                    </div>
                </footer>
            </section>

            {modalAberto && (
                <div className="mov-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && fecharModal()}>
                    <section className="mov-modal" role="dialog" aria-modal="true" aria-labelledby="mov-modal-titulo">
                        <div className="mov-titulo-janela">
                            <strong id="mov-modal-titulo">Nova movimentação</strong>
                            <button type="button" onClick={fecharModal} aria-label="Fechar"><X size={16}/></button>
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
                                            <label className={formulario.movementType === "ENTRY" ? "selecionado entrada" : ""}>
                                                <input type="radio" name="movementType" value="ENTRY" checked={formulario.movementType === "ENTRY"} onChange={(evento) => { setFormulario({ ...formulario, movementType: evento.target.value }); setErro(""); }}/>
                                                <ArrowDownToLine size={21}/><span><strong>Entrada</strong><small>Adicionar ao estoque</small></span>
                                            </label>
                                            <label className={formulario.movementType === "EXIT" ? "selecionado saida" : ""}>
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
                            <strong id="mov-detalhe-titulo">Detalhes da movimentação</strong>
                            <button type="button" onClick={() => setDetalhe(null)} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <dl>
                            <div><dt>Código</dt><dd>#{String(detalhe.id).padStart(4, "0")}</dd></div>
                            <div><dt>Data e hora</dt><dd>{formatarData(detalhe.movementDate)}</dd></div>
                            <div><dt>Produto</dt><dd>{detalhe.productName} ({detalhe.sku})</dd></div>
                            <div><dt>Tipo</dt><dd><span className={`mov-tipo ${detalhe.movementType === "ENTRY" ? "entrada" : "saida"}`}>{detalhe.movementType === "ENTRY" ? "ENTRADA" : "SAÍDA"}</span></dd></div>
                            <div><dt>Quantidade</dt><dd><strong>{detalhe.quantity} unidade(s)</strong></dd></div>
                            <div className="mov-detalhe-largo"><dt>Observação</dt><dd>{detalhe.observation}</dd></div>
                        </dl>
                        <div className="mov-modal-botoes"><button className="mov-button" type="button" onClick={() => setDetalhe(null)}>Fechar</button></div>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Movimentacoes;
