import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
export function ProtectedRoute() {
  const { user, loading, error, retry, logout } = useAuth();
  if (loading)
    return (
      <main role="status" className="grid min-h-screen place-items-center">
        Checking your session…
      </main>
    );
  if (error)
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <div className="space-y-4">
          <p role="alert">{error}</p>
          <button onClick={retry} className="mr-4 underline">
            Retry
          </button>
          <button onClick={logout} className="underline">
            Sign out
          </button>
        </div>
      </main>
    );
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
