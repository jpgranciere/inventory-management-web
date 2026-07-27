import "./BarraSuperior.css"
import { ArrowLeft, Bell, ChevronLeft, ChevronRight, LogOut, Menu, Monitor, X } from "lucide-react";

function BarraSuperior({ menuMinimizado, menuMobileAberto, aoAlternarMenu, aoAlternarMenuMobile, modoPDV = false, aoVoltar, aoSair }){
    return(
        <div className={`barra-superior ${modoPDV ? "barra-superior-pdv" : ""}`}>
            {modoPDV ? (
                <button className="btn-voltar-pdv" type="button" onClick={aoVoltar} aria-label="Voltar à Visão Geral" title="Voltar à Visão Geral">
                    <ArrowLeft size={19}/><span>Voltar à Visão Geral</span>
                </button>
            ) : (
                <>
                    <button
                        className="btn-menu-lateral"
                        type="button"
                        onClick={aoAlternarMenu}
                        aria-controls="menu-lateral"
                        aria-expanded={!menuMinimizado}
                        aria-label={menuMinimizado ? "Expandir menu lateral" : "Minimizar menu lateral"}
                        title={menuMinimizado ? "Expandir menu lateral" : "Minimizar menu lateral"}
                    >
                        {menuMinimizado ? <ChevronRight size={20}/> : <ChevronLeft size={20}/>}
                    </button>
                    <button
                        className="btn-menu-mobile"
                        type="button"
                        onClick={aoAlternarMenuMobile}
                        aria-controls="menu-lateral"
                        aria-expanded={menuMobileAberto}
                        aria-label={menuMobileAberto ? "Fechar menu" : "Abrir menu"}
                        title={menuMobileAberto ? "Fechar menu" : "Abrir menu"}
                    >
                        {menuMobileAberto ? <X size={21}/> : <Menu size={21}/>}
                    </button>
                </>
            )}

            <div className="barra-superior-titulo">
                <Monitor size={18}/>
                <strong>{modoPDV ? "Ponto de Venda" : "ZAPAS"}</strong>
            </div>

            {!modoPDV && (
                <>
                    <button className="btn-notificacoes" type="button" aria-label="Notificações" title="Notificações">
                        <Bell size={20}/>
                    </button>

                    <button className="btn-sair" type="button" onClick={aoSair} aria-label="Sair" title="Sair">
                        <LogOut size={20}/>
                    </button>
                </>
            )}
            
        </div>
    )
}

export default BarraSuperior;
