import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import RequireAuth from './auth/RequireAuth'
import AppLayout from './components/AppLayout'
import LandingPage from './pages/LandingPage'
import OverviewPage from './pages/OverviewPage'
import PersonalPage from './pages/PersonalPage'
import GroupPage from './pages/GroupPage'
import CapsulePage from './pages/CapsulePage'
import AboutPage from './pages/AboutPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route path="/overview" element={<OverviewPage />} />
            <Route path="/personal" element={<PersonalPage />} />
            <Route path="/groups/:groupId" element={<GroupPage />} />
            <Route path="/capsules/:capsuleId" element={<CapsulePage />} />
          </Route>
          {/* 專案介紹 is readable with or without logging in */}
          <Route element={<AppLayout />}>
            <Route path="/about" element={<AboutPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
