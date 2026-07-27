import "./BarraLateral.css";
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  ShoppingCart,
  ReceiptText,
  Wallet,
  Users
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
                        <span className="logo-completa" aria-hidden="true">ZAPAS</span>
                        <span className="logo-reduzida" aria-hidden="true">ZP</span>
                    </h1>
                </NavLink>
            </div>

            <NavLink className="atalho-pdv" to="/pdv" onClick={aoNavegar}>
                <ShoppingCart size={21}/>
                <span><strong>PDV</strong><small>Registrar venda</small></span>
            </NavLink>

            <nav className="options">
                <NavLink to="/visao-geral" onClick={aoNavegar}>
                    <LayoutDashboard size={20}/>
                    <span>Visão Geral</span>
                </NavLink>

                <NavLink to="/produtos" onClick={aoNavegar}>
                    <Package size={20}/>
                    <span>Produtos</span>
                </NavLink>

                <NavLink to="/movimentacoes" onClick={aoNavegar}>
                    <ArrowLeftRight size={20}/>
                    <span>Movimentações</span>                   
                </NavLink>

                <NavLink to="/vendas" onClick={aoNavegar}>
                    <ReceiptText size={20}/>
                    <span>Histórico de Vendas</span>                    
                </NavLink>

                <NavLink to="/caixa" onClick={aoNavegar}>
                    <Wallet size={20}/>
                    <span>Caixa</span>       
                </NavLink>

            </nav>

            <div className="usuario">
                <div className="avatar">
                    <Users size={24}/>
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
