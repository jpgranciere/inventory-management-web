import './App.css'
import { useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import BarraLateral from './components/BarraLateral/BarraLateral.jsx'
import BarraSuperior from './components/TelaPrincipal/BarraSuperior/BarraSuperior.jsx'
import Dashboard from './components/TelaPrincipal/Dashboard/Dashboard.jsx'
import Produtos from './components/TelaPrincipal/Produtos/Produtos.jsx'
import NovoProduto from './components/TelaPrincipal/Produtos/NovoProduto.jsx'
import DetalhesProduto from './components/TelaPrincipal/Produtos/DetalhesProduto.jsx'
import Movimentacoes from './components/TelaPrincipal/Movimentacoes/Movimentacoes.jsx'
import PDV from './components/TelaPrincipal/PDV/PDV.jsx'
import Vendas from './components/TelaPrincipal/Vendas/Vendas.jsx'
import Caixa from './components/TelaPrincipal/Caixa/Caixa.jsx'
import Relatorios from './components/TelaPrincipal/Relatorios/Relatorios.jsx'
import Login from './components/Login/Login.jsx'
import Inicio from './components/TelaPrincipal/Inicio/Inicio.jsx'

const CHAVE_SESSAO = 'inventory-manager:authenticated'

function App() {
  const [autenticado, setAutenticado] = useState(() => sessionStorage.getItem(CHAVE_SESSAO) === 'true')
  const [menuMinimizado, setMenuMinimizado] = useState(false)
  const [menuMobileAberto, setMenuMobileAberto] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const emPDV = location.pathname === '/pdv'

  function entrar() {
    sessionStorage.setItem(CHAVE_SESSAO, 'true')
    setAutenticado(true)
    navigate('/inicio', { replace: true })
  }

  function sair() {
    sessionStorage.removeItem(CHAVE_SESSAO)
    setAutenticado(false)
    setMenuMobileAberto(false)
    navigate('/login', { replace: true })
  }

  if (!autenticado) {
    return (
      <Routes>
        <Route path="/login" element={<Login aoEntrar={entrar} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return(
    <div className={`app-layout ${emPDV ? 'app-layout-pdv' : ''}`}>
      {!emPDV && (
        <>
          <button
            className={`menu-mobile-overlay ${menuMobileAberto ? 'aberto' : ''}`}
            type="button"
            aria-label="Fechar menu de navegação"
            onClick={() => setMenuMobileAberto(false)}
          />
          <BarraLateral
            minimizada={menuMinimizado}
            mobileAberto={menuMobileAberto}
            aoNavegar={() => setMenuMobileAberto(false)}
          />
        </>
      )}
      <main className="tela-principal">
        <BarraSuperior
          modoPDV={emPDV}
          menuMinimizado={menuMinimizado}
          menuMobileAberto={menuMobileAberto}
          aoAlternarMenu={() => setMenuMinimizado((valorAtual) => !valorAtual)}
          aoAlternarMenuMobile={() => setMenuMobileAberto((valorAtual) => !valorAtual)}
          aoVoltar={() => navigate('/visao-geral')}
          aoSair={sair}
        />
        <Routes>
          <Route path="/" element={<Navigate to="/inicio" replace />} />
          <Route path="/login" element={<Navigate to="/inicio" replace />} />
          <Route path="/inicio" element={<Inicio />} />
          <Route path="/visao-geral" element={<Dashboard />} />
          <Route path="/dashboard" element={<Navigate to="/visao-geral" replace />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/produtos/novo" element={<NovoProduto />} />
          <Route path="/produtos/:id" element={<DetalhesProduto />} />
          <Route path="/movimentacoes" element={<Movimentacoes />} />
          <Route path="/pdv" element={<PDV />} />
          <Route path="/vendas" element={<Vendas />} />
          <Route path="/caixa" element={<Caixa />} />
          <Route path="/relatorios" element={<Relatorios />} />
          <Route path="/categorias" element={<Navigate to="/produtos" replace />} />
          <Route path="/usuarios" element={<Navigate to="/visao-geral" replace />} />
          <Route path="*" element={<Navigate to="/inicio" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
