
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from "react-router-dom"

import LandingPage from "@/pages/landing/landing-page"
import { Button } from "@/components/ui/button"

function AuthPlaceholder({
  title,
}: {
  title: string
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight">
          {title}
        </h1>

        <p className="mt-4 text-sm text-muted-foreground">
          This page is currently under development.
        </p>

        <Button asChild className="mt-6">
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    </main>
  )
}

function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="text-center">
        <h1 className="text-8xl font-bold text-brand">
          404
        </h1>

        <h2 className="mt-4 text-2xl font-semibold">
          Page not found
        </h2>

        <p className="mt-3 text-muted-foreground">
          The page you are looking for does not exist.
        </p>

        <Button asChild className="mt-8">
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    </main>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route
          path="/login"
          element={<AuthPlaceholder title="Sign in" />}
        />

        <Route
          path="/register"
          element={<AuthPlaceholder title="Create your account" />}
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
