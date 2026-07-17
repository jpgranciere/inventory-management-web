import "./Caixa.css";
import { AlertTriangle, Banknote, CheckCircle2, Clock3, LockKeyhole, Play, Wallet, X } from "lucide-react";
import { useState } from "react";

const TOTAL_VENDAS = 2165.20;
const DINHEIRO_ESPERADO = 320;

function carregarCaixa() {
    try {
        const caixaSalvo = JSON.parse(localStorage.getItem("inventory-demo-cash") || "null");
        return caixaSalvo ?? { status: "OPEN", openedAt: "08:00", initialCash: 0 };
    } catch {
        return { status: "OPEN", openedAt: "08:00", initialCash: 0 };
    }
}

function carregarFechamentos() {
    try {
        return JSON.parse(localStorage.getItem("inventory-demo-cash-closings") || "[]");
    } catch {
        return [];
    }
}

function moeda(valor = 0) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function Caixa() {
    const [caixa, setCaixa] = useState(carregarCaixa);
    const [modalFechamento, setModalFechamento] = useState(false);
    const [dinheiroContado, setDinheiroContado] = useState("");
    const [observacao, setObservacao] = useState("");
    const [valorAbertura, setValorAbertura] = useState("0,00");
    const [mensagem, setMensagem] = useState("");
    const [fechamentos, setFechamentos] = useState(carregarFechamentos);
    const caixaAberto = caixa.status === "OPEN";
    const valorContado = Number(String(dinheiroContado).replace(",", ".")) || 0;
    const valorInicial = Number(String(valorAbertura).replace(",", ".")) || 0;
    const diferenca = valorContado - DINHEIRO_ESPERADO;

    function abrirFechamento() {
        setDinheiroContado(DINHEIRO_ESPERADO.toFixed(2).replace(".", ","));
        setObservacao("");
        setModalFechamento(true);
    }

    function confirmarFechamento(evento) {
        evento.preventDefault();
        const agora = new Date();
        const fechamento = {
            ...caixa,
            status: "CLOSED",
            closedAt: agora.toISOString(),
            closedAtLabel: agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
            totalSales: TOTAL_VENDAS,
            expectedCash: DINHEIRO_ESPERADO,
            countedCash: valorContado,
            difference: diferenca,
            observation: observacao.trim()
        };

        localStorage.setItem("inventory-demo-cash", JSON.stringify(fechamento));
        const registroFechamento = {
            id: agora.getTime(),
            referenceDate: agora.toISOString().slice(0, 10),
            closedAt: fechamento.closedAt,
            salesCount: 5,
            totalAmount: TOTAL_VENDAS,
            totalCash: DINHEIRO_ESPERADO,
            countedCash: valorContado,
            difference: diferenca,
            status: diferenca === 0 ? "CONFERIDO" : "DIVERGENTE"
        };
        const historicoAtualizado = [registroFechamento, ...fechamentos];
        localStorage.setItem("inventory-demo-cash-closings", JSON.stringify(historicoAtualizado));
        setFechamentos(historicoAtualizado);
        setCaixa(fechamento);
        setModalFechamento(false);
        setMensagem("Caixa fechado com sucesso.");
    }

    function abrirNovoCaixa(evento) {
        evento.preventDefault();
        const agora = new Date();
        const novoCaixa = {
            status: "OPEN",
            openedAt: agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
            openedAtIso: agora.toISOString(),
            initialCash: valorInicial
        };

        localStorage.setItem("inventory-demo-cash", JSON.stringify(novoCaixa));
        setCaixa(novoCaixa);
        setMensagem("Novo caixa aberto com sucesso.");
    }

    return (
        <main className="caixa-page">
            <header className="caixa-cabecalho">
                <div className="caixa-cabecalho-conteudo">
                    <span className="caixa-cabecalho-icone"><Wallet size={25}/></span>
                    <div><h1>Caixa</h1><p>Abertura, acompanhamento e fechamento do caixa</p></div>
                </div>
                <div className="caixa-controles" aria-hidden="true"><span>_</span><span>□</span><span>×</span></div>
            </header>

            {mensagem && (
                <div className="caixa-mensagem" role="status">
                    <CheckCircle2 size={19}/><span>{mensagem}</span>
                    <button type="button" onClick={() => setMensagem("")} aria-label="Fechar mensagem"><X size={15}/></button>
                </div>
            )}

            <section className={`caixa-status-painel ${caixaAberto ? "aberto" : "fechado"}`}>
                <div className="caixa-status-icone"><Wallet size={34}/></div>
                <div>
                    <span className="caixa-status-etiqueta">Status atual</span>
                    <h2>Caixa {caixaAberto ? "aberto" : "fechado"}</h2>
                    <p>{caixaAberto ? `Em operação desde ${caixa.openedAt}` : `Último fechamento às ${caixa.closedAtLabel || "--:--"}`}</p>
                </div>
                <strong className="caixa-status-selo"><i/> {caixaAberto ? "ABERTO" : "FECHADO"}</strong>
            </section>

            <section className="caixa-indicadores">
                <article><Clock3 size={23}/><span>Horário de abertura</span><strong>{caixa.openedAt || "--:--"}</strong></article>
                <article><Banknote size={23}/><span>Fundo de troco</span><strong>{moeda(caixa.initialCash)}</strong></article>
                <article><Wallet size={23}/><span>Dinheiro esperado</span><strong>{caixaAberto ? moeda(DINHEIRO_ESPERADO) : moeda(caixa.expectedCash)}</strong></article>
            </section>

            <div className="caixa-conteudo">
                <section className="caixa-janela">
                    <h2>Resumo do período</h2>
                    <dl className="caixa-resumo">
                        <div><dt>Vendas em dinheiro</dt><dd className="dinheiro">R$ 320,00</dd></div>
                        <div><dt>Cartão de débito</dt><dd>R$ 486,50</dd></div>
                        <div><dt>Cartão de crédito</dt><dd>R$ 742,90</dd></div>
                        <div><dt>PIX</dt><dd>R$ 615,80</dd></div>
                        <div className="total"><dt>Total de vendas</dt><dd>{moeda(TOTAL_VENDAS)}</dd></div>
                    </dl>
                </section>

                <section className="caixa-janela caixa-operacao">
                    <h2>{caixaAberto ? "Operações do caixa" : "Abrir novo caixa"}</h2>
                    {caixaAberto ? (
                        <>
                            <div className="caixa-aviso"><AlertTriangle size={28}/><p>Confira os valores antes de encerrar. Após o fechamento, o PDV será bloqueado.</p></div>
                            <button className="caixa-botao primario" type="button" onClick={abrirFechamento}><LockKeyhole size={18}/> Realizar fechamento</button>
                        </>
                    ) : (
                        <form className="caixa-abertura-form" onSubmit={abrirNovoCaixa}>
                            <p>Informe o fundo de troco para iniciar um novo período de vendas.</p>
                            <label><span>Valor inicial</span><div><strong>R$</strong><input required inputMode="decimal" pattern="[0-9]+([,.][0-9]{1,2})?" value={valorAbertura} onChange={(evento) => setValorAbertura(evento.target.value)}/></div></label>
                            <button className="caixa-botao abrir" type="submit"><Play size={18}/> Abrir caixa</button>
                        </form>
                    )}
                </section>
            </div>

            <section className="caixa-janela caixa-historico">
                <h2>Histórico de fechamentos</h2>
                <div className="caixa-historico-tabela">
                    <table>
                        <thead><tr><th>Data</th><th>Fechado às</th><th>Vendas</th><th>Total</th><th>Dinheiro contado</th><th>Diferença</th><th>Status</th></tr></thead>
                        <tbody>
                            {fechamentos.map((fechamento) => (
                                <tr key={fechamento.id}>
                                    <td>{new Date(`${fechamento.referenceDate}T12:00:00`).toLocaleDateString("pt-BR")}</td>
                                    <td>{new Date(fechamento.closedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</td>
                                    <td>{fechamento.salesCount}</td>
                                    <td><strong>{moeda(fechamento.totalAmount)}</strong></td>
                                    <td>{moeda(fechamento.countedCash)}</td>
                                    <td className={fechamento.difference === 0 ? "correta" : "divergente"}>{fechamento.difference > 0 ? "+" : ""}{moeda(fechamento.difference)}</td>
                                    <td><span className={`caixa-historico-status ${fechamento.status.toLowerCase()}`}>{fechamento.status}</span></td>
                                </tr>
                            ))}
                            {!fechamentos.length && <tr><td className="caixa-historico-vazio" colSpan="7">Nenhum fechamento registrado neste navegador.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>

            {modalFechamento && (
                <div className="caixa-modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && setModalFechamento(false)}>
                    <section className="caixa-modal" role="dialog" aria-modal="true" aria-labelledby="caixa-fechamento-titulo">
                        <div className="caixa-modal-titulo">
                            <strong id="caixa-fechamento-titulo">Fechamento de caixa</strong>
                            <button type="button" onClick={() => setModalFechamento(false)} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <form onSubmit={confirmarFechamento}>
                            <div className="caixa-aviso"><AlertTriangle size={31}/><p>Após confirmar, o PDV ficará bloqueado até a abertura de um novo caixa.</p></div>
                            <fieldset>
                                <legend>Resumo do período</legend>
                                <dl className="caixa-modal-resumo">
                                    <div><dt>Abertura</dt><dd>{caixa.openedAt}</dd></div>
                                    <div><dt>Total de vendas</dt><dd>{moeda(TOTAL_VENDAS)}</dd></div>
                                    <div><dt>Dinheiro esperado</dt><dd>{moeda(DINHEIRO_ESPERADO)}</dd></div>
                                </dl>
                            </fieldset>
                            <label className="caixa-campo"><span>Dinheiro contado no caixa *</span><div><strong>R$</strong><input required inputMode="decimal" pattern="[0-9]+([,.][0-9]{1,2})?" value={dinheiroContado} onChange={(evento) => setDinheiroContado(evento.target.value)} autoFocus/></div></label>
                            <div className={`caixa-diferenca ${diferenca === 0 ? "correta" : "divergente"}`}><span>Diferença</span><strong>{diferenca > 0 ? "+" : ""}{moeda(diferenca)}</strong></div>
                            <label className="caixa-campo"><span>Observação</span><textarea rows="3" maxLength="255" value={observacao} onChange={(evento) => setObservacao(evento.target.value)} placeholder="Informe o motivo de uma possível diferença..."/></label>
                            <div className="caixa-modal-acoes"><button type="button" onClick={() => setModalFechamento(false)}>Cancelar</button><button className="confirmar" type="submit"><LockKeyhole size={17}/> Confirmar fechamento</button></div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
}

export default Caixa;
