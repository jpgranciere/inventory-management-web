import "./Movimentacoes.css";
import {
    AlertTriangle,
    ArrowDownToLine,
    ArrowUpDown,
    ArrowUpFromLine,
    CalendarClock,
    CalendarRange,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ClipboardCheck,
    Download,
    Eye,
    Filter,
    Hash,
    History,
    Link2,
    ListRestart,
    Package,
    PackageCheck,
    PackageMinus,
    PackagePlus,
    RefreshCw,
    Save,
    Search,
    ShoppingCart,
    Tags,
    X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getProducts, getStockMovements, registerStockMovement } from "../../../data/inventoryStore";

const formularioInicial = { productId: "", movementType: "ENTRY", quantity: "", movementReason: "", observation: "" };

const motivos = {
    SALE: "Venda",
    PURCHASE: "Compra/recebimento",
    RETURN: "Devolução",
    ADJUSTMENT: "Ajuste de inventário",
    LOSS: "Perda",
    DAMAGE: "Avaria",
    INTERNAL_USE: "Uso interno",
    OTHER: "Outro motivo"
};

const motivosPorTipo = {
    ENTRY: ["PURCHASE", "RETURN", "ADJUSTMENT", "OTHER"],
    EXIT: ["LOSS", "DAMAGE", "INTERNAL_USE", "ADJUSTMENT", "OTHER"]
};

const origens = { SALE: "Venda", MANUAL: "Manual" };

function formatarData(data) {
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(data));
}

function codigoMovimento(movimento) {
    return String(movimento.id).padStart(4, "0");
}

function estoqueRegistrado(movimento) {
    return movimento.previousStockQuantity !== null && movimento.resultingStockQuantity !== null;
}

function escaparCsv(valor) {
    return `"${String(valor ?? "").replaceAll('"', '""')}"`;
}

function Movimentacoes() {
    const [parametros, setParametros] = useSearchParams();
    const [movimentacoes, setMovimentacoes] = useState(getStockMovements);
    const [produtos, setProdutos] = useState(getProducts);
    const [busca, setBusca] = useState("");
    const [tipo, setTipo] = useState("TODOS");
    const [origem, setOrigem] = useState("TODAS");
    const [motivo, setMotivo] = useState("TODOS");
    const [periodo, setPeriodo] = useState("TODOS");
    const [dataInicial, setDataInicial] = useState("");
    const [dataFinal, setDataFinal] = useState("");
    const [ordenacao, setOrdenacao] = useState("RECENTES");
    const [pagina, setPagina] = useState(1);
    const [itensPorPagina, setItensPorPagina] = useState(10);
    const [modalAberto, setModalAberto] = useState(false);
    const [confirmando, setConfirmando] = useState(false);
    const [detalhe, setDetalhe] = useState(null);
    const [buscaProduto, setBuscaProduto] = useState("");
    const [formulario, setFormulario] = useState(formularioInicial);
    const [erro, setErro] = useState("");
    const [mensagem, setMensagem] = useState("");

    useEffect(() => {
        function sincronizarDados() {
            setMovimentacoes(getStockMovements());
            setProdutos(getProducts());
        }

        window.addEventListener("storage", sincronizarDados);
        window.addEventListener("inventory-manager:change", sincronizarDados);
        return () => {
            window.removeEventListener("storage", sincronizarDados);
            window.removeEventListener("inventory-manager:change", sincronizarDados);
        };
    }, []);

    useEffect(() => {
        const produtoId = Number(parametros.get("produto"));
        const tipoSolicitado = parametros.get("tipo") === "EXIT" ? "EXIT" : "ENTRY";

        if (!produtoId || !produtos.some((produto) => produto.id === produtoId)) return;

        setFormulario({ ...formularioInicial, productId: String(produtoId), movementType: tipoSolicitado });
        setBuscaProduto("");
        setErro("");
        setConfirmando(false);
        setModalAberto(true);
        setParametros({}, { replace: true });
    }, [parametros, produtos, setParametros]);

    const movimentosFiltrados = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase("pt-BR");
        const agora = new Date();
        const inicioHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());

        const filtrados = movimentacoes.filter((movimento) => {
            const correspondeBusca = !termo || [movimento.productName, movimento.sku, movimento.observation, motivos[movimento.movementReason]]
                .some((campo) => String(campo || "").toLocaleLowerCase("pt-BR").includes(termo));
            const correspondeTipo = tipo === "TODOS" || movimento.movementType === tipo;
            const correspondeOrigem = origem === "TODAS" || movimento.origin === origem;
            const correspondeMotivo = motivo === "TODOS" || movimento.movementReason === motivo;
            const dataMovimento = new Date(movimento.movementDate);
            let correspondePeriodo = true;

            if (periodo === "HOJE") correspondePeriodo = dataMovimento >= inicioHoje;
            if (periodo === "7_DIAS") correspondePeriodo = dataMovimento >= new Date(inicioHoje.getTime() - 6 * 86400000);
            if (periodo === "30_DIAS") correspondePeriodo = dataMovimento >= new Date(inicioHoje.getTime() - 29 * 86400000);
            if (periodo === "PERSONALIZADO") {
                const inicio = dataInicial ? new Date(`${dataInicial}T00:00:00`) : null;
                const fim = dataFinal ? new Date(`${dataFinal}T23:59:59.999`) : null;
                correspondePeriodo = (!inicio || dataMovimento >= inicio) && (!fim || dataMovimento <= fim);
            }

            return correspondeBusca && correspondeTipo && correspondeOrigem && correspondeMotivo && correspondePeriodo;
        });

        return filtrados.sort((a, b) => {
            if (ordenacao === "ANTIGAS") return new Date(a.movementDate) - new Date(b.movementDate);
            if (ordenacao === "MAIOR_QUANTIDADE") return b.quantity - a.quantity;
            if (ordenacao === "MENOR_QUANTIDADE") return a.quantity - b.quantity;
            return new Date(b.movementDate) - new Date(a.movementDate);
        });
    }, [busca, dataFinal, dataInicial, motivo, movimentacoes, ordenacao, origem, periodo, tipo]);

    const resumo = useMemo(() => {
        const entradas = movimentosFiltrados.filter((item) => item.movementType === "ENTRY").reduce((total, item) => total + item.quantity, 0);
        const saidas = movimentosFiltrados.filter((item) => item.movementType === "EXIT").reduce((total, item) => total + item.quantity, 0);
        return {
            entradas,
            saidas,
            saldo: entradas - saidas,
            produtos: new Set(movimentosFiltrados.map((item) => item.productId)).size
        };
    }, [movimentosFiltrados]);

    const produtosFiltrados = useMemo(() => {
        const termo = buscaProduto.trim().toLocaleLowerCase("pt-BR");
        if (!termo) return produtos;
        return produtos.filter((produto) => [produto.name, produto.sku, produto.gtin]
            .some((campo) => String(campo || "").toLocaleLowerCase("pt-BR").includes(termo)));
    }, [buscaProduto, produtos]);

    const produtoSelecionado = produtos.find((produto) => produto.id === Number(formulario.productId));
    const quantidadeInformada = Number(formulario.quantity) || 0;
    const estoqueResultante = produtoSelecionado
        ? produtoSelecionado.stockQuantity + (formulario.movementType === "ENTRY" ? quantidadeInformada : -quantidadeInformada)
        : 0;
    const abaixoDoMinimo = produtoSelecionado && estoqueResultante <= produtoSelecionado.minStockQuantity;
    const observacaoObrigatoria = ["LOSS", "DAMAGE", "ADJUSTMENT", "OTHER"].includes(formulario.movementReason);
    const filtrosAtivos = [Boolean(busca.trim()), tipo !== "TODOS", origem !== "TODAS", motivo !== "TODOS", periodo !== "TODOS"].filter(Boolean).length;
    const totalPaginas = Math.max(1, Math.ceil(movimentosFiltrados.length / itensPorPagina));
    const paginaAtual = Math.min(pagina, totalPaginas);
    const movimentosDaPagina = movimentosFiltrados.slice((paginaAtual - 1) * itensPorPagina, paginaAtual * itensPorPagina);

    function atualizarFiltro(setter, valor) {
        setter(valor);
        setPagina(1);
    }

    function abrirMovimentacao(tipoMovimento = "ENTRY", produtoId = "") {
        setFormulario({ ...formularioInicial, productId: String(produtoId), movementType: tipoMovimento });
        setBuscaProduto("");
        setErro("");
        setConfirmando(false);
        setModalAberto(true);
    }

    function fecharModal() {
        setModalAberto(false);
        setConfirmando(false);
        setErro("");
    }

    function prepararRegistro(evento) {
        evento.preventDefault();
        if (!produtoSelecionado) return setErro("Selecione um produto para continuar.");
        if (!formulario.movementReason) return setErro("Selecione o motivo da movimentação.");
        if (!Number.isInteger(quantidadeInformada) || quantidadeInformada < 1) return setErro("Informe uma quantidade inteira maior que zero.");
        if (formulario.movementType === "EXIT" && quantidadeInformada > produtoSelecionado.stockQuantity) return setErro(`Estoque insuficiente. Disponível: ${produtoSelecionado.stockQuantity} unidade(s).`);
        if (observacaoObrigatoria && !formulario.observation.trim()) return setErro("Informe uma observação para justificar esta movimentação.");
        setErro("");
        setConfirmando(true);
    }

    function registrarMovimentacao() {
        try {
            const movimento = registerStockMovement({
                productId: produtoSelecionado.id,
                movementType: formulario.movementType,
                quantity: quantidadeInformada,
                movementReason: formulario.movementReason,
                observation: formulario.observation
            });
            setMovimentacoes(getStockMovements());
            setProdutos(getProducts());
            setPagina(1);
            fecharModal();
            setMensagem(`Movimentação #${codigoMovimento(movimento)} registrada com sucesso.`);
        } catch (error) {
            setConfirmando(false);
            setErro(error.message);
        }
    }

    function limparFiltros() {
        setBusca("");
        setTipo("TODOS");
        setOrigem("TODAS");
        setMotivo("TODOS");
        setPeriodo("TODOS");
        setDataInicial("");
        setDataFinal("");
        setOrdenacao("RECENTES");
        setPagina(1);
    }

    function exportarCsv() {
        const cabecalho = ["Código", "Data e hora", "Produto", "SKU", "Origem", "Tipo", "Motivo", "Quantidade", "Estoque anterior", "Estoque resultante", "Observação"];
        const linhas = movimentosFiltrados.map((movimento) => [
            `#${codigoMovimento(movimento)}`,
            formatarData(movimento.movementDate),
            movimento.productName,
            movimento.sku,
            origens[movimento.origin],
            movimento.movementType === "ENTRY" ? "Entrada" : "Saída",
            motivos[movimento.movementReason],
            movimento.quantity,
            movimento.previousStockQuantity ?? "Não registrado",
            movimento.resultingStockQuantity ?? "Não registrado",
            movimento.observation
        ]);
        const conteudo = [cabecalho, ...linhas].map((linha) => linha.map(escaparCsv).join(";")).join("\n");
        const endereco = URL.createObjectURL(new Blob([`\ufeff${conteudo}`], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = endereco;
        link.download = `movimentacoes-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(endereco);
    }

    function alterarTipoFormulario(novoTipo) {
        setFormulario({ ...formulario, movementType: novoTipo, movementReason: "" });
        setErro("");
    }

    return (
        <main className="movimentacoes-operacional-page">
            <header className="movimentacoes-operacional-cabecalho">
                <div className="movimentacoes-operacional-identidade"><span><ListRestart size={29}/></span><div><small>CONTROLE DE ESTOQUE · SETOR 02</small><h1>Movimentações</h1><p>Rastreie entradas, saídas e alterações no saldo de cada produto.</p></div></div>
                <div className="movimentacoes-operacional-cabecalho-acoes"><button type="button" onClick={exportarCsv} disabled={!movimentosFiltrados.length}><Download size={18}/> Exportar CSV</button><button className="entrada" type="button" onClick={() => abrirMovimentacao("ENTRY")}><PackagePlus size={18}/> Nova entrada</button><button className="saida" type="button" onClick={() => abrirMovimentacao("EXIT")}><PackageMinus size={18}/> Nova saída</button></div>
            </header>

            {mensagem && <div className="movimentacoes-operacional-mensagem" role="status"><CheckCircle2 size={19}/><span>{mensagem}</span><button type="button" onClick={() => setMensagem("")} aria-label="Fechar mensagem"><X size={16}/></button></div>}

            <section className="movimentacoes-operacional-indicadores" aria-label="Resumo das movimentações filtradas">
                <article><span><PackagePlus size={22}/></span><div><small>ENTRADAS</small><strong>+{resumo.entradas}</strong><p>Unidades adicionadas</p></div></article>
                <article><span><PackageMinus size={22}/></span><div><small>SAÍDAS</small><strong>−{resumo.saidas}</strong><p>Unidades retiradas</p></div></article>
                <article><span><ArrowUpDown size={22}/></span><div><small>SALDO LÍQUIDO</small><strong>{resumo.saldo > 0 ? "+" : ""}{resumo.saldo}</strong><p>Entradas menos saídas</p></div></article>
                <article><span><PackageCheck size={22}/></span><div><small>PRODUTOS MOVIMENTADOS</small><strong>{resumo.produtos}</strong><p>Itens diferentes</p></div></article>
            </section>

            <section className="movimentacoes-operacional-janela movimentacoes-operacional-filtros">
                <header><div><Filter size={19}/><span><small>CONSULTA DO ARQUIVO</small><h2>Filtros e ordenação</h2></span></div><strong>{filtrosAtivos} ATIVO(S)</strong></header>
                <div className="movimentacoes-operacional-filtros-grade">
                    <label className="busca"><span>Pesquisar</span><div><Search size={17}/><input type="search" value={busca} onChange={(evento) => atualizarFiltro(setBusca, evento.target.value)} placeholder="Produto, SKU, motivo ou observação..."/></div></label>
                    <label><span>Tipo</span><select value={tipo} onChange={(evento) => atualizarFiltro(setTipo, evento.target.value)}><option value="TODOS">Todos os tipos</option><option value="ENTRY">Entradas</option><option value="EXIT">Saídas</option></select></label>
                    <label><span>Origem</span><select value={origem} onChange={(evento) => atualizarFiltro(setOrigem, evento.target.value)}><option value="TODAS">Todas as origens</option><option value="MANUAL">Manual</option><option value="SALE">Venda</option></select></label>
                    <label><span>Motivo</span><select value={motivo} onChange={(evento) => atualizarFiltro(setMotivo, evento.target.value)}><option value="TODOS">Todos os motivos</option>{Object.entries(motivos).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}</select></label>
                    <label><span>Período</span><select value={periodo} onChange={(evento) => atualizarFiltro(setPeriodo, evento.target.value)}><option value="TODOS">Todo o período</option><option value="HOJE">Hoje</option><option value="7_DIAS">Últimos 7 dias</option><option value="30_DIAS">Últimos 30 dias</option><option value="PERSONALIZADO">Personalizado</option></select></label>
                    <label><span>Ordenar</span><select value={ordenacao} onChange={(evento) => atualizarFiltro(setOrdenacao, evento.target.value)}><option value="RECENTES">Mais recentes</option><option value="ANTIGAS">Mais antigas</option><option value="MAIOR_QUANTIDADE">Maior quantidade</option><option value="MENOR_QUANTIDADE">Menor quantidade</option></select></label>
                    {periodo === "PERSONALIZADO" && <label><span>Data inicial</span><div className="data"><CalendarRange size={16}/><input type="date" value={dataInicial} max={dataFinal || undefined} onChange={(evento) => atualizarFiltro(setDataInicial, evento.target.value)}/></div></label>}
                    {periodo === "PERSONALIZADO" && <label><span>Data final</span><div className="data"><CalendarRange size={16}/><input type="date" value={dataFinal} min={dataInicial || undefined} onChange={(evento) => atualizarFiltro(setDataFinal, evento.target.value)}/></div></label>}
                    <button className="movimentacoes-operacional-limpar" type="button" onClick={limparFiltros}><RefreshCw size={17}/> Limpar filtros</button>
                </div>
            </section>

            <section className="movimentacoes-operacional-janela movimentacoes-operacional-listagem">
                <header><div><History size={19}/><span><small>RASTREABILIDADE</small><h2>Histórico de movimentações</h2></span></div><strong>{movimentosFiltrados.length} REGISTRO(S)</strong></header>
                <div className="movimentacoes-operacional-tabela-wrap"><table><thead><tr><th>Data</th><th>Produto</th><th>Origem</th><th>Tipo</th><th>Quantidade</th><th>Estoque</th><th>Motivo</th><th>Detalhes</th></tr></thead><tbody>{movimentosDaPagina.map((movimento) => <tr key={movimento.id}><td><strong>{formatarData(movimento.movementDate)}</strong><small>#{codigoMovimento(movimento)}</small></td><td className="produto"><Link to={`/produtos/${movimento.productId}`}>{movimento.productName}</Link><code>{movimento.sku}</code></td><td>{movimento.origin === "SALE" && movimento.referenceId ? <Link className="origem venda" to={`/vendas?venda=${movimento.referenceId}`}><ShoppingCart size={14}/> Venda #{movimento.referenceId}</Link> : <span className="origem manual"><Tags size={14}/> Manual</span>}</td><td><span className={`tipo ${movimento.movementType.toLowerCase()}`}>{movimento.movementType === "ENTRY" ? <ArrowDownToLine size={14}/> : <ArrowUpFromLine size={14}/>} {movimento.movementType === "ENTRY" ? "ENTRADA" : "SAÍDA"}</span></td><td className={`quantidade ${movimento.movementType.toLowerCase()}`}>{movimento.movementType === "ENTRY" ? "+" : "−"}{movimento.quantity} un.</td><td className="estoque"><div className="estoque-conteudo">{estoqueRegistrado(movimento) ? <><strong>{movimento.previousStockQuantity}</strong><span>→</span><strong>{movimento.resultingStockQuantity}</strong></> : <small>Não registrado</small>}</div></td><td><strong>{motivos[movimento.movementReason]}</strong><small className="observacao" title={movimento.observation}>{movimento.observation}</small></td><td><button className="detalhes" type="button" onClick={() => setDetalhe(movimento)} aria-label={`Ver movimentação ${movimento.id}`}><Eye size={17}/></button></td></tr>)}{!movimentosDaPagina.length && <tr><td className="movimentacoes-operacional-vazio" colSpan="8"><History size={31}/><strong>Nenhuma movimentação encontrada</strong><span>Ajuste os filtros ou registre uma movimentação.</span></td></tr>}</tbody></table></div>

                <div className="movimentacoes-operacional-cartoes">{movimentosDaPagina.map((movimento) => <article key={`cartao-${movimento.id}`}><header><div><span>#{codigoMovimento(movimento)}</span><strong>{formatarData(movimento.movementDate)}</strong></div><b className={movimento.movementType.toLowerCase()}>{movimento.movementType === "ENTRY" ? "+" : "−"}{movimento.quantity} un.</b></header><div className="corpo"><Link className="produto" to={`/produtos/${movimento.productId}`}><Package size={17}/><span><strong>{movimento.productName}</strong><code>{movimento.sku}</code></span></Link><p><small>ORIGEM</small>{movimento.origin === "SALE" && movimento.referenceId ? <Link to={`/vendas?venda=${movimento.referenceId}`}>Venda #{movimento.referenceId}</Link> : <strong>Manual</strong>}</p><p><small>MOTIVO</small><strong>{motivos[movimento.movementReason]}</strong></p><p><small>ESTOQUE</small><strong>{estoqueRegistrado(movimento) ? `${movimento.previousStockQuantity} → ${movimento.resultingStockQuantity}` : "Não registrado"}</strong></p></div><footer><button type="button" onClick={() => setDetalhe(movimento)}><Eye size={17}/> Ver detalhes</button></footer></article>)}{!movimentosDaPagina.length && <div className="vazio"><History size={31}/><strong>Nenhuma movimentação encontrada</strong></div>}</div>

                <footer className="movimentacoes-operacional-paginacao"><label><span>Exibir</span><select value={itensPorPagina} onChange={(evento) => { setItensPorPagina(Number(evento.target.value)); setPagina(1); }}><option value="10">10</option><option value="25">25</option><option value="50">50</option></select><span>por página</span></label><span>Mostrando {movimentosDaPagina.length} de {movimentosFiltrados.length}</span><div><button type="button" disabled={paginaAtual === 1} onClick={() => setPagina((valor) => Math.max(1, valor - 1))} aria-label="Página anterior"><ChevronLeft size={18}/></button><strong>Página {paginaAtual} de {totalPaginas}</strong><button type="button" disabled={paginaAtual === totalPaginas} onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))} aria-label="Próxima página"><ChevronRight size={18}/></button></div></footer>
            </section>

            {modalAberto && <div className="movimentacoes-operacional-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && fecharModal()}><section className="movimentacoes-operacional-modal" role="dialog" aria-modal="true" aria-labelledby="mov-modal-titulo"><header><div>{formulario.movementType === "ENTRY" ? <PackagePlus size={20}/> : <PackageMinus size={20}/>}<span><small>MOVIMENTAÇÃO MANUAL</small><strong id="mov-modal-titulo">Nova {formulario.movementType === "ENTRY" ? "entrada" : "saída"}</strong></span></div><button type="button" onClick={fecharModal} aria-label="Fechar"><X size={18}/></button></header><form onSubmit={prepararRegistro}>
                <div className="movimentacoes-operacional-tipo-escolha"><button className={formulario.movementType === "ENTRY" ? "selecionado entrada" : ""} type="button" onClick={() => alterarTipoFormulario("ENTRY")}><ArrowDownToLine size={21}/><span><strong>Entrada</strong><small>Adicionar ao estoque</small></span></button><button className={formulario.movementType === "EXIT" ? "selecionado saida" : ""} type="button" onClick={() => alterarTipoFormulario("EXIT")}><ArrowUpFromLine size={21}/><span><strong>Saída</strong><small>Retirar do estoque</small></span></button></div>
                <label className="movimentacoes-operacional-campo"><span>Buscar produto</span><div className="com-icone"><Search size={17}/><input value={buscaProduto} onChange={(evento) => setBuscaProduto(evento.target.value)} placeholder="Nome, SKU ou GTIN..."/></div></label>
                <label className="movimentacoes-operacional-campo"><span>Produto *</span><select required value={formulario.productId} onChange={(evento) => { setFormulario({ ...formulario, productId: evento.target.value }); setErro(""); }}><option value="">Selecione um produto...</option>{produtosFiltrados.map((produto) => <option key={produto.id} value={produto.id}>{produto.name} — {produto.sku} — {produto.stockQuantity} un.</option>)}</select></label>
                <div className="movimentacoes-operacional-form-grade"><label className="movimentacoes-operacional-campo"><span>Motivo *</span><select required value={formulario.movementReason} onChange={(evento) => { setFormulario({ ...formulario, movementReason: evento.target.value }); setErro(""); }}><option value="">Selecione...</option>{motivosPorTipo[formulario.movementType].map((valor) => <option key={valor} value={valor}>{motivos[valor]}</option>)}</select></label><label className="movimentacoes-operacional-campo"><span>Quantidade *</span><input required type="number" min="1" step="1" value={formulario.quantity} onChange={(evento) => { setFormulario({ ...formulario, quantity: evento.target.value }); setErro(""); }} placeholder="0"/></label></div>
                {produtoSelecionado && <div className={`movimentacoes-operacional-previa ${abaixoDoMinimo && quantidadeInformada ? "alerta" : ""}`}><div><small>ESTOQUE ATUAL</small><strong>{produtoSelecionado.stockQuantity}</strong></div><span>{formulario.movementType === "ENTRY" ? "+" : "−"} {quantidadeInformada}</span><div><small>NOVO ESTOQUE</small><strong>{estoqueResultante}</strong></div>{abaixoDoMinimo && quantidadeInformada > 0 && <p><AlertTriangle size={17}/> O estoque ficará no mínimo ou abaixo dele ({produtoSelecionado.minStockQuantity} un.).</p>}</div>}
                <label className="movimentacoes-operacional-campo observacao"><span>Observação {observacaoObrigatoria ? "*" : ""}</span><textarea required={observacaoObrigatoria} rows="3" maxLength="255" value={formulario.observation} onChange={(evento) => setFormulario({ ...formulario, observation: evento.target.value })} placeholder="Nota fiscal, fornecedor ou justificativa..."/><small>{formulario.observation.length}/255</small></label>
                {erro && <p className="movimentacoes-operacional-erro"><AlertTriangle size={17}/>{erro}</p>}
                <div className="movimentacoes-operacional-modal-acoes"><button type="button" onClick={fecharModal}>Cancelar</button><button className="confirmar" type="submit"><Save size={17}/> Revisar movimentação</button></div>
            </form></section></div>}

            {confirmando && produtoSelecionado && <div className="movimentacoes-operacional-modal-fundo confirmacao"><section className="movimentacoes-operacional-confirmacao" role="alertdialog" aria-modal="true" aria-labelledby="mov-confirmar-titulo"><header><ClipboardCheck size={22}/><div><small>CONFIRMAÇÃO OBRIGATÓRIA</small><strong id="mov-confirmar-titulo">Confirmar movimentação</strong></div></header><div className="conteudo"><p>Confira o impacto antes de registrar. Esta operação permanecerá no histórico.</p><dl><div><dt>Produto</dt><dd>{produtoSelecionado.name}<small>{produtoSelecionado.sku}</small></dd></div><div><dt>Tipo e motivo</dt><dd>{formulario.movementType === "ENTRY" ? "Entrada" : "Saída"}<small>{motivos[formulario.movementReason]}</small></dd></div><div><dt>Quantidade</dt><dd className={formulario.movementType.toLowerCase()}>{formulario.movementType === "ENTRY" ? "+" : "−"}{quantidadeInformada} un.</dd></div><div><dt>Alteração do estoque</dt><dd>{produtoSelecionado.stockQuantity} → {estoqueResultante}</dd></div></dl><div className="movimentacoes-operacional-modal-acoes"><button type="button" onClick={() => setConfirmando(false)}>Voltar e corrigir</button><button className="confirmar" type="button" onClick={registrarMovimentacao}><CheckCircle2 size={17}/> Confirmar registro</button></div></div></section></div>}

            {detalhe && <div className="movimentacoes-operacional-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setDetalhe(null)}><section className="movimentacoes-operacional-modal detalhe" role="dialog" aria-modal="true" aria-labelledby="mov-detalhe-titulo"><header><div><History size={20}/><span><small>REGISTRO IMUTÁVEL</small><strong id="mov-detalhe-titulo">Movimentação #{codigoMovimento(detalhe)}</strong></span></div><button type="button" onClick={() => setDetalhe(null)} aria-label="Fechar"><X size={18}/></button></header><div className="movimentacoes-operacional-detalhe-conteudo"><div className={`destaque ${detalhe.movementType.toLowerCase()}`}><span>{detalhe.movementType === "ENTRY" ? <ArrowDownToLine size={27}/> : <ArrowUpFromLine size={27}/>}</span><div><small>PRODUTO MOVIMENTADO</small><strong>{detalhe.productName}</strong><code>{detalhe.sku}</code></div><b>{detalhe.movementType === "ENTRY" ? "ENTRADA" : "SAÍDA"}</b></div><dl className="grade"><div><dt><CalendarClock size={15}/> Data e hora</dt><dd>{formatarData(detalhe.movementDate)}</dd></div><div><dt><Tags size={15}/> Origem</dt><dd>{origens[detalhe.origin]}</dd></div><div><dt><Package size={15}/> Quantidade</dt><dd>{detalhe.movementType === "ENTRY" ? "+" : "−"}{detalhe.quantity} unidade(s)</dd></div><div><dt><ArrowUpDown size={15}/> Estoque</dt><dd>{estoqueRegistrado(detalhe) ? `${detalhe.previousStockQuantity} → ${detalhe.resultingStockQuantity}` : "Não registrado"}</dd></div><div><dt><Hash size={15}/> Motivo</dt><dd>{motivos[detalhe.movementReason]}</dd></div><div><dt><Link2 size={15}/> Referência</dt><dd>{detalhe.origin === "SALE" && detalhe.referenceId ? `Venda #${detalhe.referenceId}` : "Movimentação manual"}</dd></div></dl><div className="observacao"><small>OBSERVAÇÃO</small><p>{detalhe.observation || "Sem observação informada."}</p></div><div className="links"><Link to={`/produtos/${detalhe.productId}`}><Package size={17}/> Abrir produto</Link>{detalhe.origin === "SALE" && detalhe.referenceId && <Link to={`/vendas?venda=${detalhe.referenceId}`}><ShoppingCart size={17}/> Abrir venda</Link>}</div><div className="movimentacoes-operacional-modal-acoes"><button className="confirmar" type="button" onClick={() => setDetalhe(null)}>Fechar detalhes</button></div></div></section></div>}
        </main>
    );
}

export default Movimentacoes;
