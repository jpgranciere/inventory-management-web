import "./PDV.css";
import {
    Banknote,
    CheckCircle2,
    CreditCard,
    CornerDownLeft,
    ExternalLink,
    QrCode,
    ScanBarcode,
    ShoppingCart,
    X
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { findProductByCode, getOpenCashRegister, registerSale } from "../../../data/inventoryStore";
import { converterCampoMonetario, formatarCampoMonetario } from "../../../utils/moneyInput";

const pagamentos = [
    { value: "PIX", label: "PIX", icon: QrCode },
    { value: "DEBIT_CARD", label: "Débito", icon: CreditCard },
    { value: "CREDIT_CARD", label: "Crédito", icon: CreditCard },
    { value: "CASH", label: "Dinheiro", icon: Banknote }
];

function moeda(valor) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function PDV() {
    const leitorRef = useRef(null);
    const [caixa, setCaixa] = useState(getOpenCashRegister);
    const [codigoBarras, setCodigoBarras] = useState("");
    const [carrinho, setCarrinho] = useState([]);
    const [pagamento, setPagamento] = useState("PIX");
    const [valorRecebido, setValorRecebido] = useState("0,00");
    const [erro, setErro] = useState("");
    const [sucesso, setSucesso] = useState(null);
    const [ultimoProduto, setUltimoProduto] = useState(null);
    const caixaAberto = Boolean(caixa);

    const total = carrinho.reduce((soma, item) => soma + item.price * item.quantity, 0);
    const quantidadeItens = carrinho.reduce((soma, item) => soma + item.quantity, 0);
    const recebido = pagamento === "CASH" ? converterCampoMonetario(valorRecebido) : total;
    const troco = Math.max(0, recebido - total);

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

    function cancelarVenda() {
        setCarrinho([]);
        setCodigoBarras("");
        setPagamento("PIX");
        setValorRecebido("0,00");
        setErro("");
        setUltimoProduto(null);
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
        if (pagamento === "CASH" && recebido < total) {
            setErro(`Valor insuficiente. Faltam ${moeda(total - recebido)}.`);
            return;
        }

        try {
            const venda = registerSale({
                items: carrinho.map((item) => ({ productId: item.id, quantity: item.quantity })),
                paymentMethod: pagamento,
                amountPaid: recebido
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

            {!caixaAberto && <div className="pdv-caixa-bloqueado">⚠ O caixa está fechado. A seleção de produtos e a finalização de vendas estão bloqueadas.</div>}
            {erro && <p className="pdv-erro pdv-erro-global">⚠ {erro}</p>}

            <div className="pdv-layout">
                <section className="pdv-janela pdv-produtos">
                    <div className="pdv-titulo"><strong>1. Leitor de código de barras</strong><span>_ □ ×</span></div>
                    <div className="pdv-leitor-area">
                        <span className="pdv-leitor-icone"><ScanBarcode size={72}/></span>
                        <h2>Bipe o código de barras do produto</h2>
                        <p>O leitor aceita SKU ou GTIN. Para testar, digite um dos códigos e pressione Enter.</p>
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
                        {ultimoProduto && (
                            <div className="pdv-ultimo-produto">
                                <span>✓ Produto adicionado</span>
                                <strong>{ultimoProduto.name}</strong>
                                <code>{ultimoProduto.sku}</code>
                                <b>{moeda(ultimoProduto.price)}</b>
                            </div>
                        )}
                    </div>
                </section>

                <section className="pdv-janela pdv-carrinho">
                    <div className="pdv-titulo">
                        <strong>2. Carrinho ({quantidadeItens} {quantidadeItens === 1 ? "item" : "itens"})</strong>
                        <span>_ □ ×</span>
                    </div>
                    <div className="pdv-itens">
                        {carrinho.map((item) => (
                            <article key={item.id}>
                                <div><strong>{item.name}</strong><small>{item.sku} · {moeda(item.price)} cada</small></div>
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
                        {!carrinho.length && <div className="pdv-carrinho-vazio"><ShoppingCart size={42}/><strong>Carrinho vazio</strong><span>Bipe um produto para começar.</span></div>}
                    </div>

                    <div className="pdv-pagamento">
                        <h2>3. Forma de pagamento</h2>
                        <div className="pdv-pagamento-opcoes">
                            {pagamentos.map(({ value, label, icon: Icon }) => (
                                <button key={value} className={pagamento === value ? "selecionado" : ""} type="button" onClick={() => { setPagamento(value); setErro(""); }}>
                                    <Icon size={20}/><span>{label}</span>
                                </button>
                            ))}
                        </div>
                        {pagamento === "CASH" && (
                            <label className="pdv-recebido"><span>Valor recebido</span><div><strong>R$</strong><input inputMode="numeric" value={valorRecebido} onChange={(evento) => { setValorRecebido(formatarCampoMonetario(evento.target.value)); setErro(""); }} placeholder="0,00"/></div></label>
                        )}
                    </div>

                    <div className="pdv-resumo-final">
                        <div className="pdv-totais">
                            <div><span>Subtotal</span><strong>{moeda(total)}</strong></div>
                            {pagamento === "CASH" && <div><span>Troco</span><strong className="pdv-troco">{moeda(troco)}</strong></div>}
                            <div className="pdv-total"><span>TOTAL</span><strong>{moeda(total)}</strong></div>
                        </div>
                        <div className="pdv-acoes">
                            <button className="pdv-button cancelar" type="button" onClick={cancelarVenda} disabled={!carrinho.length}><X size={17}/> Cancelar</button>
                            <button className="pdv-button finalizar" type="button" onClick={finalizarVenda} disabled={!caixaAberto}><CheckCircle2 size={19}/> {caixaAberto ? "Finalizar venda" : "Caixa fechado"}</button>
                        </div>
                    </div>
                </section>
            </div>

            {sucesso && (
                <div className="pdv-modal-fundo">
                    <section className="pdv-sucesso" role="dialog" aria-modal="true" aria-labelledby="pdv-sucesso-titulo">
                        <div className="pdv-titulo"><strong id="pdv-sucesso-titulo">Venda concluída</strong><button className="modal-fechar" type="button" onClick={() => setSucesso(null)} aria-label="Fechar"><X size={16}/></button></div>
                        <CheckCircle2 size={58}/>
                        <h2>Venda registrada com sucesso!</h2>
                        <p>Venda: <strong>#{String(sucesso.id).padStart(4, "0")}</strong> · Caixa <strong>#{sucesso.cashRegisterId}</strong></p>
                        <p>Total: <strong>{moeda(sucesso.total)}</strong></p>
                        {sucesso.changeAmount > 0 && <p className="pdv-troco-destaque">Troco: <strong>{moeda(sucesso.changeAmount)}</strong></p>}
                        <button className="pdv-button finalizar" type="button" onClick={() => setSucesso(null)}>Nova venda</button>
                    </section>
                </div>
            )}
        </main>
    );
}

export default PDV;
