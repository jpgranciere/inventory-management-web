import "./BarraSuperior.css"
import { ArrowLeft, Bell, ChevronLeft, ChevronRight, LogOut, Monitor } from "lucide-react";

function BarraSuperior({ menuMinimizado, aoAlternarMenu, modoPDV = false, aoVoltar }){
    return(
        <div className={`barra-superior ${modoPDV ? "barra-superior-pdv" : ""}`}>
            {modoPDV ? (
                <button className="btn-voltar-pdv" type="button" onClick={aoVoltar} aria-label="Voltar à Visão Geral" title="Voltar à Visão Geral">
                    <ArrowLeft size={19}/><span>Voltar à Visão Geral</span>
                </button>
            ) : (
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
            )}

            <div className="barra-superior-titulo">
                <Monitor size={18}/>
                <strong>{modoPDV ? "Ponto de Venda" : "Inventory Manager"}</strong>
            </div>

            {!modoPDV && (
                <>
                    <button type="button" aria-label="Notificações" title="Notificações">
                        <Bell size={20}/>
                    </button>

                    <button type="button" aria-label="Sair" title="Sair">
                        <LogOut size={20}/>
                    </button>
                </>
            )}
            
        </div>
    )
}

export default BarraSuperior;
