import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="flex items-center justify-between px-6 py-5 lg:px-12">
        <Link to="/">
          <BrandLogo />
        </Link>
        <ThemeSwitcher />
      </header>
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-8 lg:grid-cols-2 lg:py-16">
        <aside className="relative hidden overflow-hidden rounded-3xl border border-border bg-card p-12 lg:block">
          <div className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-brand/20 blur-3xl" />
          <div className="relative">
            <p className="mb-8 text-sm font-semibold uppercase tracking-widest text-brand">
              Your learning workspace
            </p>
            <h2 className="text-5xl font-bold tracking-tight">
              Make knowledge <span className="text-brand">click.</span>
            </h2>
            <p className="mt-6 text-lg text-muted-foreground">
              Connect ideas, explore concepts and build confidence with
              AI-powered learning.
            </p>
            <div className="mt-12 grid gap-4">
              {[
                "Visualize complex topics",
                "Create personalized study notes",
                "Practice and track your progress",
              ].map((text) => (
                <div
                  key={text}
                  className="rounded-xl border border-border bg-background/60 p-4 text-sm"
                >
                  {text}
                </div>
              ))}
            </div>
          </div>
        </aside>
        <section className="mx-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-9">
          {children}
        </section>
      </div>
    </main>
  );
}
