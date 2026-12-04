import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ToastContainer from './components/Toast'
import { AppProvider } from './context/AppContext'
import AdminDashboard from './pages/AdminDashboard'
import CampusMapPage from './pages/CampusMap'
import Landing from './pages/Landing'
import MyReports from './pages/MyReports'
import OtherServices from './pages/OtherServices'
import ReportForm from './pages/ReportForm'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ToastContainer />
        <div className="flex min-h-screen flex-col bg-app text-slate-900">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/report" element={<ReportForm />} />
              <Route path="/my-reports" element={<MyReports />} />
              <Route path="/map" element={<CampusMapPage />} />
              <Route path="/services" element={<OtherServices />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="*" element={<Landing />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AppProvider>
  )
}
