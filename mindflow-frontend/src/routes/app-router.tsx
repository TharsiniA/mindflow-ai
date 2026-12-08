import QuizPlayer from "@/pages/quizzes/quiz-player";
import QuizPage from "@/pages/quizzes/quiz-page";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import MindMapEditor from "@/pages/mindmaps/mindmap-editor";
import MindMapsPage from "@/pages/mindmaps/mindmaps-page";
import StudyNotesPage from "@/pages/notes/study-notes-page";
import LandingPage from "@/pages/landing/landing-page";
import LoginPage from "@/pages/auth/login-page";
import RegisterPage from "@/pages/auth/register-page";
import { AuthProvider } from "@/providers/auth-provider";
import { ProtectedRoute } from "./protected-route";
import DashboardPage from "@/pages/dashboard/dashboard-page";
import { Button } from "@/components/ui/button";
import { WorkspaceLayout } from "@/components/layout/workspace-layout";

function PendingPage({ title }: { title: string }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-8">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-3 text-muted-foreground">
        This module is not implemented yet.
      </p>
    </section>
  );
}

function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center text-center">
      <div>
        <h1 className="text-8xl font-bold text-brand">404</h1>
        <p className="my-5">Page not found</p>
        <Button asChild>
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    </main>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<WorkspaceLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/mindmaps" element={<MindMapsPage />} />
              <Route path="/mindmaps/:id" element={<MindMapEditor />} />
              <Route path="/notes" element={<StudyNotesPage />} />
              <Route path="/quizzes" element={<QuizPage />} />
              <Route path="/quizzes/:id" element={<QuizPlayer />} />
              <Route
                path="/progress"
                element={<PendingPage title="Progress" />}
              />
              <Route
                path="/settings"
                element={<PendingPage title="Settings" />}
              />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
