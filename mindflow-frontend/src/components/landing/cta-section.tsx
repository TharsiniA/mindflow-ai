
import { Link } from "react-router-dom"
import { motion, useReducedMotion } from "motion/react"

import {
  Sparkles,
  ArrowRight,
  Network,
  BookOpen,
  BrainCircuit,
  TrendingUp,
} from "lucide-react"

import { Button } from "@/components/ui/button"

const highlights = [
  { icon: Network, label: "Visualize" },
  { icon: BookOpen, label: "Understand" },
  { icon: BrainCircuit, label: "Practice" },
  { icon: TrendingUp, label: "Improve" },
]

export function CtaSection() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="cta-heading"
      className="px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
    >
      <motion.div
        initial={{
          opacity: reduceMotion ? 1 : 0,
          y: reduceMotion ? 0 : 24,
        }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{
          duration: reduceMotion ? 0 : 0.6,
        }}
        className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-brand/20 bg-card px-6 py-16 text-center sm:px-12 sm:py-20 lg:py-24"
      >
        {/* Decorative background */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute inset-0 bg-linear-to-br from-violet-500/10 via-indigo-500/5 to-cyan-500/10" />

          <div className="grid-background absolute inset-0 opacity-25 [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]" />

          <div className="absolute -left-32 -top-32 size-96 rounded-full bg-violet-500/20 blur-[120px]" />

          <div className="absolute -bottom-32 -right-32 size-96 rounded-full bg-indigo-500/20 blur-[120px]" />
        </div>

        {/* AI icon */}

        <div className="brand-gradient shadow-brand mx-auto flex size-20 items-center justify-center rounded-3xl">
          <Sparkles
            aria-hidden="true"
            className="size-9"
          />
        </div>

        {/* Main heading */}

        <h2
          id="cta-heading"
          className="mx-auto mt-8 max-w-4xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl"
        >
          Your next breakthrough
          <span className="mt-1 block text-brand">
            starts here.
          </span>
        </h2>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Make every learning moment count. Transform your
          curiosity into connected knowledge with your
          intelligent AI-powered study workspace.
        </p>

        {/* Action buttons */}

        <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="brand-gradient shadow-brand group h-14 w-full gap-3 rounded-2xl px-8 text-base font-semibold transition-transform hover:-translate-y-1 sm:w-auto"
          >
            <Link to="/register">
              <Sparkles className="size-5" />

              Get started

              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-14 w-full rounded-2xl px-8 text-base font-semibold sm:w-auto"
          >
            <Link to="/login">
              Sign in
            </Link>
          </Button>
        </div>

        {/* Learning highlights */}

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
          {highlights.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2 text-sm font-medium text-muted-foreground"
            >
              <item.icon
                aria-hidden="true"
                className="size-4 text-brand"
              />

              {item.label}
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  )
}
