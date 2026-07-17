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

function BarraLateral({ minimizada }) {
    return (
        <aside id="menu-lateral" className={`barra-lateral ${minimizada ? "minimizada" : ""}`}>
            <div className="header-barra">
                <div className="logo">
                    <h1 aria-label="Inventory Manager">
                        <span className="logo-completa" aria-hidden="true">Inventory Manager</span>
                        <span className="logo-reduzida" aria-hidden="true">IM</span>
                    </h1>
                </div>
            </div>

            <NavLink className="atalho-pdv" to="/pdv">
                <ShoppingCart size={21}/>
                <span><strong>PDV</strong><small>Registrar venda</small></span>
            </NavLink>

            <nav className="options">
                <NavLink to="/visao-geral">
                    <LayoutDashboard size={20}/>
                    <span>Visão Geral</span>
                </NavLink>

                <NavLink to="/produtos">
                    <Package size={20}/>
                    <span>Produtos</span>
                </NavLink>

                <NavLink to="/movimentacoes">
                    <ArrowLeftRight size={20}/>
                    <span>Movimentações</span>                   
                </NavLink>

                <NavLink to="/vendas">
                    <ReceiptText size={20}/>
                    <span>Histórico de Vendas</span>                    
                </NavLink>

                <NavLink to="/caixa">
                    <Wallet size={20}/>
                    <span>Caixa</span>       
                </NavLink>

            </nav>

            <div className="usuario">
                <div className="avatar">
                    <Users size={24}/>
                </div>

                <div>
                    <strong>Admin</strong>
                    <span>admin@email.com</span>
                </div>
            </div>
        </aside>
    );
}

export default BarraLateral;
