import React, { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { AuthProvider } from './context/AuthContext'
import CustomCursor from './components/cursor/CustomCursor'
import ProtectedRoute from './components/auth/ProtectedRoute'
import HomePage from './pages/HomePage'
import TeamLoginPage from './pages/TeamLoginPage'
import TeamForgotPasswordPage from './pages/TeamForgotPasswordPage'
import TeamResetPasswordPage from './pages/TeamResetPasswordPage'
import TeamAccessPage from './pages/TeamAccessPage'
import TeamChooseRolePage from './pages/TeamChooseRolePage'
import TeamAccessDeniedPage from './pages/TeamAccessDeniedPage'
import './App.css'

const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'))
const EditorDashboardPage = lazy(() => import('./pages/EditorDashboardPage'))

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          {/* Global Futuristic Custom Cursor (Desktop / Laptop Fine Pointer Only) */}
          <CustomCursor />

          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<TeamLoginPage />} />
            <Route path="/team-login" element={<TeamLoginPage />} />
            <Route path="/team-forgot-password" element={<TeamForgotPasswordPage />} />
            <Route path="/team-reset-password" element={<TeamResetPasswordPage />} />
            <Route path="/team-access" element={<TeamAccessPage />} />
            <Route
              path="/team-choose-role"
              element={
                <ProtectedRoute requireMultiRole>
                  <TeamChooseRolePage />
                </ProtectedRoute>
              }
            />
            <Route path="/team-access-denied" element={<TeamAccessDeniedPage />} />
            <Route
              path="/dashboard/*"
              element={
                <ProtectedRoute requiredRole="admin" loginPath="/login">
                  <Suspense fallback={<p role="status" className="vista-container">Loading workspace…</p>}>
                    <AdminDashboardPage />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route
              path="/team/editor"
              element={
                <ProtectedRoute requiredRole="editor">
                  <Suspense fallback={<p role="status" className="vista-container">Loading workspace…</p>}>
                    <EditorDashboardPage />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route path="/team/admin" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  )
}
