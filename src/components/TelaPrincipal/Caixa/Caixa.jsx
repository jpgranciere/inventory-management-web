import "./Caixa.css";
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Banknote, CheckCircle2, Clock3, LockKeyhole, Play, ReceiptText, Wallet, WalletCards, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
    closeCashRegister,
    getCashRegisterClosings,
    getCashRegisterSummary,
    getCashTransactions,
    getOpenCashRegister,
    openCashRegister,
    registerCashTransaction
} from "../../../data/inventoryStore";
import { converterCampoMonetario, formatarCampoMonetario } from "../../../utils/moneyInput";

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

function moeda(valor = 0) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function dataHora(valor) {
    if (!valor) return "--";
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(valor));
}

function hora(valor) {
    if (!valor) return "--:--";
    return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date(valor));
}

function Caixa() {
    const [caixa, setCaixa] = useState(getOpenCashRegister);
    const [fechamentos, setFechamentos] = useState(getCashRegisterClosings);
    const [transacoes, setTransacoes] = useState(getCashTransactions);
    const [modalFechamento, setModalFechamento] = useState(false);
    const [modalOperacao, setModalOperacao] = useState(null);
    const [valorAbertura, setValorAbertura] = useState("0,00");
    const [valorOperacao, setValorOperacao] = useState("0,00");
    const [motivoOperacao, setMotivoOperacao] = useState("");
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState("");
    const caixaAberto = Boolean(caixa);
    const resumo = caixa ? getCashRegisterSummary(caixa.id) : resumoVazio;
    const transacoesCaixa = useMemo(
        () => caixa ? transacoes.filter((transacao) => transacao.cashRegisterId === caixa.id) : [],
        [caixa, transacoes]
    );

    function abrirFechamento() {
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
            const fechamento = closeCashRegister(caixa.id);
            setFechamentos((lista) => [fechamento, ...lista]);
            setCaixa(null);
            setModalFechamento(false);
            setMensagem(`Caixa #${fechamento.cashRegisterId} fechado com sucesso.`);
            setErro("");
        } catch (error) {
            setModalFechamento(false);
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
        <main className="caixa-page">
            <header className="caixa-cabecalho">
                <div className="caixa-cabecalho-conteudo">
                    <span className="caixa-cabecalho-icone"><WalletCards size={25} strokeWidth={2.3}/></span>
                    <div><h1>Caixa</h1><p>Abertura, acompanhamento e fechamento por sessão</p></div>
                </div>
                <div className="caixa-controles" aria-hidden="true"><span>_</span><span>□</span><span>×</span></div>
            </header>

            {mensagem && (
                <div className="caixa-mensagem" role="status">
                    <CheckCircle2 size={19}/><span>{mensagem}</span>
                    <button type="button" onClick={() => setMensagem("")} aria-label="Fechar mensagem"><X size={15}/></button>
                </div>
            )}
            {erro && (
                <div className="caixa-mensagem caixa-mensagem-erro" role="alert">
                    <AlertTriangle size={19}/><span>{erro}</span>
                    <button type="button" onClick={() => setErro("")} aria-label="Fechar erro"><X size={15}/></button>
                </div>
            )}

            <section className={`caixa-status-painel ${caixaAberto ? "aberto" : "fechado"}`}>
                <div className="caixa-status-icone"><Wallet size={34}/></div>
                <div>
                    <span className="caixa-status-etiqueta">Status atual</span>
                    <h2>Caixa {caixaAberto ? `#${caixa.id} aberto` : "fechado"}</h2>
                    <p>{caixaAberto ? `Em operação desde ${dataHora(caixa.openedAt)}` : "Abra uma nova sessão para registrar vendas no PDV."}</p>
                </div>
                <strong className="caixa-status-selo"><i/> {caixaAberto ? "ABERTO" : "FECHADO"}</strong>
            </section>

            <section className="caixa-indicadores">
                <article><Clock3 size={23}/><span>Horário de abertura</span><strong>{caixaAberto ? hora(caixa.openedAt) : "--:--"}</strong></article>
                <article><Banknote size={23}/><span>Saldo de abertura</span><strong>{moeda(caixa?.openingBalance)}</strong></article>
                <article><ReceiptText size={23}/><span>Vendas vinculadas</span><strong>{resumo.salesCount}</strong></article>
            </section>

            <div className="caixa-conteudo">
                <section className="caixa-janela">
                    <h2>Resumo do caixa atual</h2>
                    <div className="caixa-resumos">
                        <section className="caixa-resumo-grupo">
                            <h3>Vendas</h3>
                            <dl className="caixa-resumo caixa-resumo-vendas">
                                <div><dt>PIX</dt><dd>{moeda(resumo.totalPix)}</dd></div>
                                <div><dt>Dinheiro</dt><dd className="dinheiro">{moeda(resumo.totalCash)}</dd></div>
                                <div><dt>Cartão de débito</dt><dd>{moeda(resumo.totalDebit)}</dd></div>
                                <div><dt>Cartão de crédito</dt><dd>{moeda(resumo.totalCredit)}</dd></div>
                                <div className="total"><dt>Total de vendas</dt><dd>{moeda(resumo.totalAmount)}</dd></div>
                            </dl>
                        </section>
                        <div className="caixa-resumo-movimentos">
                            <section className="caixa-resumo-grupo caixa-resumo-suprimentos">
                                <h3>Suprimentos</h3>
                                <dl className="caixa-resumo"><div><dt>Total registrado</dt><dd className="suprimento">+ {moeda(resumo.supplies)}</dd></div></dl>
                            </section>
                            <section className="caixa-resumo-grupo caixa-resumo-sangrias">
                                <h3>Sangrias</h3>
                                <dl className="caixa-resumo"><div><dt>Total registrado</dt><dd className="sangria">− {moeda(resumo.withdrawals)}</dd></div></dl>
                            </section>
                        </div>
                        <dl className="caixa-resumo caixa-resumo-saldo"><div className="saldo-esperado"><dt>Saldo esperado em dinheiro</dt><dd>{moeda(resumo.expectedCashBalance)}</dd></div></dl>
                    </div>
                </section>

                <section className="caixa-janela caixa-operacao">
                    <h2>{caixaAberto ? "Operações do caixa" : "Abrir novo caixa"}</h2>
                    {caixaAberto ? (
                        <>
                            <div className="caixa-operacoes-fluxo">
                                <button className="caixa-botao suprimento" type="button" onClick={() => abrirOperacao("SUPPLY")}><ArrowDownToLine size={19}/> Registrar suprimento</button>
                                <button className="caixa-botao sangria" type="button" onClick={() => abrirOperacao("WITHDRAWAL")}><ArrowUpFromLine size={19}/> Registrar sangria</button>
                            </div>
                            <div className="caixa-aviso"><AlertTriangle size={28}/><p>O fechamento consolida as vendas, os suprimentos e as sangrias vinculados ao caixa #{caixa.id}.</p></div>
                            <button className="caixa-botao primario" type="button" onClick={abrirFechamento}><LockKeyhole size={18}/> Realizar fechamento</button>
                        </>
                    ) : (
                        <form className="caixa-abertura-form" onSubmit={abrirNovoCaixa}>
                            <p>Informe o saldo de abertura. Apenas um caixa pode permanecer aberto por vez.</p>
                            <label><span>Saldo de abertura</span><div><strong>R$</strong><input required inputMode="numeric" value={valorAbertura} onChange={(evento) => setValorAbertura(formatarCampoMonetario(evento.target.value))}/></div></label>
                            <button className="caixa-botao abrir" type="submit"><Play size={18}/> Abrir caixa</button>
                        </form>
                    )}
                </section>
            </div>

            {caixaAberto && (
                <section className="caixa-janela caixa-historico caixa-transacoes">
                    <h2>Movimentos de dinheiro do caixa atual</h2>
                    <div className="caixa-historico-tabela">
                        <table>
                            <thead><tr><th>Operação</th><th>Horário</th><th>Motivo</th><th>Valor</th></tr></thead>
                            <tbody>
                                {transacoesCaixa.map((transacao) => (
                                    <tr key={transacao.id}>
                                        <td><span className={`caixa-transacao-tipo ${transacao.type === "SUPPLY" ? "suprimento" : "sangria"}`}>{transacao.type === "SUPPLY" ? "SUPRIMENTO" : "SANGRIA"}</span></td>
                                        <td>{dataHora(transacao.createdAt)}</td>
                                        <td className="caixa-transacao-motivo">{transacao.reason}</td>
                                        <td className={transacao.type === "SUPPLY" ? "suprimento" : "sangria"}>{transacao.type === "SUPPLY" ? "+" : "−"} {moeda(transacao.amount)}</td>
                                    </tr>
                                ))}
                                {!transacoesCaixa.length && <tr><td className="caixa-historico-vazio" colSpan="4">Nenhuma sangria ou suprimento registrado neste caixa.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            <section className="caixa-janela caixa-historico">
                <h2>Histórico de fechamentos</h2>
                <div className="caixa-historico-tabela">
                    <table>
                        <thead><tr><th>Caixa</th><th>Data</th><th>Fechado às</th><th>Vendas</th><th>PIX</th><th>Dinheiro</th><th>Débito</th><th>Crédito</th><th>Total</th><th>Suprimentos</th><th>Sangrias</th><th>Saldo esperado</th><th>Status</th></tr></thead>
                        <tbody>
                            {fechamentos.map((fechamento) => (
                                <tr key={fechamento.id}>
                                    <td><strong>#{fechamento.cashRegisterId}</strong></td>
                                    <td>{new Date(`${fechamento.referenceDate}T12:00:00`).toLocaleDateString("pt-BR")}</td>
                                    <td>{hora(fechamento.closedAt)}</td>
                                    <td>{fechamento.salesCount}</td>
                                    <td>{moeda(fechamento.totalPix)}</td>
                                    <td>{moeda(fechamento.totalCash)}</td>
                                    <td>{moeda(fechamento.totalDebit)}</td>
                                    <td>{moeda(fechamento.totalCredit)}</td>
                                    <td><strong>{moeda(fechamento.totalAmount)}</strong></td>
                                    <td className="suprimento">+ {moeda(fechamento.supplies)}</td>
                                    <td className="sangria">− {moeda(fechamento.withdrawals)}</td>
                                    <td><strong>{moeda(fechamento.expectedCashBalance)}</strong></td>
                                    <td><span className="caixa-historico-status fechado">FECHADO</span></td>
                                </tr>
                            ))}
                            {!fechamentos.length && <tr><td className="caixa-historico-vazio" colSpan="13">Nenhum fechamento registrado neste navegador.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>

            {modalFechamento && (
                <div className="caixa-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setModalFechamento(false)}>
                    <section className="caixa-modal" role="dialog" aria-modal="true" aria-labelledby="caixa-fechamento-titulo">
                        <div className="caixa-modal-titulo">
                            <strong id="caixa-fechamento-titulo">Fechamento do caixa #{caixa.id}</strong>
                            <button className="modal-fechar" type="button" onClick={() => setModalFechamento(false)} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <form onSubmit={confirmarFechamento}>
                            <div className="caixa-aviso"><AlertTriangle size={31}/><p>Após confirmar, este caixa será encerrado e o PDV ficará bloqueado até uma nova abertura.</p></div>
                            <fieldset>
                                <legend>Resumo da sessão</legend>
                                <div className="caixa-modal-resumos">
                                    <dl className="caixa-modal-resumo">
                                        <div><dt>Abertura</dt><dd>{dataHora(caixa.openedAt)}</dd></div>
                                        <div><dt>Vendas vinculadas</dt><dd>{resumo.salesCount}</dd></div>
                                        <div><dt>PIX</dt><dd>{moeda(resumo.totalPix)}</dd></div>
                                        <div><dt>Dinheiro</dt><dd>{moeda(resumo.totalCash)}</dd></div>
                                        <div><dt>Débito</dt><dd>{moeda(resumo.totalDebit)}</dd></div>
                                        <div><dt>Crédito</dt><dd>{moeda(resumo.totalCredit)}</dd></div>
                                        <div><dt>Total de vendas</dt><dd>{moeda(resumo.totalAmount)}</dd></div>
                                    </dl>
                                    <div className="caixa-modal-movimentos">
                                        <dl className="caixa-modal-resumo"><div><dt>Suprimentos</dt><dd className="suprimento">+ {moeda(resumo.supplies)}</dd></div></dl>
                                        <dl className="caixa-modal-resumo"><div><dt>Sangrias</dt><dd className="sangria">− {moeda(resumo.withdrawals)}</dd></div></dl>
                                    </div>
                                    <dl className="caixa-modal-resumo">
                                        <div><dt>Saldo de abertura</dt><dd>{moeda(caixa.openingBalance)}</dd></div>
                                        <div><dt>Saldo esperado em dinheiro</dt><dd>{moeda(resumo.expectedCashBalance)}</dd></div>
                                    </dl>
                                </div>
                            </fieldset>
                            <div className="caixa-modal-acoes"><button type="button" onClick={() => setModalFechamento(false)}>Cancelar</button><button className="confirmar" type="submit"><LockKeyhole size={17}/> Confirmar fechamento</button></div>
                        </form>
                    </section>
                </div>
            )}

            {modalOperacao && (
                <div className="caixa-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setModalOperacao(null)}>
                    <section className="caixa-modal caixa-modal-operacao" role="dialog" aria-modal="true" aria-labelledby="caixa-operacao-titulo">
                        <div className="caixa-modal-titulo">
                            <strong id="caixa-operacao-titulo">{modalOperacao === "SUPPLY" ? "Registrar suprimento" : "Registrar sangria"} · Caixa #{caixa.id}</strong>
                            <button className="modal-fechar" type="button" onClick={() => setModalOperacao(null)} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <form onSubmit={confirmarOperacao}>
                            <div className={`caixa-operacao-identidade ${modalOperacao === "SUPPLY" ? "suprimento" : "sangria"}`}>
                                {modalOperacao === "SUPPLY" ? <ArrowDownToLine size={27}/> : <ArrowUpFromLine size={27}/>}
                                <div><strong>{modalOperacao === "SUPPLY" ? "Entrada de dinheiro" : "Retirada de dinheiro"}</strong><span>{modalOperacao === "SUPPLY" ? "Adiciona valor ao saldo disponível." : `Disponível para retirada: ${moeda(resumo.expectedCashBalance)}.`}</span></div>
                            </div>
                            {erro && <div className="caixa-modal-erro" role="alert"><AlertTriangle size={17}/><span>{erro}</span></div>}
                            <label className="caixa-campo"><span>Valor</span><div><strong>R$</strong><input autoFocus required inputMode="numeric" value={valorOperacao} onChange={(evento) => setValorOperacao(formatarCampoMonetario(evento.target.value))}/></div></label>
                            <label className="caixa-campo"><span>Motivo</span><textarea required maxLength="255" rows="3" value={motivoOperacao} onChange={(evento) => setMotivoOperacao(evento.target.value)} placeholder="Descreva o motivo da operação"/><small>{motivoOperacao.length}/255</small></label>
                            <div className="caixa-modal-acoes"><button type="button" onClick={() => setModalOperacao(null)}>Cancelar</button><button className="confirmar" type="submit">Confirmar {modalOperacao === "SUPPLY" ? "suprimento" : "sangria"}</button></div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Caixa;
