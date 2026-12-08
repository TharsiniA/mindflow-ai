
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight, Menu, ArrowRight } from "lucide-react"
import { motion } from "motion/react"

import { BrandLogo } from "@/components/shared/brand-logo"
import { ThemeSwitcher } from "@/components/shared/theme-switcher"
import { Button } from "@/components/ui/button"

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet"

import { cn } from "@/lib/utils"

const navigationLinks = [
  {
    label: "Features",
    href: "#features",
  },
  {
    label: "How it works",
    href: "#how-it-works",
  },
]

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }

    handleScroll()

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    })

    return () => {
      window.removeEventListener("scroll", handleScroll)
    }
  }, [])

  return (
    <motion.header
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-border/60 bg-background/85 shadow-sm backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      )}
    >
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8"
      >
        {/* Brand */}
        <Link
          to="/"
          aria-label="MindFlow AI home"
          className="shrink-0 rounded-xl"
        >
          <BrandLogo />
        </Link>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-8 lg:flex">
          {navigationLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}

              <span className="absolute -bottom-2 left-0 h-0.5 w-0 rounded-full bg-brand transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
        </div>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <ThemeSwitcher />

          <Button
            asChild
            variant="ghost"
            className="rounded-xl px-5"
          >
            <Link to="/login">
              Sign in
            </Link>
          </Button>

          <Button
            asChild
            className="brand-gradient shadow-brand h-10 gap-2 rounded-xl px-5 font-semibold transition-transform hover:-translate-y-0.5"
          >
            <Link to="/register">
              Get started
              <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeSwitcher />

          <Sheet
            open={mobileMenuOpen}
            onOpenChange={setMobileMenuOpen}
          >
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="size-10 rounded-xl"
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>

            <SheetContent
              side="right"
              className="w-[min(85vw,360px)] border-border bg-background p-0"
            >
              <SheetHeader className="border-b border-border p-6">
                <SheetTitle className="text-left">
                  <BrandLogo showTagline />
                </SheetTitle>

                <SheetDescription className="sr-only">
                  MindFlow AI navigation menu
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-col gap-2 p-6">
                {navigationLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    {item.label}
                    <ArrowRight className="size-4" />
                  </a>
                ))}

                <div className="my-4 h-px bg-border" />

                <Button
                  asChild
                  variant="outline"
                  className="h-12 rounded-xl"
                >
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Sign in
                  </Link>
                </Button>

                <Button
                  asChild
                  className="brand-gradient shadow-brand h-12 gap-2 rounded-xl font-semibold"
                >
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Get started
                    <ArrowUpRight className="size-4" />
                  </Link>
                </Button>
              </div>

              <div className="mt-auto border-t border-border p-6">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Your knowledge, beautifully connected.
                </p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </motion.header>
  )
}
