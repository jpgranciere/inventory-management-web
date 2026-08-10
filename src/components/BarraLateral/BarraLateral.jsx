import "./BarraLateral.css";
import {
  BarChart3,
  ChartNoAxesCombined,
  ClipboardList,
  ListRestart,
  PackageOpen,
  ScanBarcode,
  UserRoundCog,
  WalletCards
} from "lucide-react";
import { NavLink } from "react-router-dom";

function BarraLateral({ minimizada, mobileAberto = false, aoNavegar }) {
    return (
        <aside id="menu-lateral" className={`barra-lateral ${minimizada ? "minimizada" : ""} ${mobileAberto ? "mobile-aberta" : ""}`}>
            <div className="header-barra">
                <NavLink
                    className="logo"
                    to="/inicio"
                    onClick={aoNavegar}
                    aria-label="Ir para o início da ZAPAS"
                    title="Início"
                >
                    <h1 aria-label="ZAPAS">
                        <span className="logo-completa" aria-hidden="true">
                            <span className="logo-frente">ZAPAS</span>
                            <span className="logo-verso">ЗАПАС</span>
                        </span>
                        <span className="logo-reduzida" aria-hidden="true">ZP</span>
                    </h1>
                </NavLink>
            </div>

            <NavLink className="atalho-pdv" to="/pdv" onClick={aoNavegar}>
                <ScanBarcode size={21} strokeWidth={2.3}/>
                <span><strong>PDV</strong><small>Registrar venda</small></span>
            </NavLink>

            <nav className="options">
                <NavLink to="/visao-geral" onClick={aoNavegar}>
                    <ChartNoAxesCombined size={20} strokeWidth={2.3}/>
                    <span>Visão Geral</span>
                </NavLink>

                <NavLink to="/produtos" onClick={aoNavegar}>
                    <PackageOpen size={20} strokeWidth={2.3}/>
                    <span>Produtos</span>
                </NavLink>

                <NavLink to="/movimentacoes" onClick={aoNavegar}>
                    <ListRestart size={20} strokeWidth={2.3}/>
                    <span>Movimentações</span>                   
                </NavLink>

                <NavLink to="/vendas" onClick={aoNavegar}>
                    <ClipboardList size={20} strokeWidth={2.3}/>
                    <span>Histórico de Vendas</span>                    
                </NavLink>

                <NavLink to="/relatorios" onClick={aoNavegar}>
                    <BarChart3 size={20} strokeWidth={2.3}/>
                    <span>Relatórios</span>
                </NavLink>

                <NavLink to="/caixa" onClick={aoNavegar}>
                    <WalletCards size={20} strokeWidth={2.3}/>
                    <span>Caixa</span>       
                </NavLink>

            </nav>

            <div className="usuario">
                <div className="avatar">
                    <UserRoundCog size={24} strokeWidth={2.3}/>
                </div>

                <div className="usuario-dados">
                    <strong>Admin</strong>
                    <span>admin@email.com</span>
                </div>
            </div>
        </aside>
    );
}

export default BarraLateral;
