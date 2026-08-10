import "./PDV.css";
import {
    Banknote,
    CheckCircle2,
    CreditCard,
    CornerDownLeft,
    ExternalLink,
    Printer,
    QrCode,
    ScanBarcode,
    ShoppingCart,
    X
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { findProductByCode, getOpenCashRegister, registerSale } from "../../../data/inventoryStore";
import {
    converterCampoMonetario,
    formatarCampoMonetario,
    formatarValorParaCampo
} from "../../../utils/moneyInput";

const formasPagamento = [
    { value: "PIX", label: "PIX", icon: QrCode },
    { value: "DEBIT_CARD", label: "Débito", icon: CreditCard },
    { value: "CREDIT_CARD", label: "Crédito", icon: CreditCard },
    { value: "CASH", label: "Dinheiro", icon: Banknote }
];

const rotulosPagamento = Object.fromEntries(formasPagamento.map(({ value, label }) => [value, label]));

function moeda(valor = 0) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function dataHora(valor) {
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(valor));
}

function paraCentavos(valor) {
    return Math.round(Number(valor || 0) * 100);
}

function PDV() {
    const leitorRef = useRef(null);
    const proximoPagamentoId = useRef(1);
    const [caixa, setCaixa] = useState(getOpenCashRegister);
    const [codigoBarras, setCodigoBarras] = useState("");
    const [carrinho, setCarrinho] = useState([]);
    const [pagamentosVenda, setPagamentosVenda] = useState([]);
    const [erro, setErro] = useState("");
    const [sucesso, setSucesso] = useState(null);
    const [ultimoProduto, setUltimoProduto] = useState(null);
    const caixaAberto = Boolean(caixa);

    const total = carrinho.reduce((soma, item) => soma + item.price * item.quantity, 0);
    const totalCentavos = paraCentavos(total);
    const quantidadeItens = carrinho.reduce((soma, item) => soma + item.quantity, 0);
    const distribuidoCentavos = pagamentosVenda.reduce(
        (soma, pagamento) => soma + paraCentavos(converterCampoMonetario(pagamento.amount)),
        0
    );
    const diferencaCentavos = totalCentavos - distribuidoCentavos;
    const trocoCentavos = pagamentosVenda.reduce((soma, pagamento) => {
        if (pagamento.paymentMethod !== "CASH") return soma;
        const valor = paraCentavos(converterCampoMonetario(pagamento.amount));
        const recebido = paraCentavos(converterCampoMonetario(pagamento.amountReceived));
        return soma + Math.max(0, recebido - valor);
    }, 0);

    useEffect(() => {
        function sincronizarCaixa() {
            setCaixa(getOpenCashRegister());
        }

        window.addEventListener("storage", sincronizarCaixa);
        window.addEventListener("inventory-manager:change", sincronizarCaixa);
        return () => {
            window.removeEventListener("storage", sincronizarCaixa);
            window.removeEventListener("inventory-manager:change", sincronizarCaixa);
        };
    }, []);

    useEffect(() => {
        setPagamentosVenda((lista) => {
            if (totalCentavos === 0) return [];
            if (lista.length !== 1) return lista;
            const valor = formatarValorParaCampo(total);
            return lista.map((pagamento) => ({
                ...pagamento,
                amount: valor,
                amountReceived: pagamento.paymentMethod === "CASH"
                    && paraCentavos(converterCampoMonetario(pagamento.amountReceived)) > totalCentavos
                    ? pagamento.amountReceived
                    : valor
            }));
        });
    }, [total, totalCentavos]);

    function adicionarProduto(produto) {
        setErro("");
        setCarrinho((lista) => {
            const existente = lista.find((item) => item.id === produto.id);
            if (existente) {
                if (existente.quantity >= produto.stock) {
                    setErro(`Não há mais unidades disponíveis de ${produto.name}.`);
                    return lista;
                }
                return lista.map((item) => item.id === produto.id ? { ...item, quantity: item.quantity + 1 } : item);
            }
            return [...lista, { ...produto, quantity: 1 }];
        });
    }

    function biparProduto(evento) {
        evento.preventDefault();
        requestAnimationFrame(() => leitorRef.current?.focus());

        if (!caixaAberto) {
            setErro("O caixa está fechado. Abra um novo caixa antes de bipar produtos.");
            return;
        }

        const codigo = codigoBarras.trim().toUpperCase();
        if (!codigo) return;

        const produtoEncontrado = findProductByCode(codigo);
        const produto = produtoEncontrado ? { ...produtoEncontrado, stock: produtoEncontrado.stockQuantity } : null;
        if (!produto) {
            setErro(`Produto com SKU ou GTIN “${codigo}” não encontrado.`);
            setUltimoProduto(null);
            setCodigoBarras("");
            return;
        }
        if (produto.status !== "ACTIVE") {
            setErro(`${produto.name} está inativo e não pode ser vendido.`);
            setUltimoProduto(null);
            setCodigoBarras("");
            return;
        }

        const quantidadeAtual = carrinho.find((item) => item.id === produto.id)?.quantity || 0;
        if (quantidadeAtual >= produto.stock) {
            setErro(`Estoque máximo atingido para ${produto.name}: ${produto.stock} unidade(s).`);
            setUltimoProduto(null);
            setCodigoBarras("");
            return;
        }

        adicionarProduto(produto);
        setUltimoProduto(produto);
        setCodigoBarras("");
    }

    function alterarQuantidade(id, delta) {
        setErro("");
        setCarrinho((lista) => lista
            .map((item) => item.id === id
                ? { ...item, quantity: Math.min(item.stock, Math.max(0, item.quantity + delta)) }
                : item)
            .filter((item) => item.quantity > 0));
    }

    function removerProduto(id) {
        setCarrinho((lista) => lista.filter((item) => item.id !== id));
        setErro("");
    }

    function adicionarPagamento(paymentMethod) {
        if (pagamentosVenda.some((pagamento) => pagamento.paymentMethod === paymentMethod)) return;

        const restante = Math.max(0, totalCentavos - distribuidoCentavos) / 100;
        const valorInicial = formatarValorParaCampo(pagamentosVenda.length ? restante : total);
        setPagamentosVenda((lista) => [...lista, {
            id: proximoPagamentoId.current++,
            paymentMethod,
            amount: valorInicial,
            amountReceived: valorInicial
        }]);
        setErro("");
    }

    function removerPagamento(id) {
        setPagamentosVenda((lista) => {
            const restante = lista.filter((pagamento) => pagamento.id !== id);
            if (restante.length !== 1) return restante;
            const valor = formatarValorParaCampo(total);
            const pagamento = restante[0];
            return [{
                ...pagamento,
                amount: valor,
                amountReceived: pagamento.paymentMethod === "CASH"
                    && paraCentavos(converterCampoMonetario(pagamento.amountReceived)) > totalCentavos
                    ? pagamento.amountReceived
                    : valor
            }];
        });
        setErro("");
    }

    function atualizarPagamento(id, campo, entrada) {
        const valorFormatado = formatarCampoMonetario(entrada);
        setPagamentosVenda((lista) => lista.map((pagamento) => {
            if (pagamento.id !== id) return pagamento;
            if (campo === "amountReceived") return { ...pagamento, amountReceived: valorFormatado };

            const recebimentoAcompanhavaValor = pagamento.amountReceived === pagamento.amount;
            return {
                ...pagamento,
                amount: valorFormatado,
                amountReceived: pagamento.paymentMethod !== "CASH" || recebimentoAcompanhavaValor
                    ? valorFormatado
                    : pagamento.amountReceived
            };
        }));
        setErro("");
    }

    function aplicarRestante(id) {
        setPagamentosVenda((lista) => {
            const outrosCentavos = lista.reduce((soma, pagamento) => pagamento.id === id
                ? soma
                : soma + paraCentavos(converterCampoMonetario(pagamento.amount)), 0);
            const valor = formatarValorParaCampo(Math.max(0, totalCentavos - outrosCentavos) / 100);
            return lista.map((pagamento) => pagamento.id === id
                ? {
                    ...pagamento,
                    amount: valor,
                    amountReceived: pagamento.paymentMethod === "CASH"
                        && paraCentavos(converterCampoMonetario(pagamento.amountReceived)) > paraCentavos(converterCampoMonetario(valor))
                        ? pagamento.amountReceived
                        : valor
                }
                : pagamento);
        });
        setErro("");
    }

    function cancelarVenda() {
        setCarrinho([]);
        setCodigoBarras("");
        setPagamentosVenda([]);
        setErro("");
        setUltimoProduto(null);
    }

    function fecharPosVenda() {
        setSucesso(null);
        requestAnimationFrame(() => leitorRef.current?.focus());
    }

    function imprimirCupom() {
        window.print();
        fecharPosVenda();
    }

    function finalizarVenda() {
        if (!caixaAberto) {
            setErro("O caixa está fechado. Abra um novo caixa antes de registrar vendas.");
            return;
        }
        if (!carrinho.length) {
            setErro("Adicione pelo menos um produto ao carrinho.");
            return;
        }
        if (!pagamentosVenda.length) {
            setErro("Selecione pelo menos uma forma de pagamento.");
            return;
        }
        if (pagamentosVenda.some((pagamento) => converterCampoMonetario(pagamento.amount) <= 0)) {
            setErro("Cada pagamento precisa ter um valor maior que zero.");
            return;
        }
        if (diferencaCentavos !== 0) {
            setErro(diferencaCentavos > 0
                ? `Ainda faltam ${moeda(diferencaCentavos / 100)} para distribuir.`
                : `Os pagamentos excedem o total em ${moeda(Math.abs(diferencaCentavos) / 100)}.`);
            return;
        }

        const dinheiroInvalido = pagamentosVenda.find((pagamento) => pagamento.paymentMethod === "CASH"
            && paraCentavos(converterCampoMonetario(pagamento.amountReceived)) < paraCentavos(converterCampoMonetario(pagamento.amount)));
        if (dinheiroInvalido) {
            const falta = converterCampoMonetario(dinheiroInvalido.amount) - converterCampoMonetario(dinheiroInvalido.amountReceived);
            setErro(`Valor em dinheiro insuficiente. Faltam ${moeda(falta)}.`);
            return;
        }

        try {
            const venda = registerSale({
                items: carrinho.map((item) => ({ productId: item.id, quantity: item.quantity })),
                paymentsRequests: pagamentosVenda.map((pagamento) => {
                    const amount = converterCampoMonetario(pagamento.amount);
                    return {
                        paymentMethod: pagamento.paymentMethod,
                        amount,
                        amountReceived: pagamento.paymentMethod === "CASH"
                            ? converterCampoMonetario(pagamento.amountReceived)
                            : amount
                    };
                })
            });
            setSucesso(venda);
            cancelarVenda();
        } catch (error) {
            setCaixa(getOpenCashRegister());
            setErro(error.message);
        }
    }

    return (
        <main className="pdv-page">
            <header className="pdv-cabecalho">
                <div><span><ScanBarcode size={27} strokeWidth={2.3}/></span><div><h1>Ponto de venda</h1><p>Monte o carrinho e finalize a venda</p></div></div>
                <div className="pdv-cabecalho-acoes">
                    <a className="pdv-nova-guia" href="/visao-geral" target="_blank" rel="noopener noreferrer" title="Abrir a Visão Geral sem fechar este PDV">
                        <ExternalLink size={17}/><span>Abrir sistema em nova guia</span>
                    </a>
                    <div className={`pdv-caixa-status ${caixaAberto ? "aberto" : "fechado"}`}><i/> Caixa {caixaAberto ? "aberto" : "fechado"} {caixa && <strong>#{caixa.id}</strong>}</div>
                </div>
            </header>

            {erro && <p className="pdv-erro pdv-erro-global">⚠ {erro}</p>}

            <div className="pdv-fluxo">
                <section className="pdv-janela pdv-scanner-faixa">
                    <div className="pdv-scanner-identidade">
                        <span className="pdv-leitor-icone"><ScanBarcode size={34}/></span>
                        <div>
                            <small>1. LEITOR DE CÓDIGO DE BARRAS</small>
                            <h2>Bipe ou digite o produto</h2>
                            <p>SKU ou GTIN · pressione Enter para adicionar</p>
                        </div>
                    </div>
                    <div className="pdv-scanner-captura">
                        <form className="pdv-leitor-form" onSubmit={biparProduto}>
                            <ScanBarcode size={25}/>
                            <input
                                ref={leitorRef}
                                value={codigoBarras}
                                onChange={(evento) => { setCodigoBarras(evento.target.value.toUpperCase()); setErro(""); }}
                                placeholder="AGUARDANDO LEITURA..."
                                aria-label="SKU ou GTIN"
                                autoComplete="off"
                                autoFocus
                                disabled={!caixaAberto}
                            />
                            <button type="submit" disabled={!caixaAberto || !codigoBarras.trim()}><CornerDownLeft size={18}/> Adicionar</button>
                        </form>
                        <small className="pdv-leitor-exemplos">Exemplos: ELE-001, ELE-002 ou GTIN 7891000000035</small>
                    </div>
                    {ultimoProduto ? (
                        <div className="pdv-ultimo-produto pdv-ultimo-produto-compacto">
                            <span>✓ ÚLTIMO ITEM ADICIONADO</span>
                            <strong>{ultimoProduto.name}</strong>
                            <code>{ultimoProduto.sku}</code>
                            <b>{moeda(ultimoProduto.price)}</b>
                        </div>
                    ) : (
                        <div className={`pdv-scanner-estado ${caixaAberto ? "pronto" : "bloqueado"}`}>
                            <span>{caixaAberto ? "LEITOR ATIVO" : "OPERAÇÃO BLOQUEADA"}</span>
                            <strong>{caixaAberto ? "Aguardando produto" : "Abra o caixa para iniciar"}</strong>
                        </div>
                    )}
                </section>

                <div className="pdv-operacao">
                    <section className="pdv-janela pdv-carrinho">
                        <div className="pdv-titulo">
                            <strong>2. Carrinho ({carrinho.length} {carrinho.length === 1 ? "produto" : "produtos"} · {quantidadeItens} {quantidadeItens === 1 ? "item" : "itens"})</strong>
                            <span>CONFERÊNCIA DA VENDA</span>
                        </div>
                        <div className="pdv-carrinho-colunas" aria-hidden="true">
                            <span>Produto</span>
                            <span className="pdv-coluna-unitario">Unitário</span>
                            <span>Qtd.</span>
                            <span>Subtotal</span>
                            <span>Ação</span>
                        </div>
                        <div className="pdv-itens">
                            {carrinho.map((item) => (
                                <article key={item.id}>
                                    <div><strong>{item.name}</strong><small>{item.sku}</small></div>
                                    <span className="pdv-item-unitario">{moeda(item.price)}</span>
                                    <div className="pdv-contador">
                                        <button type="button" onClick={() => alterarQuantidade(item.id, -1)} aria-label={`Diminuir ${item.name}`} title="Diminuir quantidade">
                                            <span className="pdv-icone-controle" aria-hidden="true">−</span>
                                        </button>
                                        <span>{item.quantity}</span>
                                        <button type="button" onClick={() => alterarQuantidade(item.id, 1)} disabled={item.quantity >= item.stock} aria-label={`Aumentar ${item.name}`} title="Aumentar quantidade">
                                            <span className="pdv-icone-controle" aria-hidden="true">+</span>
                                        </button>
                                    </div>
                                    <b>{moeda(item.price * item.quantity)}</b>
                                    <button className="pdv-remover" type="button" onClick={() => removerProduto(item.id)} aria-label={`Remover ${item.name}`} title="Remover produto">
                                        <span className="pdv-icone-controle" aria-hidden="true">×</span>
                                    </button>
                                </article>
                            ))}
                            {!carrinho.length && <div className="pdv-carrinho-vazio"><ShoppingCart size={52}/><strong>Carrinho vazio</strong><span>Bipe um produto na barra acima para começar.</span></div>}
                        </div>
                    </section>

                    <section className="pdv-janela pdv-checkout">
                        <div className="pdv-titulo"><strong>3. Pagamento</strong><span>FECHAMENTO</span></div>
                        <div className="pdv-pagamento">
                            <div className="pdv-pagamento-cabecalho"><h2>Formas aceitas</h2><span>DIVISÃO AUTORIZADA</span></div>
                            <p className="pdv-pagamento-instrucao">Selecione uma ou mais formas. Cada método pode ser usado uma única vez.</p>
                            <div className="pdv-pagamento-opcoes">
                            {formasPagamento.map(({ value, label, icon: Icon }) => {
                                const selecionado = pagamentosVenda.some((pagamento) => pagamento.paymentMethod === value);
                                return (
                                    <button
                                        key={value}
                                        className={selecionado ? "selecionado" : ""}
                                        type="button"
                                        onClick={() => adicionarPagamento(value)}
                                        disabled={selecionado || !carrinho.length}
                                        aria-pressed={selecionado}
                                    >
                                        <Icon size={20}/><span>{label}</span>{selecionado && <small>ADICIONADO</small>}
                                    </button>
                                );
                            })}
                            </div>

                            {pagamentosVenda.length > 0 && (
                                <div className="pdv-pagamentos-lista">
                                {pagamentosVenda.map((pagamento, indice) => {
                                    const forma = formasPagamento.find((item) => item.value === pagamento.paymentMethod);
                                    const Icon = forma.icon;
                                    const amount = converterCampoMonetario(pagamento.amount);
                                    const amountReceived = converterCampoMonetario(pagamento.amountReceived);
                                    const trocoPagamento = pagamento.paymentMethod === "CASH" ? Math.max(0, amountReceived - amount) : 0;
                                    return (
                                        <article className={`pdv-pagamento-linha ${pagamento.paymentMethod.toLowerCase()}`} key={pagamento.id}>
                                            <header>
                                                <span className="pdv-pagamento-indice">{String(indice + 1).padStart(2, "0")}</span>
                                                <Icon size={18}/>
                                                <strong>{forma.label}</strong>
                                                <button type="button" onClick={() => removerPagamento(pagamento.id)} aria-label={`Remover pagamento em ${forma.label}`}><X size={15}/></button>
                                            </header>
                                            <div className="pdv-pagamento-campos">
                                                <label>
                                                    <span>Valor destinado</span>
                                                    <div><strong>R$</strong><input inputMode="numeric" value={pagamento.amount} onChange={(evento) => atualizarPagamento(pagamento.id, "amount", evento.target.value)} aria-label={`Valor destinado a ${forma.label}`}/></div>
                                                </label>
                                                {pagamento.paymentMethod === "CASH" ? (
                                                    <label>
                                                        <span>Valor recebido</span>
                                                        <div><strong>R$</strong><input inputMode="numeric" value={pagamento.amountReceived} onChange={(evento) => atualizarPagamento(pagamento.id, "amountReceived", evento.target.value)} aria-label="Valor recebido em dinheiro"/></div>
                                                    </label>
                                                ) : (
                                                    <div className="pdv-recebido-fixo"><span>Valor recebido</span><strong>{moeda(amount)}</strong><small>EXATO</small></div>
                                                )}
                                            </div>
                                            <footer>
                                                <button type="button" onClick={() => aplicarRestante(pagamento.id)}>Aplicar restante</button>
                                                {pagamento.paymentMethod === "CASH" && <span>Troco deste pagamento: <strong>{moeda(trocoPagamento)}</strong></span>}
                                            </footer>
                                        </article>
                                    );
                                })}
                                </div>
                            )}

                            <div className={`pdv-rateio-status ${diferencaCentavos === 0 && pagamentosVenda.length ? "fechado" : diferencaCentavos < 0 ? "excedente" : "pendente"}`}>
                                <div><span>Distribuído</span><strong>{moeda(distribuidoCentavos / 100)}</strong></div>
                                <div>
                                    <span>{diferencaCentavos < 0 ? "Excedente" : "A distribuir"}</span>
                                    <strong>{moeda(Math.abs(diferencaCentavos) / 100)}</strong>
                                </div>
                                <b>{diferencaCentavos === 0 && pagamentosVenda.length ? "RATEIO FECHADO" : "RATEIO PENDENTE"}</b>
                            </div>
                        </div>

                        <div className="pdv-resumo-final">
                            <div className="pdv-totais">
                                <div><span>Subtotal</span><strong>{moeda(total)}</strong></div>
                                {trocoCentavos > 0 && <div><span>Troco total</span><strong className="pdv-troco">{moeda(trocoCentavos / 100)}</strong></div>}
                                <div className="pdv-total"><span>TOTAL</span><strong>{moeda(total)}</strong></div>
                            </div>
                            <div className="pdv-acoes">
                                <button className="pdv-button cancelar" type="button" onClick={cancelarVenda} disabled={!carrinho.length}><X size={17}/> Cancelar</button>
                                <button className="pdv-button finalizar" type="button" onClick={finalizarVenda} disabled={!caixaAberto || !carrinho.length}><CheckCircle2 size={19}/> {caixaAberto ? "Finalizar venda" : "Caixa fechado"}</button>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            {sucesso && (
                <div className="pdv-modal-fundo">
                    <section className="pdv-sucesso" role="dialog" aria-modal="true" aria-labelledby="pdv-sucesso-titulo">
                        <div className="pdv-titulo"><strong id="pdv-sucesso-titulo">Venda concluída</strong><button className="modal-fechar" type="button" onClick={fecharPosVenda} aria-label="Fechar"><X size={16}/></button></div>
                        <CheckCircle2 size={58}/>
                        <h2>Venda registrada com sucesso!</h2>
                        <p>Venda: <strong>#{String(sucesso.id).padStart(4, "0")}</strong> · Caixa <strong>#{sucesso.cashRegisterId}</strong></p>
                        <p>Total: <strong>{moeda(sucesso.total)}</strong></p>
                        <div className="pdv-sucesso-pagamentos">
                            {sucesso.payments.map((pagamento) => (
                                <div key={pagamento.paymentMethod}>
                                    <span>{rotulosPagamento[pagamento.paymentMethod]}</span>
                                    <strong>{moeda(pagamento.amount)}</strong>
                                    {pagamento.changeAmount > 0 && <small>Troco: {moeda(pagamento.changeAmount)}</small>}
                                </div>
                            ))}
                        </div>
                        {sucesso.payments.reduce((soma, pagamento) => soma + pagamento.changeAmount, 0) > 0 && (
                            <p className="pdv-troco-destaque">Troco total: <strong>{moeda(sucesso.payments.reduce((soma, pagamento) => soma + pagamento.changeAmount, 0))}</strong></p>
                        )}
                        <div className="pdv-impressao-pergunta">
                            <Printer size={24}/>
                            <div><strong>Deseja imprimir o cupom?</strong><span>Comprovante não fiscal em formato térmico de 80 mm.</span></div>
                        </div>

                        <section className="pdv-cupom" aria-label={`Cupom não fiscal da venda ${sucesso.id}`}>
                            <header><strong>ZAPAS</strong><span>CONTROLE DE ESTOQUE E VENDAS</span><b>COMPROVANTE NÃO FISCAL</b></header>
                            <dl><div><dt>VENDA</dt><dd>#{String(sucesso.id).padStart(4, "0")}</dd></div><div><dt>CAIXA</dt><dd>#{sucesso.cashRegisterId}</dd></div><div><dt>EMISSÃO</dt><dd>{dataHora(sucesso.createdAt)}</dd></div></dl>
                            <div className="pdv-cupom-itens"><div className="pdv-cupom-linha-cabecalho"><span>ITEM</span><span>VALOR</span></div>{sucesso.items.map((item, indice) => <article key={`${item.productId}-cupom-${indice}`}><strong>{item.productName}</strong><div><span>{item.quantity} × {moeda(item.unitPrice)}</span><b>{moeda(item.subTotal)}</b></div></article>)}</div>
                            <div className="pdv-cupom-pagamentos">{sucesso.payments.map((pagamento) => <p key={`${pagamento.paymentMethod}-cupom`}><span>{rotulosPagamento[pagamento.paymentMethod]}</span><strong>{moeda(pagamento.amount)}</strong></p>)}</div>
                            <div className="pdv-cupom-totais"><p><span>TOTAL</span><strong>{moeda(sucesso.total)}</strong></p><p><span>RECEBIDO</span><strong>{moeda(sucesso.payments.reduce((soma, pagamento) => soma + pagamento.amountReceived, 0))}</strong></p><p><span>TROCO</span><strong>{moeda(sucesso.payments.reduce((soma, pagamento) => soma + pagamento.changeAmount, 0))}</strong></p></div>
                            <footer><span>DOCUMENTO SEM VALOR FISCAL</span><strong>OBRIGADO PELA PREFERÊNCIA</strong></footer>
                        </section>

                        <div className="pdv-sucesso-acoes"><button className="pdv-button" type="button" onClick={fecharPosVenda}>Não imprimir</button><button className="pdv-button finalizar" type="button" onClick={imprimirCupom}><Printer size={17}/> Imprimir cupom</button></div>
                    </section>
                </div>
            )}
        </main>
    );
}

export default PDV;
