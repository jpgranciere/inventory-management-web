import "./Inicio.css";
import {
    ArrowUpRight,
    ChartNoAxesCombined,
    ListRestart,
    PackageOpen,
    ScanBarcode,
    Star
} from "lucide-react";
import { Link } from "react-router-dom";
import zapasPoster from "../../../assets/zapas-soviet-poster.jpg";

const atalhos = [
    {
        titulo: "Visão geral",
        descricao: "Acompanhe vendas, estoque e o estado atual do caixa.",
        rota: "/visao-geral",
        icone: ChartNoAxesCombined,
        codigo: "01"
    },
    {
        titulo: "Ponto de venda",
        descricao: "Inicie uma operação e registre uma nova venda.",
        rota: "/pdv",
        icone: ScanBarcode,
        codigo: "02"
    },
    {
        titulo: "Produtos",
        descricao: "Consulte e organize o catálogo da operação.",
        rota: "/produtos",
        icone: PackageOpen,
        codigo: "03"
    },
    {
        titulo: "Movimentações",
        descricao: "Controle entradas, saídas e ajustes de estoque.",
        rota: "/movimentacoes",
        icone: ListRestart,
        codigo: "04"
    }
];

function Inicio() {
    return (
        <main className="inicio-page">
            <section className="inicio-hero" aria-labelledby="inicio-titulo">
                <div className="inicio-hero-conteudo">
                    <span className="inicio-codigo"><Star size={16} aria-hidden="true"/> ZP—CENTRAL / 2026</span>
                    <p className="inicio-saudacao">Sessão do operador iniciada</p>
                    <h1 id="inicio-titulo">Bem-vindo à <strong>ZAPAS.</strong></h1>
                    <p className="inicio-resumo">
                        Estoque sob controle. Operação em movimento. Escolha um setor para começar o turno.
                    </p>
                    <Link className="inicio-acao-principal" to="/visao-geral">
                        Abrir visão geral
                        <ArrowUpRight size={20} strokeWidth={2.3} aria-hidden="true"/>
                    </Link>
                </div>

                <div className="inicio-poster-moldura" aria-hidden="true">
                    <span className="inicio-poster-etiqueta">ZAPAS / OPERAÇÃO</span>
                    <img src={zapasPoster} alt=""/>
                </div>
            </section>

            <section className="inicio-setores" aria-labelledby="inicio-setores-titulo">
                <header className="inicio-setores-cabecalho">
                    <span>Rotas operacionais</span>
                    <h2 id="inicio-setores-titulo">Escolha seu setor</h2>
                </header>

                <div className="inicio-atalhos">
                    {atalhos.map(({ titulo, descricao, rota, icone: Icone, codigo }) => (
                        <Link className="inicio-atalho" to={rota} key={rota}>
                            <span className="inicio-atalho-codigo">{codigo}</span>
                            <span className="inicio-atalho-icone"><Icone size={26} strokeWidth={2.3} aria-hidden="true"/></span>
                            <strong>{titulo}</strong>
                            <span className="inicio-atalho-descricao">{descricao}</span>
                            <span className="inicio-atalho-link">
                                Acessar <ArrowUpRight size={17} strokeWidth={2.3} aria-hidden="true"/>
                            </span>
                        </Link>
                    ))}
                </div>
            </section>
        </main>
    );
}

export default Inicio;
