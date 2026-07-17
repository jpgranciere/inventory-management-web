import './App.css'
import { useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import BarraLateral from './components/BarraLateral/BarraLateral.jsx'
import BarraSuperior from './components/TelaPrincipal/BarraSuperior/BarraSuperior.jsx'
import Dashboard from './components/TelaPrincipal/Dashboard/Dashboard.jsx'
import Produtos from './components/TelaPrincipal/Produtos/Produtos.jsx'
import Movimentacoes from './components/TelaPrincipal/Movimentacoes/Movimentacoes.jsx'
import PDV from './components/TelaPrincipal/PDV/PDV.jsx'
import Vendas from './components/TelaPrincipal/Vendas/Vendas.jsx'
import Caixa from './components/TelaPrincipal/Caixa/Caixa.jsx'

function App() {
  const [menuMinimizado, setMenuMinimizado] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const emPDV = location.pathname === '/pdv'

  return(
    <div className={`app-layout ${emPDV ? 'app-layout-pdv' : ''}`}>
      {!emPDV && <BarraLateral minimizada={menuMinimizado}/>} 
      <main className="tela-principal">
        <BarraSuperior
          modoPDV={emPDV}
          menuMinimizado={menuMinimizado}
          aoAlternarMenu={() => setMenuMinimizado((valorAtual) => !valorAtual)}
          aoVoltar={() => navigate('/visao-geral')}
        />
        <Routes>
          <Route path="/" element={<Navigate to="/visao-geral" replace />} />
          <Route path="/visao-geral" element={<Dashboard />} />
          <Route path="/dashboard" element={<Navigate to="/visao-geral" replace />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/movimentacoes" element={<Movimentacoes />} />
          <Route path="/pdv" element={<PDV />} />
          <Route path="/vendas" element={<Vendas />} />
          <Route path="/caixa" element={<Caixa />} />
          <Route path="/relatorios" element={<Navigate to="/visao-geral" replace />} />
          <Route path="/categorias" element={<Navigate to="/produtos" replace />} />
          <Route path="/usuarios" element={<Navigate to="/visao-geral" replace />} />
          <Route path="*" element={<Navigate to="/visao-geral" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
