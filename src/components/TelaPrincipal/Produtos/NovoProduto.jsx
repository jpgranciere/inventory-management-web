import "./NovoProduto.css";
import {
    AlertTriangle,
    ArrowLeft,
    Barcode,
    Box,
    Check,
    ChevronRight,
    ClipboardCheck,
    PackagePlus,
    Save,
    ShieldCheck,
    Tag
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { saveProduct } from "../../../data/inventoryStore";
import { converterCampoMonetario, formatarCampoMonetario } from "../../../utils/moneyInput";

const categorias = [
    { valor: "ELETRONICOS", rotulo: "Eletrônicos" },
    { valor: "LIMPEZA", rotulo: "Limpeza" },
    { valor: "BEBIDAS", rotulo: "Bebidas" },
    { valor: "ALIMENTOS", rotulo: "Alimentos" },
    { valor: "OUTROS", rotulo: "Outros" }
];

const formularioInicial = {
    name: "",
    description: "",
    sku: "",
    gtin: "",
    category: "ELETRONICOS",
    minStockQuantity: 10,
    price: "0,00"
};

function NovoProduto() {
    const navigate = useNavigate();
    const [formulario, setFormulario] = useState(formularioInicial);
    const [erro, setErro] = useState("");
    const [salvando, setSalvando] = useState(false);

    function atualizarCampo(campo, valor) {
        setFormulario((atual) => ({ ...atual, [campo]: valor }));
        if (erro) setErro("");
    }

    function salvar(evento) {
        evento.preventDefault();
        setSalvando(true);

        try {
            saveProduct({
                ...formulario,
                name: formulario.name.trim(),
                description: formulario.description.trim(),
                gtin: formulario.gtin.trim(),
                price: converterCampoMonetario(formulario.price)
            });
            navigate("/produtos", { replace: true });
        } catch (error) {
            setErro(error.message || "Não foi possível cadastrar o produto.");
            setSalvando(false);
        }
    }

    return (
        <main className="novo-produto-page">
            <nav className="novo-produto-trilha" aria-label="Navegação estrutural">
                <button type="button" onClick={() => navigate("/produtos")}>
                    <ArrowLeft size={16}/>
                    Produtos
                </button>
                <ChevronRight size={14} aria-hidden="true"/>
                <strong>Novo cadastro</strong>
            </nav>

            <header className="novo-produto-cabecalho">
                <div className="novo-produto-cabecalho-icone" aria-hidden="true">
                    <PackagePlus size={30} strokeWidth={2.4}/>
                </div>
                <div>
                    <span className="novo-produto-supratitulo">Catálogo central · formulário 01</span>
                    <h1>Novo produto</h1>
                    <p>Registre a identidade comercial e os parâmetros de controle do item.</p>
                </div>
                <span className="novo-produto-carimbo" aria-hidden="true">ZP<br/>NOVO</span>
            </header>

            <form className="novo-produto-layout" onSubmit={salvar}>
                <div className="novo-produto-formulario">
                    <section className="novo-produto-bloco" aria-labelledby="secao-identificacao">
                        <div className="novo-produto-bloco-titulo">
                            <span>01</span>
                            <div>
                                <h2 id="secao-identificacao">Identificação</h2>
                                <p>Como o produto será reconhecido no catálogo.</p>
                            </div>
                        </div>

                        <div className="novo-produto-grid">
                            <label className="novo-produto-campo-largo">
                                <span>Nome do produto <b>*</b></span>
                                <input
                                    autoFocus
                                    required
                                    maxLength="100"
                                    value={formulario.name}
                                    onChange={(evento) => atualizarCampo("name", evento.target.value)}
                                    placeholder="Ex.: Café torrado 500 g"
                                />
                                <small>Use um nome curto e fácil de localizar.</small>
                            </label>

                            <label className="novo-produto-campo-largo">
                                <span>Descrição <b>*</b></span>
                                <textarea
                                    required
                                    rows="4"
                                    maxLength="240"
                                    value={formulario.description}
                                    onChange={(evento) => atualizarCampo("description", evento.target.value)}
                                    placeholder="Características, marca, tamanho ou apresentação do item."
                                />
                                <small>{formulario.description.length}/240 caracteres</small>
                            </label>
                        </div>
                    </section>

                    <section className="novo-produto-bloco" aria-labelledby="secao-codigos">
                        <div className="novo-produto-bloco-titulo">
                            <span>02</span>
                            <div>
                                <h2 id="secao-codigos">Classificação e códigos</h2>
                                <p>Dados usados na busca, conferência e leitura no PDV.</p>
                            </div>
                        </div>

                        <div className="novo-produto-grid">
                            <label>
                                <span>SKU <b>*</b></span>
                                <div className="novo-produto-input-icone">
                                    <Tag size={17}/>
                                    <input
                                        required
                                        maxLength="30"
                                        value={formulario.sku}
                                        onChange={(evento) => atualizarCampo("sku", evento.target.value.toUpperCase())}
                                        placeholder="ALI-001"
                                    />
                                </div>
                                <small>Identificador único interno.</small>
                            </label>

                            <label>
                                <span>GTIN / código de barras</span>
                                <div className="novo-produto-input-icone">
                                    <Barcode size={18}/>
                                    <input
                                        inputMode="numeric"
                                        maxLength="14"
                                        value={formulario.gtin}
                                        onChange={(evento) => atualizarCampo("gtin", evento.target.value.replace(/\D/g, ""))}
                                        placeholder="7890000000000"
                                    />
                                </div>
                                <small>Opcional, com até 14 dígitos.</small>
                            </label>

                            <label className="novo-produto-campo-largo">
                                <span>Categoria <b>*</b></span>
                                <select value={formulario.category} onChange={(evento) => atualizarCampo("category", evento.target.value)}>
                                    {categorias.map((item) => <option key={item.valor} value={item.valor}>{item.rotulo}</option>)}
                                </select>
                            </label>
                        </div>
                    </section>

                    <section className="novo-produto-bloco" aria-labelledby="secao-controle">
                        <div className="novo-produto-bloco-titulo">
                            <span>03</span>
                            <div>
                                <h2 id="secao-controle">Preço e controle</h2>
                                <p>Defina o valor de venda e o limite de reposição.</p>
                            </div>
                        </div>

                        <div className="novo-produto-grid">
                            <label>
                                <span>Preço de venda (R$) <b>*</b></span>
                                <input
                                    required
                                    inputMode="numeric"
                                    value={formulario.price}
                                    onChange={(evento) => atualizarCampo("price", formatarCampoMonetario(evento.target.value))}
                                />
                            </label>

                            <label>
                                <span>Estoque mínimo <b>*</b></span>
                                <input
                                    required
                                    type="number"
                                    min="10"
                                    value={formulario.minStockQuantity}
                                    onChange={(evento) => atualizarCampo("minStockQuantity", evento.target.value)}
                                />
                                <small>O valor mínimo permitido é 10.</small>
                            </label>
                        </div>
                    </section>

                    {erro && (
                        <p className="novo-produto-erro" role="alert">
                            <AlertTriangle size={18}/>
                            {erro}
                        </p>
                    )}

                    <footer className="novo-produto-acoes">
                        <p><b>*</b> Campos obrigatórios</p>
                        <div>
                            <button className="novo-produto-cancelar" type="button" onClick={() => navigate("/produtos")}>Cancelar</button>
                            <button className="novo-produto-salvar" type="submit" disabled={salvando}>
                                <Save size={18}/>
                                {salvando ? "Salvando..." : "Salvar produto"}
                            </button>
                        </div>
                    </footer>
                </div>

                <aside className="novo-produto-painel">
                    <div className="novo-produto-painel-faixa">PROTOCOLO DE CADASTRO</div>
                    <div className="novo-produto-painel-conteudo">
                        <ClipboardCheck size={38} aria-hidden="true"/>
                        <h2>Antes de salvar</h2>
                        <ul>
                            <li><Check size={15}/> Confirme se o SKU é único.</li>
                            <li><Check size={15}/> Revise nome e categoria.</li>
                            <li><Check size={15}/> Informe o preço de venda.</li>
                        </ul>
                    </div>

                    <div className="novo-produto-resumo">
                        <span>Prévia do registro</span>
                        <strong>{formulario.name.trim() || "Produto sem nome"}</strong>
                        <code>{formulario.sku.trim() || "SKU PENDENTE"}</code>
                        <p><Box size={15}/> Estoque inicial: <b>0 un.</b></p>
                    </div>

                    <div className="novo-produto-seguranca">
                        <ShieldCheck size={20}/>
                        <p><strong>Fluxo seguro</strong><span>O item será criado como ativo. O estoque deve ser lançado em Movimentações.</span></p>
                    </div>
                </aside>
            </form>
        </main>
    );
}

export default NovoProduto;
