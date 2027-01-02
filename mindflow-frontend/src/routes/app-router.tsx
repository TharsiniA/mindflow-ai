import SettingsPage from '@/pages/settings/settings-page'
import ProgressPage from '@/pages/progress/progress-page'
import QuizPlayer from '@/pages/quizzes/quiz-player'
import QuizPage from '@/pages/quizzes/quiz-page'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import MindMapEditor from '@/pages/mindmaps/mindmap-editor'
import MindMapsPage from '@/pages/mindmaps/mindmaps-page'
import StudyNotesPage from '@/pages/notes/study-notes-page'
import LandingPage from '@/pages/landing/landing-page'
import LoginPage from '@/pages/auth/login-page'
import ForgotPasswordPage from '@/pages/auth/forgot-password-page'
import ResetPasswordPage from '@/pages/auth/reset-password-page'
import FlashcardsPage from '@/pages/study-tools/flashcards-page'
import StudyAssistantPage from '@/pages/study-tools/study-assistant-page'
import RegisterPage from '@/pages/auth/register-page'
import { AuthProvider } from '@/providers/auth-provider'
import { ProtectedRoute } from './protected-route'
import DashboardPage from '@/pages/dashboard/dashboard-page'
import { Button } from '@/components/ui/button'
import { WorkspaceLayout } from '@/components/layout/workspace-layout'

function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center text-center">
      <div>
        <h1 className="text-8xl font-bold text-brand">404</h1>
        <p className="my-5">Page not found</p>
        <Button asChild><Link to="/">Back to home</Link></Button>
      </div>
    </main>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<WorkspaceLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/mindmaps" element={<MindMapsPage />} />
              <Route path="/mindmaps/:id" element={<MindMapEditor />} />
              <Route path="/notes" element={<StudyNotesPage />} />
              <Route path="/quizzes" element={<QuizPage />} />
              <Route path="/quizzes/:id" element={<QuizPlayer />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route path="/flashcards" element={<FlashcardsPage />} />
              <Route path="/study-assistant" element={<StudyAssistantPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
