import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import LandingPage from '@/pages/landing/landing-page'
import LoginPage from '@/pages/auth/login-page'
import RegisterPage from '@/pages/auth/register-page'
import { AuthProvider } from '@/providers/auth-provider'
import { ProtectedRoute } from './protected-route'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { WorkspaceLayout } from '@/components/layout/workspace-layout'
function SessionPage() {
  const { user, logout } = useAuth()
  return <section className="rounded-3xl border border-border bg-card p-6 sm:p-8"><p className="mb-2 text-sm font-medium text-brand">Your learning workspace</p><h1 className="text-3xl font-bold">Welcome, {user?.fullName}</h1><p className="mt-3 break-all text-muted-foreground">{user?.email}</p><p className="mt-6 text-sm text-muted-foreground">Your session is active. Learning statistics will be integrated in the dashboard module.</p><Button variant="outline" className="mt-6" onClick={logout}>Sign out</Button></section>
}
function PendingPage({ title }: { title: string }) { return <section className="rounded-2xl border border-border bg-card p-8"><h1 className="text-2xl font-bold">{title}</h1><p className="mt-3 text-muted-foreground">This module is not implemented yet.</p></section> }
function NotFoundPage() { return <main className="grid min-h-screen place-items-center text-center"><div><h1 className="text-8xl font-bold text-brand">404</h1><p className="my-5">Page not found</p><Button asChild><Link to="/">Back to home</Link></Button></div></main> }
export function AppRouter() { return <BrowserRouter><AuthProvider><Routes><Route path="/" element={<LandingPage/>}/><Route path="/login" element={<LoginPage/>}/><Route path="/register" element={<RegisterPage/>}/><Route element={<ProtectedRoute/>}><Route element={<WorkspaceLayout/>}><Route path="/dashboard" element={<SessionPage/>}/><Route path="/mindmaps" element={<PendingPage title="Mind Maps"/>}/><Route path="/notes" element={<PendingPage title="Study Notes"/>}/><Route path="/quizzes" element={<PendingPage title="Quizzes"/>}/><Route path="/progress" element={<PendingPage title="Progress"/>}/><Route path="/settings" element={<PendingPage title="Settings"/>}/></Route></Route><Route path="*" element={<NotFoundPage/>}/></Routes></AuthProvider></BrowserRouter> }
