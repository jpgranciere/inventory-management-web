import "./Caixa.css";
import { AlertTriangle, Banknote, CheckCircle2, Clock3, LockKeyhole, Play, ReceiptText, Wallet, WalletCards, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
    closeCashRegister,
    getCashRegisterClosings,
    getCashRegisterSummary,
    getOpenCashRegister,
    openCashRegister
} from "../../../data/inventoryStore";
import { converterCampoMonetario, formatarCampoMonetario } from "../../../utils/moneyInput";

const resumoVazio = {
    totalPix: 0,
    totalCash: 0,
    totalDebit: 0,
    totalCredit: 0,
    totalAmount: 0,
    salesCount: 0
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
    const [modalFechamento, setModalFechamento] = useState(false);
    const [valorAbertura, setValorAbertura] = useState("0,00");
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState("");
    const caixaAberto = Boolean(caixa);
    const resumo = useMemo(() => caixa ? getCashRegisterSummary(caixa.id) : resumoVazio, [caixa]);

    function abrirFechamento() {
        setErro("");
        setModalFechamento(true);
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
                    <dl className="caixa-resumo">
                        <div><dt>PIX</dt><dd>{moeda(resumo.totalPix)}</dd></div>
                        <div><dt>Dinheiro</dt><dd className="dinheiro">{moeda(resumo.totalCash)}</dd></div>
                        <div><dt>Cartão de débito</dt><dd>{moeda(resumo.totalDebit)}</dd></div>
                        <div><dt>Cartão de crédito</dt><dd>{moeda(resumo.totalCredit)}</dd></div>
                        <div className="total"><dt>Total de vendas</dt><dd>{moeda(resumo.totalAmount)}</dd></div>
                    </dl>
                </section>

                <section className="caixa-janela caixa-operacao">
                    <h2>{caixaAberto ? "Operações do caixa" : "Abrir novo caixa"}</h2>
                    {caixaAberto ? (
                        <>
                            <div className="caixa-aviso"><AlertTriangle size={28}/><p>O fechamento consolida somente as vendas vinculadas ao caixa #{caixa.id}. É necessário ter ao menos uma venda.</p></div>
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

            <section className="caixa-janela caixa-historico">
                <h2>Histórico de fechamentos</h2>
                <div className="caixa-historico-tabela">
                    <table>
                        <thead><tr><th>Caixa</th><th>Data</th><th>Fechado às</th><th>Vendas</th><th>PIX</th><th>Dinheiro</th><th>Débito</th><th>Crédito</th><th>Total</th><th>Status</th></tr></thead>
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
                                    <td><span className="caixa-historico-status fechado">FECHADO</span></td>
                                </tr>
                            ))}
                            {!fechamentos.length && <tr><td className="caixa-historico-vazio" colSpan="10">Nenhum fechamento registrado neste navegador.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>

            {modalFechamento && (
                <div className="caixa-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setModalFechamento(false)}>
                    <section className="caixa-modal" role="dialog" aria-modal="true" aria-labelledby="caixa-fechamento-titulo">
                        <div className="caixa-modal-titulo">
                            <strong id="caixa-fechamento-titulo">Fechamento do caixa #{caixa.id}</strong>
                            <button type="button" onClick={() => setModalFechamento(false)} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <form onSubmit={confirmarFechamento}>
                            <div className="caixa-aviso"><AlertTriangle size={31}/><p>Após confirmar, este caixa será encerrado e o PDV ficará bloqueado até uma nova abertura.</p></div>
                            <fieldset>
                                <legend>Resumo da sessão</legend>
                                <dl className="caixa-modal-resumo">
                                    <div><dt>Abertura</dt><dd>{dataHora(caixa.openedAt)}</dd></div>
                                    <div><dt>Vendas vinculadas</dt><dd>{resumo.salesCount}</dd></div>
                                    <div><dt>PIX</dt><dd>{moeda(resumo.totalPix)}</dd></div>
                                    <div><dt>Dinheiro</dt><dd>{moeda(resumo.totalCash)}</dd></div>
                                    <div><dt>Débito</dt><dd>{moeda(resumo.totalDebit)}</dd></div>
                                    <div><dt>Crédito</dt><dd>{moeda(resumo.totalCredit)}</dd></div>
                                    <div><dt>Total de vendas</dt><dd>{moeda(resumo.totalAmount)}</dd></div>
                                </dl>
                            </fieldset>
                            <div className="caixa-modal-acoes"><button type="button" onClick={() => setModalFechamento(false)}>Cancelar</button><button className="confirmar" type="submit"><LockKeyhole size={17}/> Confirmar fechamento</button></div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Caixa;
