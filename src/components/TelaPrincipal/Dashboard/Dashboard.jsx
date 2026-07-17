import "./Dashboard.css";
import { Banknote, Boxes, CheckCircle2, LayoutDashboard, Package, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";

function carregarCaixa() {
    try {
        const caixaSalvo = JSON.parse(localStorage.getItem("inventory-demo-cash") || "null");
        return caixaSalvo ?? { status: "OPEN", openedAt: "08:00" };
    } catch {
        return { status: "OPEN", openedAt: "08:00" };
    }
}

function moeda(valor) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function Dashboard() {
    const [caixa] = useState(carregarCaixa);
    const caixaAberto = caixa.status === "OPEN";

    return(
        <main className="main-dashboard">
            <header className="cabecalho-dashboard">
                <div className="cabecalho-dashboard-conteudo">
                    <span className="cabecalho-dashboard-icone"><LayoutDashboard size={25}/></span>
                    <div><h1>Visão Geral</h1><p>Resumo do sistema de gerenciamento de estoque</p></div>
                </div>
                <div className="dashboard-controles" aria-hidden="true"><span>_</span><span>□</span><span>×</span></div>
            </header>

            <div className="cards">
                <div className="produtos-cadastrados">
                    <div className="card-icone">
                        <Package size={28}/>
                    </div>

                    <div className="card-informacoes">
                        <p>Produtos cadastrados</p>
                        <span className="quantidade-produtos">10</span>
                        <div className="status-produtos">
                            <span className="produtos-ativos">Ativos: 112</span>
                            <span aria-hidden="true">|</span>
                            <span className="produtos-inativos">Inativos: 16</span>
                        </div>
                    </div>
                </div>

                <div className="vendas-hoje">
                    <div className="card-icone">
                        <Banknote size={28}/>
                    </div>

                    <div className="card-informacoes">
                        <span>Vendas hoje</span>
                        <span className="valor-vendas">R$ 0,00</span>
                        <span>5 vendas realizadas</span>
                    </div>
                </div>  

                <div className="estoque-total">
                    <div className="card-icone">
                        <Boxes size={28}/>
                    </div>

                    <div className="card-informacoes">
                        <span>Estoque total</span>
                        <span className="quantidade-estoque">1.240</span>
                        <span>Itens em estoque</span>
                    </div>
                </div>

                <div className={`caixa-aberto ${caixaAberto ? "" : "caixa-encerrado"}`}>
                    <div className="card-icone">
                        <Wallet size={28}/>
                    </div>

                    <div className="card-informacoes">
                        <span>Caixa {caixaAberto ? "aberto" : "fechado"}</span>
                        <span>{caixaAberto ? `Desde ${caixa.openedAt}` : `Fechado às ${caixa.closedAtLabel}`}</span>
                    </div>

                    <span className={`status-caixa ${caixaAberto ? "aberto" : "fechado"}`}>{caixaAberto ? "Aberto" : "Fechado"}</span>
                </div>
            </div>

            <section className="dashboard-detalhes">
                <article className="painel-dashboard estoque-baixo">
                    <h2>Produtos com estoque baixo</h2>

                    <ul className="lista-estoque-baixo">
                        <li>
                            <div className="produto-imagem" aria-hidden="true"><Package size={25}/></div>
                            <div className="produto-dados">
                                <strong>Café tradicional</strong>
                                <span>Estoque atual: 5</span>
                            </div>
                            <span className="estoque-minimo">Mínimo: 10</span>
                        </li>
                        <li>
                            <div className="produto-imagem" aria-hidden="true"><Package size={25}/></div>
                            <div className="produto-dados">
                                <strong>Açúcar refinado</strong>
                                <span>Estoque atual: 3</span>
                            </div>
                            <span className="estoque-minimo">Mínimo: 8</span>
                        </li>
                        <li>
                            <div className="produto-imagem" aria-hidden="true"><Package size={25}/></div>
                            <div className="produto-dados">
                                <strong>Leite integral</strong>
                                <span>Estoque atual: 4</span>
                            </div>
                            <span className="estoque-minimo">Mínimo: 12</span>
                        </li>
                    </ul>
                </article>

                <article className="painel-dashboard vendas-recentes">
                    <div className="painel-titulo">
                        <h2>Vendas recentes</h2>
                        <Link to="/vendas">Ver todas</Link>
                    </div>

                    <div className="tabela-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Data</th>
                                    <th>Itens</th>
                                    <th>Total</th>
                                    <th>Pagamento</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>#105</td>
                                    <td>17/07/2026</td>
                                    <td>3</td>
                                    <td>R$ 84,90</td>
                                    <td><span className="pagamento pix">PIX</span></td>
                                </tr>
                                <tr>
                                    <td>#104</td>
                                    <td>17/07/2026</td>
                                    <td>5</td>
                                    <td>R$ 126,50</td>
                                    <td><span className="pagamento debito">DÉBITO</span></td>
                                </tr>
                                <tr>
                                    <td>#103</td>
                                    <td>17/07/2026</td>
                                    <td>2</td>
                                    <td>R$ 47,80</td>
                                    <td><span className="pagamento credito">CRÉDITO</span></td>
                                </tr>
                                <tr>
                                    <td>#102</td>
                                    <td>17/07/2026</td>
                                    <td>1</td>
                                    <td>R$ 18,00</td>
                                    <td><span className="pagamento pix">PIX</span></td>
                                </tr>
                                <tr>
                                    <td>#101</td>
                                    <td>17/07/2026</td>
                                    <td>4</td>
                                    <td>R$ 95,40</td>
                                    <td><span className="pagamento credito">CRÉDITO</span></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </article>

                <article className="painel-dashboard resumo-caixa">
                    <h2>Resumo do caixa (Hoje)</h2>

                    <dl>
                        <div>
                            <dt>Vendas em dinheiro</dt>
                            <dd className="valor-dinheiro">R$ 320,00</dd>
                        </div>
                        <div>
                            <dt>Vendas no cartão de débito</dt>
                            <dd className="valor-debito">R$ 486,50</dd>
                        </div>
                        <div>
                            <dt>Vendas no cartão de crédito</dt>
                            <dd className="valor-credito">R$ 742,90</dd>
                        </div>
                        <div>
                            <dt>Vendas via PIX</dt>
                            <dd className="valor-pix">R$ 615,80</dd>
                        </div>
                        <div className="total-vendas">
                            <dt>Total de vendas</dt>
                            <dd>R$ 2.165,20</dd>
                        </div>
                    </dl>

                    {!caixaAberto && (
                        <div className="caixa-fechado-info">
                            <CheckCircle2 size={20}/>
                            <span>Caixa fechado às {caixa.closedAtLabel}</span>
                            <strong>{moeda(caixa.countedCash)}</strong>
                        </div>
                    )}

                    <Link to="/caixa" className="btn-fechar-caixa">
                        <Wallet size={18}/>
                        <span>Ir para o Caixa</span>
                    </Link>
                </article>
            </section>
        </main>
    );
}

export default Dashboard;
