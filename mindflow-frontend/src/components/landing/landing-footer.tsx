
import { Link } from "react-router-dom"

import {
  Code2,
  ArrowUp,
  ArrowUpRight,
  Sparkles,
} from "lucide-react"

import { BrandLogo } from "@/components/shared/brand-logo"
import { Button } from "@/components/ui/button"

const productLinks = [
  { label: "AI Mind Maps", href: "#features" },
  { label: "Study Notes", href: "#features" },
  { label: "Smart Quizzes", href: "#features" },
  { label: "Learning Progress", href: "#features" },
]

const exploreLinks = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Live demo", href: "#live-demo" },
]

export function LandingFooter() {
  const currentYear = new Date().getFullYear()

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches

    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "instant" : "smooth",
    })
  }

  return (
    <footer className="border-t border-border bg-card/50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Main footer content */}

        <div className="grid grid-cols-2 gap-x-8 gap-y-12 py-14 sm:grid-cols-3 lg:grid-cols-5 lg:py-16">

          {/* Brand information */}

          <div className="col-span-2 sm:col-span-3 lg:col-span-2">
            <Link
              to="/"
              aria-label="MindFlow AI home"
              className="inline-flex rounded-xl"
            >
              <BrandLogo showTagline />
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
              An intelligent learning workspace that
              transforms complex topics into interactive
              mind maps, structured study notes, and
              personalized quizzes.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand/5 px-3 py-1.5 text-xs font-medium text-brand">
              <Sparkles className="size-3.5" />
              Built for curious minds
            </div>

            <div className="mt-6 flex items-center gap-3">
              <Button
                asChild
                variant="outline"
                size="icon"
                className="size-10 rounded-xl"
              >
                <a
                  href="https://github.com/TharsiniA/mindflow-ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="View MindFlow AI on GitHub"
                >
                  <Code2 className="size-5" />
                </a>
              </Button>
            </div>
          </div>

          {/* Product links */}

          <div>
            <h3 className="text-sm font-semibold">
              Product
            </h3>

            <ul className="mt-5 space-y-3">
              {productLinks.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-brand"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore links */}

          <div>
            <h3 className="text-sm font-semibold">
              Explore
            </h3>

            <ul className="mt-5 space-y-3">
              {exploreLinks.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-brand"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Account links */}

          <div>
            <h3 className="text-sm font-semibold">
              Account
            </h3>

            <ul className="mt-5 space-y-3">
              <li>
                <Link
                  to="/login"
                  className="text-sm text-muted-foreground transition-colors hover:text-brand"
                >
                  Sign in
                </Link>
              </li>

              <li>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1 text-sm font-medium text-brand transition-opacity hover:opacity-80"
                >
                  Get started

                  <ArrowUpRight className="size-3.5" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom footer */}

        <div className="flex flex-col items-center justify-between gap-5 border-t border-border py-6 sm:flex-row">
          <p className="text-center text-xs text-muted-foreground sm:text-left">
            © {currentYear} MindFlow AI. All rights reserved.
          </p>

          <p className="text-xs font-medium text-muted-foreground">
            Learn smarter. Think deeper.
          </p>

          <Button
            variant="outline"
            size="sm"
            onClick={scrollToTop}
            className="gap-2 rounded-lg text-xs"
          >
            Back to top

            <ArrowUp className="size-3.5" />
          </Button>
        </div>
      </div>
    </footer>
  )
}
