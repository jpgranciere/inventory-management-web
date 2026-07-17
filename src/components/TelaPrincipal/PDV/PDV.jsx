import "./PDV.css";
import {
    Banknote,
    CheckCircle2,
    CreditCard,
    CornerDownLeft,
    ExternalLink,
    Minus,
    Plus,
    QrCode,
    ScanBarcode,
    ShoppingCart,
    Trash2,
    X
} from "lucide-react";
import { useRef, useState } from "react";

const produtosDisponiveis = [
    { id: 1, name: "Teclado Mecânico", sku: "ELE-001", category: "Eletrônicos", price: 189.90, stock: 18 },
    { id: 2, name: "Mouse Óptico", sku: "ELE-002", category: "Eletrônicos", price: 49.90, stock: 8 },
    { id: 3, name: "Café Tradicional", sku: "ALI-014", category: "Alimentos", price: 18.50, stock: 32 },
    { id: 4, name: "Água Mineral", sku: "BEB-021", category: "Bebidas", price: 3.50, stock: 6 },
    { id: 5, name: "Detergente Neutro", sku: "LIM-008", category: "Limpeza", price: 4.75, stock: 25 },
    { id: 7, name: "Cabo USB-C", sku: "ELE-024", category: "Eletrônicos", price: 29.90, stock: 14 },
    { id: 8, name: "Refrigerante Cola", sku: "BEB-030", category: "Bebidas", price: 8.90, stock: 20 },
    { id: 9, name: "Biscoito Integral", sku: "ALI-027", category: "Alimentos", price: 6.80, stock: 16 }
];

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
    const [caixaAberto] = useState(() => {
        try {
            const caixa = JSON.parse(localStorage.getItem("inventory-demo-cash") || "null");
            return !caixa || caixa.status === "OPEN";
        } catch {
            return true;
        }
    });
    const [codigoBarras, setCodigoBarras] = useState("");
    const [carrinho, setCarrinho] = useState([]);
    const [pagamento, setPagamento] = useState("PIX");
    const [valorRecebido, setValorRecebido] = useState("");
    const [erro, setErro] = useState("");
    const [sucesso, setSucesso] = useState(null);
    const [ultimoProduto, setUltimoProduto] = useState(null);

    const total = carrinho.reduce((soma, item) => soma + item.price * item.quantity, 0);
    const quantidadeItens = carrinho.reduce((soma, item) => soma + item.quantity, 0);
    const recebido = pagamento === "CASH" ? Number(valorRecebido.replace(",", ".")) || 0 : total;
    const troco = Math.max(0, recebido - total);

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

        const sku = codigoBarras.trim().toUpperCase();
        if (!sku) return;

        const produto = produtosDisponiveis.find((item) => item.sku.toUpperCase() === sku);
        if (!produto) {
            setErro(`Produto com SKU “${sku}” não encontrado.`);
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
        setValorRecebido("");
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

        const venda = {
            id: Date.now(),
            createdAt: new Date().toISOString(),
            total,
            items: carrinho.map((item) => ({
                productId: item.id,
                productName: item.name,
                quantity: item.quantity,
                unitPrice: item.price,
                subTotal: item.price * item.quantity
            })),
            paymentMethod: pagamento,
            amountPaid: recebido,
            changeAmount: troco
        };

        const vendasSalvas = JSON.parse(localStorage.getItem("inventory-demo-sales") || "[]");
        localStorage.setItem("inventory-demo-sales", JSON.stringify([venda, ...vendasSalvas]));
        setSucesso(venda);
        cancelarVenda();
    }

    return (
        <main className="pdv-page">
            <header className="pdv-cabecalho">
                <div><span><ShoppingCart size={27}/></span><div><h1>Ponto de venda</h1><p>Monte o carrinho e finalize a venda</p></div></div>
                <div className="pdv-cabecalho-acoes">
                    <a className="pdv-nova-guia" href="/visao-geral" target="_blank" rel="noopener noreferrer" title="Abrir a Visão Geral sem fechar este PDV">
                        <ExternalLink size={17}/><span>Abrir sistema em nova guia</span>
                    </a>
                    <div className={`pdv-caixa-status ${caixaAberto ? "aberto" : "fechado"}`}><i/> Caixa {caixaAberto ? "aberto" : "fechado"} <strong>#001</strong></div>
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
                        <p>O leitor preencherá o SKU e enviará automaticamente. Para testar, digite um SKU e pressione Enter.</p>
                        <form className="pdv-leitor-form" onSubmit={biparProduto}>
                            <ScanBarcode size={25}/>
                            <input
                                ref={leitorRef}
                                value={codigoBarras}
                                onChange={(evento) => { setCodigoBarras(evento.target.value.toUpperCase()); setErro(""); }}
                                placeholder="AGUARDANDO LEITURA..."
                                aria-label="Código de barras ou SKU"
                                autoComplete="off"
                                autoFocus
                                disabled={!caixaAberto}
                            />
                            <button type="submit" disabled={!caixaAberto || !codigoBarras.trim()}><CornerDownLeft size={18}/> Adicionar</button>
                        </form>
                        <small className="pdv-leitor-exemplos">SKUs para demonstração: ELE-001, ELE-002, ALI-014, BEB-021, LIM-008</small>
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
                    <div className="pdv-titulo"><strong>2. Carrinho ({quantidadeItens} item(ns))</strong><span>_ □ ×</span></div>
                    <div className="pdv-itens">
                        {carrinho.map((item) => (
                            <article key={item.id}>
                                <div><strong>{item.name}</strong><small>{item.sku} · {moeda(item.price)} cada</small></div>
                                <div className="pdv-contador">
                                    <button type="button" onClick={() => alterarQuantidade(item.id, -1)} aria-label={`Diminuir ${item.name}`}><Minus size={14}/></button>
                                    <span>{item.quantity}</span>
                                    <button type="button" onClick={() => alterarQuantidade(item.id, 1)} disabled={item.quantity >= item.stock} aria-label={`Aumentar ${item.name}`}><Plus size={14}/></button>
                                </div>
                                <b>{moeda(item.price * item.quantity)}</b>
                                <button className="pdv-remover" type="button" onClick={() => removerProduto(item.id)} aria-label={`Remover ${item.name}`}><Trash2 size={16}/></button>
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
                            <label className="pdv-recebido"><span>Valor recebido</span><div><strong>R$</strong><input inputMode="decimal" value={valorRecebido} onChange={(evento) => { setValorRecebido(evento.target.value); setErro(""); }} placeholder="0,00"/></div></label>
                        )}
                    </div>

                    <div className="pdv-totais">
                        <div><span>Subtotal</span><strong>{moeda(total)}</strong></div>
                        {pagamento === "CASH" && <div><span>Troco</span><strong className="pdv-troco">{moeda(troco)}</strong></div>}
                        <div className="pdv-total"><span>TOTAL</span><strong>{moeda(total)}</strong></div>
                    </div>
                    <div className="pdv-acoes">
                        <button className="pdv-button cancelar" type="button" onClick={cancelarVenda} disabled={!carrinho.length}><X size={17}/> Cancelar</button>
                        <button className="pdv-button finalizar" type="button" onClick={finalizarVenda} disabled={!caixaAberto}><CheckCircle2 size={19}/> {caixaAberto ? "Finalizar venda" : "Caixa fechado"}</button>
                    </div>
                </section>
            </div>

            {sucesso && (
                <div className="pdv-modal-fundo">
                    <section className="pdv-sucesso" role="dialog" aria-modal="true" aria-labelledby="pdv-sucesso-titulo">
                        <div className="pdv-titulo"><strong id="pdv-sucesso-titulo">Venda concluída</strong><button type="button" onClick={() => setSucesso(null)}><X size={16}/></button></div>
                        <CheckCircle2 size={58}/>
                        <h2>Venda registrada com sucesso!</h2>
                        <p>Código demonstrativo: <strong>#{String(sucesso.id).slice(-6)}</strong></p>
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
