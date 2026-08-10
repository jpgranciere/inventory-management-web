import "./Caixa.css";
import {
    AlertTriangle,
    ArrowDownToLine,
    ArrowRight,
    ArrowUpFromLine,
    Banknote,
    CheckCircle2,
    CircleDollarSign,
    Clock3,
    Eye,
    Landmark,
    LockKeyhole,
    Minus,
    Play,
    Plus,
    Printer,
    ReceiptText,
    ScanBarcode,
    Scale,
    Wallet,
    X
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    closeCashRegister,
    getCashRegisterClosings,
    getCashRegisterSummary,
    getCashTransactions,
    getOpenCashRegister,
    getSales,
    openCashRegister,
    registerCashTransaction
} from "../../../data/inventoryStore";
import { converterCampoMonetario, formatarCampoMonetario, formatarValorParaCampo } from "../../../utils/moneyInput";

const resumoVazio = {
    totalPix: 0,
    totalCash: 0,
    totalDebit: 0,
    totalCredit: 0,
    totalAmount: 0,
    salesCount: 0,
    supplies: 0,
    withdrawals: 0,
    expectedCashBalance: 0
};

const nomesPagamento = {
    PIX: "PIX",
    CASH: "Dinheiro",
    DEBIT_CARD: "Débito",
    CREDIT_CARD: "Crédito"
};

function moeda(valor = 0) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function dataHora(valor) {
    if (!valor) return "--";
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(valor));
}

function codigoVenda(venda) {
    return String(venda.id).padStart(4, "0");
}

function dadosConferencia(fechamento) {
    const contado = fechamento.countedCashBalance ?? fechamento.expectedCashBalance ?? 0;
    const diferenca = fechamento.cashDifference ?? contado - (fechamento.expectedCashBalance ?? 0);
    const status = fechamento.reconciliationStatus
        ?? (Math.abs(diferenca) < 0.01 ? "MATCHED" : diferenca > 0 ? "SURPLUS" : "SHORTAGE");
    return { contado, diferenca, status };
}

function rotuloConferencia(status) {
    if (status === "SURPLUS") return "SOBRA";
    if (status === "SHORTAGE") return "FALTA";
    return "CONFERIDO";
}

function Caixa() {
    const [caixa, setCaixa] = useState(getOpenCashRegister);
    const [fechamentos, setFechamentos] = useState(getCashRegisterClosings);
    const [transacoes, setTransacoes] = useState(getCashTransactions);
    const [vendas] = useState(getSales);
    const [modalFechamento, setModalFechamento] = useState(false);
    const [modalOperacao, setModalOperacao] = useState(null);
    const [fechamentoDetalhado, setFechamentoDetalhado] = useState(null);
    const [valorAbertura, setValorAbertura] = useState("0,00");
    const [valorOperacao, setValorOperacao] = useState("0,00");
    const [motivoOperacao, setMotivoOperacao] = useState("");
    const [valorContado, setValorContado] = useState("0,00");
    const [justificativaDiferenca, setJustificativaDiferenca] = useState("");
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState("");

    const caixaAberto = Boolean(caixa);
    const resumo = caixa ? getCashRegisterSummary(caixa.id) : resumoVazio;
    const valorContadoNumero = converterCampoMonetario(valorContado);
    const diferencaFechamento = Math.round((valorContadoNumero - resumo.expectedCashBalance + Number.EPSILON) * 100) / 100;
    const statusFechamento = Math.abs(diferencaFechamento) < 0.01
        ? "MATCHED"
        : diferencaFechamento > 0 ? "SURPLUS" : "SHORTAGE";

    const linhaDoTempo = useMemo(() => {
        if (!caixa) return [];

        const eventosVendas = vendas
            .filter((venda) => venda.cashRegisterId === caixa.id)
            .map((venda) => {
                const impactoDinheiro = venda.payments
                    .filter((pagamento) => pagamento.paymentMethod === "CASH")
                    .reduce((soma, pagamento) => soma + pagamento.amount, 0);
                return {
                    id: `venda-${venda.id}`,
                    tipo: "SALE",
                    data: venda.createdAt,
                    titulo: `Venda #${codigoVenda(venda)}`,
                    descricao: venda.payments.map((pagamento) => nomesPagamento[pagamento.paymentMethod]).join(" + "),
                    valorTotal: venda.total,
                    impactoDinheiro
                };
            });

        const eventosTransacoes = transacoes
            .filter((transacao) => transacao.cashRegisterId === caixa.id)
            .map((transacao) => ({
                id: `transacao-${transacao.id}`,
                tipo: transacao.type,
                data: transacao.createdAt,
                titulo: transacao.type === "SUPPLY" ? "Suprimento" : "Sangria",
                descricao: transacao.reason,
                valorTotal: transacao.amount,
                impactoDinheiro: transacao.type === "SUPPLY" ? transacao.amount : -transacao.amount
            }));

        return [
            ...eventosVendas,
            ...eventosTransacoes,
            {
                id: `abertura-${caixa.id}`,
                tipo: "OPENING",
                data: caixa.openedAt,
                titulo: `Abertura do caixa #${caixa.id}`,
                descricao: "Saldo inicial informado na abertura",
                valorTotal: caixa.openingBalance,
                impactoDinheiro: caixa.openingBalance
            }
        ].sort((a, b) => new Date(b.data) - new Date(a.data));
    }, [caixa, transacoes, vendas]);

    function abrirFechamento() {
        setValorContado(formatarValorParaCampo(resumo.expectedCashBalance));
        setJustificativaDiferenca("");
        setErro("");
        setModalFechamento(true);
    }

    function abrirOperacao(tipo) {
        setModalOperacao(tipo);
        setValorOperacao("0,00");
        setMotivoOperacao("");
        setErro("");
    }

    function confirmarOperacao(evento) {
        evento.preventDefault();
        try {
            const transacao = registerCashTransaction({
                cashTransactionType: modalOperacao,
                amount: converterCampoMonetario(valorOperacao),
                reason: motivoOperacao
            });
            setTransacoes((lista) => [transacao, ...lista]);
            setModalOperacao(null);
            setMensagem(`${transacao.type === "SUPPLY" ? "Suprimento" : "Sangria"} de ${moeda(transacao.amount)} registrado com sucesso.`);
            setErro("");
        } catch (error) {
            setErro(error.message);
        }
    }

    function confirmarFechamento(evento) {
        evento.preventDefault();
        try {
            const fechamento = closeCashRegister(caixa.id, {
                countedCashBalance: valorContadoNumero,
                discrepancyReason: justificativaDiferenca
            });
            setFechamentos((lista) => [fechamento, ...lista]);
            setCaixa(null);
            setModalFechamento(false);
            setFechamentoDetalhado(fechamento);
            setMensagem(`Caixa #${fechamento.cashRegisterId} fechado e conferido com sucesso.`);
            setErro("");
        } catch (error) {
            setErro(error.message);
        }
    }

    function abrirNovoCaixa(evento) {
        evento.preventDefault();
        try {
            const valor = converterCampoMonetario(valorAbertura);
            const novoCaixa = openCashRegister(valor);
            setCaixa(novoCaixa);
            setMensagem(`Caixa #${novoCaixa.id} aberto com sucesso.`);
            setErro("");
            setValorAbertura("0,00");
        } catch (error) {
            setErro(error.message);
        }
    }

    return (
        <main className="caixa-operacional-page">
            <header className="caixa-operacional-cabecalho">
                <div className="caixa-operacional-identidade">
                    <span><Landmark size={29}/></span>
                    <div>
                        <small>CONTROLE FINANCEIRO · SETOR 04</small>
                        <h1>Operação de caixa</h1>
                        <p>Abertura, movimentação, conferência e fechamento da sessão.</p>
                    </div>
                </div>
                <div className="caixa-operacional-cabecalho-acoes">
                    <span className={`caixa-operacional-status ${caixaAberto ? "aberto" : "fechado"}`}>
                        <i/> Caixa {caixaAberto ? `#${caixa.id} aberto` : "fechado"}
                    </span>
                    <Link to="/pdv"><ScanBarcode size={18}/> Abrir PDV</Link>
                </div>
            </header>

            {mensagem && (
                <div className="caixa-operacional-mensagem" role="status">
                    <CheckCircle2 size={19}/><span>{mensagem}</span>
                    <button type="button" onClick={() => setMensagem("")} aria-label="Fechar mensagem"><X size={16}/></button>
                </div>
            )}
            {erro && !modalFechamento && !modalOperacao && (
                <div className="caixa-operacional-mensagem erro" role="alert">
                    <AlertTriangle size={19}/><span>{erro}</span>
                    <button type="button" onClick={() => setErro("")} aria-label="Fechar erro"><X size={16}/></button>
                </div>
            )}

            <section className={`caixa-operacional-sessao ${caixaAberto ? "aberto" : "fechado"}`}>
                <div className="caixa-operacional-sessao-principal">
                    <span className="caixa-operacional-sessao-icone"><Wallet size={30}/></span>
                    <div>
                        <small>SESSÃO ATUAL</small>
                        <h2>{caixaAberto ? `Caixa #${caixa.id} em operação` : "Nenhum caixa aberto"}</h2>
                        <p>{caixaAberto ? `Aberto em ${dataHora(caixa.openedAt)}` : "Abra uma sessão para liberar vendas e movimentos em dinheiro."}</p>
                    </div>
                </div>
                {caixaAberto ? (
                    <button type="button" onClick={abrirFechamento}><LockKeyhole size={18}/> Conferir e fechar</button>
                ) : (
                    <form className="caixa-operacional-abertura" onSubmit={abrirNovoCaixa}>
                        <div className="caixa-operacional-abertura-campo">
                            <label htmlFor="caixa-saldo-abertura">Saldo de abertura</label>
                            <div className="caixa-operacional-abertura-valor"><span>R$</span><input id="caixa-saldo-abertura" required inputMode="numeric" value={valorAbertura} onChange={(evento) => setValorAbertura(formatarCampoMonetario(evento.target.value))}/></div>
                        </div>
                        <button type="submit"><Play size={17}/> Abrir caixa</button>
                    </form>
                )}
            </section>

            <section className="caixa-operacional-indicadores" aria-label="Indicadores do caixa atual">
                <article><span><Banknote size={21}/></span><div><small>DINHEIRO ESPERADO</small><strong>{moeda(resumo.expectedCashBalance)}</strong><p>Valor físico calculado</p></div></article>
                <article><span><ReceiptText size={21}/></span><div><small>VENDAS DA SESSÃO</small><strong>{resumo.salesCount}</strong><p>{moeda(resumo.totalAmount)} faturados</p></div></article>
                <article><span><ArrowDownToLine size={21}/></span><div><small>SUPRIMENTOS</small><strong>+ {moeda(resumo.supplies)}</strong><p>Entradas manuais</p></div></article>
                <article><span><ArrowUpFromLine size={21}/></span><div><small>SANGRIAS</small><strong>− {moeda(resumo.withdrawals)}</strong><p>Retiradas manuais</p></div></article>
            </section>

            {caixaAberto && (
                <div className="caixa-operacional-grade">
                    <section className="caixa-operacional-janela caixa-operacional-composicao">
                        <header><div><CircleDollarSign size={19}/><span><small>CONFERÊNCIA CONTÍNUA</small><h2>Composição da gaveta</h2></span></div></header>
                        <div className="caixa-operacional-equacao">
                            <div><small>ABERTURA</small><strong>{moeda(caixa.openingBalance)}</strong></div>
                            <Plus size={20}/>
                            <div><small>VENDAS EM DINHEIRO</small><strong>{moeda(resumo.totalCash)}</strong></div>
                            <Plus size={20}/>
                            <div><small>SUPRIMENTOS</small><strong>{moeda(resumo.supplies)}</strong></div>
                            <Minus size={20}/>
                            <div><small>SANGRIAS</small><strong>{moeda(resumo.withdrawals)}</strong></div>
                            <ArrowRight size={22}/>
                            <div className="resultado"><small>SALDO ESPERADO</small><strong>{moeda(resumo.expectedCashBalance)}</strong></div>
                        </div>
                        <div className="caixa-operacional-pagamentos">
                            <div><span>PIX</span><strong>{moeda(resumo.totalPix)}</strong></div>
                            <div><span>DÉBITO</span><strong>{moeda(resumo.totalDebit)}</strong></div>
                            <div><span>CRÉDITO</span><strong>{moeda(resumo.totalCredit)}</strong></div>
                            <div><span>DINHEIRO</span><strong>{moeda(resumo.totalCash)}</strong></div>
                        </div>
                    </section>

                    <section className="caixa-operacional-janela caixa-operacional-acoes">
                        <header><div><Scale size={19}/><span><small>CONTROLE DA GAVETA</small><h2>Operações</h2></span></div></header>
                        <div className="caixa-operacional-acoes-conteudo">
                            <p>Registre toda entrada ou retirada manual para manter a conferência correta.</p>
                            <button className="suprimento" type="button" onClick={() => abrirOperacao("SUPPLY")}><ArrowDownToLine size={19}/><span><strong>Registrar suprimento</strong><small>Adicionar dinheiro</small></span></button>
                            <button className="sangria" type="button" onClick={() => abrirOperacao("WITHDRAWAL")}><ArrowUpFromLine size={19}/><span><strong>Registrar sangria</strong><small>Retirar dinheiro</small></span></button>
                            <button className="fechamento" type="button" onClick={abrirFechamento}><LockKeyhole size={19}/><span><strong>Conferir e fechar</strong><small>Encerrar esta sessão</small></span></button>
                        </div>
                    </section>
                </div>
            )}

            {caixaAberto && (
                <section className="caixa-operacional-janela caixa-operacional-linha-tempo">
                    <header>
                        <div><Clock3 size={19}/><span><small>REGISTRO CRONOLÓGICO</small><h2>Linha do tempo da sessão</h2></span></div>
                        <strong>{linhaDoTempo.length} EVENTOS</strong>
                    </header>
                    <div className="caixa-operacional-eventos">
                        {linhaDoTempo.map((evento) => (
                            <article className={evento.tipo.toLowerCase()} key={evento.id}>
                                <span className="caixa-operacional-evento-icone">
                                    {evento.tipo === "SALE" && <ReceiptText size={19}/>}
                                    {evento.tipo === "SUPPLY" && <ArrowDownToLine size={19}/>}
                                    {evento.tipo === "WITHDRAWAL" && <ArrowUpFromLine size={19}/>}
                                    {evento.tipo === "OPENING" && <Play size={19}/>}
                                </span>
                                <div className="caixa-operacional-evento-texto"><strong>{evento.titulo}</strong><span>{evento.descricao}</span></div>
                                <time dateTime={evento.data}>{dataHora(evento.data)}</time>
                                <div className="caixa-operacional-evento-valores">
                                    {evento.tipo === "SALE" && <span>Total {moeda(evento.valorTotal)}</span>}
                                    <strong className={evento.impactoDinheiro < 0 ? "negativo" : evento.impactoDinheiro > 0 ? "positivo" : "neutro"}>
                                        {evento.impactoDinheiro > 0 ? "+ " : evento.impactoDinheiro < 0 ? "− " : ""}{moeda(Math.abs(evento.impactoDinheiro))}
                                    </strong>
                                    <small>IMPACTO EM DINHEIRO</small>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>
            )}

            <section className="caixa-operacional-janela caixa-operacional-historico">
                <header>
                    <div><Landmark size={19}/><span><small>ARQUIVO DE CONFERÊNCIA</small><h2>Fechamentos anteriores</h2></span></div>
                    <strong>{fechamentos.length} REGISTROS</strong>
                </header>
                <div className="caixa-operacional-tabela">
                    <table>
                        <thead><tr><th>Caixa</th><th>Fechamento</th><th>Vendas</th><th>Esperado</th><th>Contado</th><th>Diferença</th><th>Conferência</th><th aria-label="Ações"/></tr></thead>
                        <tbody>
                            {fechamentos.map((fechamento) => {
                                const conferencia = dadosConferencia(fechamento);
                                return (
                                    <tr key={fechamento.id}>
                                        <td><strong>#{fechamento.cashRegisterId}</strong></td>
                                        <td><strong>{dataHora(fechamento.closedAt)}</strong><small>{fechamento.salesCount} venda(s)</small></td>
                                        <td>{moeda(fechamento.totalAmount)}</td>
                                        <td>{moeda(fechamento.expectedCashBalance)}</td>
                                        <td><strong>{moeda(conferencia.contado)}</strong></td>
                                        <td className={conferencia.status === "MATCHED" ? "neutro" : conferencia.status === "SURPLUS" ? "positivo" : "negativo"}>{conferencia.diferenca > 0 ? "+ " : ""}{moeda(conferencia.diferenca)}</td>
                                        <td><span className={`caixa-operacional-conferencia ${conferencia.status.toLowerCase()}`}>{rotuloConferencia(conferencia.status)}</span></td>
                                        <td><button type="button" onClick={() => setFechamentoDetalhado(fechamento)} aria-label={`Ver detalhes e imprimir fechamento do caixa ${fechamento.cashRegisterId}`}><Eye size={17}/> Detalhes e impressão</button></td>
                                    </tr>
                                );
                            })}
                            {!fechamentos.length && <tr><td className="caixa-operacional-vazio" colSpan="8">Nenhum fechamento registrado neste navegador.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>

            {modalFechamento && caixa && (
                <div className="caixa-operacional-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setModalFechamento(false)}>
                    <section className="caixa-operacional-modal caixa-operacional-modal-fechamento" role="dialog" aria-modal="true" aria-labelledby="caixa-fechamento-titulo">
                        <header><div><LockKeyhole size={20}/><span><small>CONFERÊNCIA OBRIGATÓRIA</small><strong id="caixa-fechamento-titulo">Fechar caixa #{caixa.id}</strong></span></div><button type="button" onClick={() => setModalFechamento(false)} aria-label="Fechar"><X size={18}/></button></header>
                        <form onSubmit={confirmarFechamento}>
                            <div className="caixa-operacional-fechamento-resumo">
                                <div><small>SALDO ESPERADO</small><strong>{moeda(resumo.expectedCashBalance)}</strong><span>Abertura + dinheiro + suprimentos − sangrias</span></div>
                                <ArrowRight size={24}/>
                                <label><span>VALOR CONTADO NA GAVETA</span><div><strong>R$</strong><input autoFocus required inputMode="numeric" value={valorContado} onChange={(evento) => setValorContado(formatarCampoMonetario(evento.target.value))}/></div></label>
                            </div>

                            <div className={`caixa-operacional-diferenca ${statusFechamento.toLowerCase()}`}>
                                <div><Scale size={24}/><span><small>RESULTADO DA CONFERÊNCIA</small><strong>{rotuloConferencia(statusFechamento)}</strong></span></div>
                                <strong>{diferencaFechamento > 0 ? "+ " : ""}{moeda(diferencaFechamento)}</strong>
                            </div>

                            {statusFechamento !== "MATCHED" && (
                                <label className="caixa-operacional-campo">
                                    <span>Justificativa da diferença <b>OBRIGATÓRIA</b></span>
                                    <textarea required maxLength="255" rows="3" value={justificativaDiferenca} onChange={(evento) => setJustificativaDiferenca(evento.target.value)} placeholder="Descreva o motivo provável da sobra ou falta"/>
                                    <small>{justificativaDiferenca.length}/255</small>
                                </label>
                            )}

                            {erro && <div className="caixa-operacional-modal-erro" role="alert"><AlertTriangle size={17}/><span>{erro}</span></div>}
                            <p className="caixa-operacional-alerta"><AlertTriangle size={19}/> Ao confirmar, o PDV será bloqueado até a abertura de uma nova sessão.</p>
                            <div className="caixa-operacional-modal-acoes"><button type="button" onClick={() => setModalFechamento(false)}>Cancelar</button><button className="confirmar" type="submit"><LockKeyhole size={17}/> Confirmar fechamento</button></div>
                        </form>
                    </section>
                </div>
            )}

            {modalOperacao && caixa && (
                <div className="caixa-operacional-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setModalOperacao(null)}>
                    <section className="caixa-operacional-modal caixa-operacional-modal-operacao" role="dialog" aria-modal="true" aria-labelledby="caixa-operacao-titulo">
                        <header><div>{modalOperacao === "SUPPLY" ? <ArrowDownToLine size={20}/> : <ArrowUpFromLine size={20}/>}<span><small>CAIXA #{caixa.id}</small><strong id="caixa-operacao-titulo">Registrar {modalOperacao === "SUPPLY" ? "suprimento" : "sangria"}</strong></span></div><button type="button" onClick={() => setModalOperacao(null)} aria-label="Fechar"><X size={18}/></button></header>
                        <form onSubmit={confirmarOperacao}>
                            <div className={`caixa-operacional-operacao-identidade ${modalOperacao.toLowerCase()}`}>
                                <Banknote size={28}/><div><strong>{modalOperacao === "SUPPLY" ? "Entrada de dinheiro" : "Retirada de dinheiro"}</strong><span>{modalOperacao === "SUPPLY" ? "O valor será somado à gaveta." : `Disponível para retirada: ${moeda(resumo.expectedCashBalance)}.`}</span></div>
                            </div>
                            {erro && <div className="caixa-operacional-modal-erro" role="alert"><AlertTriangle size={17}/><span>{erro}</span></div>}
                            <label className="caixa-operacional-campo"><span>Valor</span><div><strong>R$</strong><input autoFocus required inputMode="numeric" value={valorOperacao} onChange={(evento) => setValorOperacao(formatarCampoMonetario(evento.target.value))}/></div></label>
                            <label className="caixa-operacional-campo"><span>Motivo</span><textarea required maxLength="255" rows="3" value={motivoOperacao} onChange={(evento) => setMotivoOperacao(evento.target.value)} placeholder="Descreva o motivo da operação"/><small>{motivoOperacao.length}/255</small></label>
                            <div className="caixa-operacional-modal-acoes"><button type="button" onClick={() => setModalOperacao(null)}>Cancelar</button><button className="confirmar" type="submit">Confirmar {modalOperacao === "SUPPLY" ? "suprimento" : "sangria"}</button></div>
                        </form>
                    </section>
                </div>
            )}

            {fechamentoDetalhado && (
                <div className="caixa-operacional-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setFechamentoDetalhado(null)}>
                    <section className="caixa-operacional-modal caixa-operacional-modal-detalhes" role="dialog" aria-modal="true" aria-labelledby="caixa-detalhes-titulo">
                        <header><div><Landmark size={20}/><span><small>REGISTRO ENCERRADO</small><strong id="caixa-detalhes-titulo">Fechamento do caixa #{fechamentoDetalhado.cashRegisterId}</strong></span></div><button type="button" onClick={() => setFechamentoDetalhado(null)} aria-label="Fechar"><X size={18}/></button></header>
                        <div className="caixa-operacional-detalhes-conteudo">
                            <div className="caixa-operacional-detalhes-destaque">
                                <div><small>FECHADO EM</small><strong>{dataHora(fechamentoDetalhado.closedAt)}</strong></div>
                                <span className={`caixa-operacional-conferencia ${dadosConferencia(fechamentoDetalhado).status.toLowerCase()}`}>{rotuloConferencia(dadosConferencia(fechamentoDetalhado).status)}</span>
                            </div>
                            <dl className="caixa-operacional-detalhes-grade">
                                <div><dt>Saldo de abertura</dt><dd>{moeda(fechamentoDetalhado.openingBalance)}</dd></div>
                                <div><dt>Vendas vinculadas</dt><dd>{fechamentoDetalhado.salesCount}</dd></div>
                                <div><dt>PIX</dt><dd>{moeda(fechamentoDetalhado.totalPix)}</dd></div>
                                <div><dt>Dinheiro</dt><dd>{moeda(fechamentoDetalhado.totalCash)}</dd></div>
                                <div><dt>Débito</dt><dd>{moeda(fechamentoDetalhado.totalDebit)}</dd></div>
                                <div><dt>Crédito</dt><dd>{moeda(fechamentoDetalhado.totalCredit)}</dd></div>
                                <div><dt>Suprimentos</dt><dd className="positivo">+ {moeda(fechamentoDetalhado.supplies)}</dd></div>
                                <div><dt>Sangrias</dt><dd className="negativo">− {moeda(fechamentoDetalhado.withdrawals)}</dd></div>
                            </dl>
                            <dl className="caixa-operacional-detalhes-conferencia">
                                <div><dt>Saldo esperado</dt><dd>{moeda(fechamentoDetalhado.expectedCashBalance)}</dd></div>
                                <div><dt>Saldo contado</dt><dd>{moeda(dadosConferencia(fechamentoDetalhado).contado)}</dd></div>
                                <div><dt>Diferença</dt><dd>{dadosConferencia(fechamentoDetalhado).diferenca > 0 ? "+ " : ""}{moeda(dadosConferencia(fechamentoDetalhado).diferenca)}</dd></div>
                            </dl>
                            {fechamentoDetalhado.discrepancyReason && <div className="caixa-operacional-justificativa"><small>JUSTIFICATIVA REGISTRADA</small><p>{fechamentoDetalhado.discrepancyReason}</p></div>}
                            <section className="caixa-operacional-comprovante" aria-label="Comprovante de fechamento">
                                <header>
                                    <strong>ZAPAS</strong>
                                    <span>COMPROVANTE DE FECHAMENTO</span>
                                    <small>DOCUMENTO NÃO FISCAL</small>
                                </header>
                                <div className="caixa-operacional-comprovante-identificacao">
                                    <p><span>Registro</span><strong>#{String(fechamentoDetalhado.id).padStart(4, "0")}</strong></p>
                                    <p><span>Caixa</span><strong>#{fechamentoDetalhado.cashRegisterId}</strong></p>
                                    <p><span>Abertura</span><strong>{dataHora(fechamentoDetalhado.openedAt ?? `${fechamentoDetalhado.referenceDate}T00:00:00`)}</strong></p>
                                    <p><span>Fechamento</span><strong>{dataHora(fechamentoDetalhado.closedAt)}</strong></p>
                                </div>
                                <div className="caixa-operacional-comprovante-linhas">
                                    <p><span>Saldo de abertura</span><strong>{moeda(fechamentoDetalhado.openingBalance)}</strong></p>
                                    <p><span>Vendas ({fechamentoDetalhado.salesCount})</span><strong>{moeda(fechamentoDetalhado.totalAmount)}</strong></p>
                                    <p><span>PIX</span><strong>{moeda(fechamentoDetalhado.totalPix)}</strong></p>
                                    <p><span>Dinheiro</span><strong>{moeda(fechamentoDetalhado.totalCash)}</strong></p>
                                    <p><span>Débito</span><strong>{moeda(fechamentoDetalhado.totalDebit)}</strong></p>
                                    <p><span>Crédito</span><strong>{moeda(fechamentoDetalhado.totalCredit)}</strong></p>
                                    <p><span>Suprimentos</span><strong>+ {moeda(fechamentoDetalhado.supplies)}</strong></p>
                                    <p><span>Sangrias</span><strong>− {moeda(fechamentoDetalhado.withdrawals)}</strong></p>
                                </div>
                                <div className="caixa-operacional-comprovante-conferencia">
                                    <p><span>Saldo esperado</span><strong>{moeda(fechamentoDetalhado.expectedCashBalance)}</strong></p>
                                    <p><span>Saldo contado</span><strong>{moeda(dadosConferencia(fechamentoDetalhado).contado)}</strong></p>
                                    <p><span>Diferença</span><strong>{dadosConferencia(fechamentoDetalhado).diferenca > 0 ? "+ " : ""}{moeda(dadosConferencia(fechamentoDetalhado).diferenca)}</strong></p>
                                    <p><span>Resultado</span><strong>{rotuloConferencia(dadosConferencia(fechamentoDetalhado).status)}</strong></p>
                                </div>
                                {fechamentoDetalhado.discrepancyReason && <p className="caixa-operacional-comprovante-justificativa"><span>Justificativa:</span> {fechamentoDetalhado.discrepancyReason}</p>}
                                <footer>Fechamento registrado pelo sistema · ZAPAS</footer>
                            </section>
                            <div className="caixa-operacional-modal-acoes">
                                <button type="button" onClick={() => setFechamentoDetalhado(null)}>Fechar detalhes</button>
                                <button className="confirmar" type="button" onClick={() => window.print()}><Printer size={17}/> Imprimir comprovante</button>
                            </div>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Caixa;
