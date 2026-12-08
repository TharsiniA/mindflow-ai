import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import LandingPage from '@/pages/landing/landing-page'
import LoginPage from '@/pages/auth/login-page'
import RegisterPage from '@/pages/auth/register-page'
import { AuthProvider } from '@/providers/auth-provider'
import { ProtectedRoute } from './protected-route'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { BrandLogo } from '@/components/shared/brand-logo'
import { ThemeSwitcher } from '@/components/shared/theme-switcher'
function SessionPage() {
  const { user, logout } = useAuth()
  return <main className="min-h-screen bg-background text-foreground p-6"><header className="flex flex-wrap items-center justify-between gap-4"><Link to="/"><BrandLogo /></Link><div className="flex gap-3"><ThemeSwitcher/><Button onClick={logout} variant="outline">Sign out</Button></div></header><section className="mx-auto mt-24 max-w-lg rounded-3xl border border-border bg-card p-8"><h1 className="text-3xl font-bold">Welcome, {user?.fullName}</h1><p className="mt-3 text-muted-foreground">{user?.email}</p><p className="mt-6 text-sm">Your session is active. The learning dashboard will be added in the next modules.</p></section></main>
}
function NotFoundPage() { return <main className="grid min-h-screen place-items-center text-center"><div><h1 className="text-8xl font-bold text-brand">404</h1><p className="my-5">Page not found</p><Button asChild><Link to="/">Back to home</Link></Button></div></main> }
export function AppRouter() { return <BrowserRouter><AuthProvider><Routes><Route path="/" element={<LandingPage/>}/><Route path="/login" element={<LoginPage/>}/><Route path="/register" element={<RegisterPage/>}/><Route element={<ProtectedRoute/>}><Route path="/dashboard" element={<SessionPage/>}/></Route><Route path="*" element={<NotFoundPage/>}/></Routes></AuthProvider></BrowserRouter> }
