import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import NewsPage from './pages/NewsPage'
import LiteraturePage from './pages/LiteraturePage'
import CompoundsPage from './pages/CompoundsPage'

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/literature" element={<LiteraturePage />} />
            <Route path="/compounds" element={<CompoundsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App