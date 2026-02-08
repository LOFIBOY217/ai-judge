import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navigation from './components/Navigation'
import UploadPage from './pages/UploadPage'
import JudgesPage from './pages/JudgesPage'
import QueuePage from './pages/QueuePage'
import ResultsPage from './pages/ResultsPage'

function App() {
  return (
    <BrowserRouter>
      <Navigation />
      <Routes>
        <Route path="/" element={<UploadPage />} />
        <Route path="/judges" element={<JudgesPage />} />
        <Route path="/queue" element={<QueuePage />} />
        <Route path="/results" element={<ResultsPage />} />
      </Routes>
    </BrowserRouter>
  )
}


export default App