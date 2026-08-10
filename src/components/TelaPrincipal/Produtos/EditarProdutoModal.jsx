import "./Produtos.css";
import { AlertTriangle, Save, X } from "lucide-react";
import { useState } from "react";
import { saveProduct } from "../../../data/inventoryStore";
import { converterCampoMonetario, formatarCampoMonetario, formatarValorParaCampo } from "../../../utils/moneyInput";

const categorias = [
    { valor: "ELETRONICOS", rotulo: "Eletrônicos" },
    { valor: "LIMPEZA", rotulo: "Limpeza" },
    { valor: "BEBIDAS", rotulo: "Bebidas" },
    { valor: "ALIMENTOS", rotulo: "Alimentos" },
    { valor: "OUTROS", rotulo: "Outros" }
];

function formatarMoeda(valor) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function criarFormulario(produto) {
    return {
        name: produto.name,
        description: produto.description,
        sku: produto.sku,
        gtin: produto.gtin || "",
        category: produto.category,
        minStockQuantity: produto.minStockQuantity,
        price: formatarValorParaCampo(produto.price)
    };
}

function EditarProdutoModal({ produto, aoFechar, aoSalvar }) {
    const [formulario, setFormulario] = useState(() => criarFormulario(produto));
    const [confirmacao, setConfirmacao] = useState(null);
    const [erro, setErro] = useState("");

    function solicitarSalvamento(evento) {
        evento.preventDefault();
        setErro("");
        setConfirmacao({ ...formulario, price: converterCampoMonetario(formulario.price) });
    }

    function confirmarSalvamento() {
        try {
            const produtoAtualizado = saveProduct(confirmacao, produto.id);
            aoSalvar(produtoAtualizado);
        } catch (error) {
            setConfirmacao(null);
            setErro(error.message);
        }
    }

    return (
        <>
            <div className="modal-fundo" role="presentation" onMouseDown={(evento) => evento.target === evento.currentTarget && aoFechar()}>
                <section className="produto-modal" role="dialog" aria-modal="true" aria-labelledby="produto-modal-titulo">
                    <div className="janela-titulo">
                        <strong id="produto-modal-titulo">Editar produto</strong>
                        <button className="modal-fechar" type="button" onClick={aoFechar} aria-label="Fechar"><X size={16}/></button>
                    </div>
                    <form onSubmit={solicitarSalvamento}>
                        <fieldset>
                            <legend>Dados do produto</legend>
                            <div className="form-grid">
                                <label className="form-campo-largo">
                                    <span>Nome *</span>
                                    <input required maxLength="100" value={formulario.name} onChange={(evento) => setFormulario({ ...formulario, name: evento.target.value })}/>
                                </label>
                                <label className="form-campo-largo">
                                    <span>Descrição *</span>
                                    <textarea required rows="3" value={formulario.description} onChange={(evento) => setFormulario({ ...formulario, description: evento.target.value })}/>
                                </label>
                                <label>
                                    <span>SKU *</span>
                                    <input required value={formulario.sku} onChange={(evento) => setFormulario({ ...formulario, sku: evento.target.value.toUpperCase() })}/>
                                </label>
                                <label>
                                    <span>GTIN / código de barras</span>
                                    <input inputMode="numeric" maxLength="14" value={formulario.gtin} onChange={(evento) => setFormulario({ ...formulario, gtin: evento.target.value.replace(/\D/g, "") })}/>
                                </label>
                                <label>
                                    <span>Categoria *</span>
                                    <select value={formulario.category} onChange={(evento) => setFormulario({ ...formulario, category: evento.target.value })}>
                                        {categorias.map((item) => <option key={item.valor} value={item.valor}>{item.rotulo}</option>)}
                                    </select>
                                </label>
                                <label>
                                    <span>Estoque mínimo *</span>
                                    <input required type="number" min="10" value={formulario.minStockQuantity} onChange={(evento) => setFormulario({ ...formulario, minStockQuantity: evento.target.value })}/>
                                    <small>O backend exige no mínimo 10.</small>
                                </label>
                                <label>
                                    <span>Preço (R$) *</span>
                                    <input required inputMode="numeric" placeholder="0,00" value={formulario.price} onChange={(evento) => setFormulario({ ...formulario, price: formatarCampoMonetario(evento.target.value) })}/>
                                </label>
                            </div>
                        </fieldset>
                        {erro && <p className="form-erro" role="alert"><AlertTriangle size={16}/> {erro}</p>}
                        <p className="form-aviso">Alterações de quantidade continuam sendo registradas exclusivamente em Movimentações.</p>
                        <div className="modal-botoes">
                            <button className="win98-button" type="button" onClick={aoFechar}><X size={16}/> Cancelar</button>
                            <button className="win98-button primario" type="submit"><Save size={16}/> Salvar alterações</button>
                        </div>
                    </form>
                </section>
            </div>

            {confirmacao && (
                <div className="modal-fundo modal-fundo-confirmacao" role="presentation">
                    <section className="confirmacao-modal confirmacao-salvamento-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirmacao-salvamento-titulo">
                        <div className="janela-titulo">
                            <strong id="confirmacao-salvamento-titulo">Confirmar alterações</strong>
                            <button className="modal-fechar" type="button" onClick={() => setConfirmacao(null)} aria-label="Fechar"><X size={16}/></button>
                        </div>
                        <div className="confirmacao-conteudo confirmacao-salvamento-conteudo">
                            <AlertTriangle size={40}/>
                            <div>
                                <strong>Salvar as alterações deste produto?</strong>
                                <p>Os dados de “{produto.name}” serão atualizados imediatamente.</p>
                            </div>
                        </div>
                        <dl className="confirmacao-salvamento-resumo">
                            <div><dt>Produto</dt><dd>{confirmacao.name}</dd></div>
                            <div><dt>SKU</dt><dd>{confirmacao.sku}</dd></div>
                            <div><dt>Preço</dt><dd>{formatarMoeda(confirmacao.price)}</dd></div>
                            <div><dt>Estoque mínimo</dt><dd>{confirmacao.minStockQuantity} un.</dd></div>
                        </dl>
                        <div className="modal-botoes">
                            <button className="win98-button" type="button" onClick={() => setConfirmacao(null)}>Voltar e revisar</button>
                            <button className="win98-button primario" type="button" onClick={confirmarSalvamento}><Save size={16}/> Confirmar e salvar</button>
                        </div>
                    </section>
                </div>
            )}
        </>
    );
}

export default EditarProdutoModal;
