
import { Link } from "react-router-dom"
import { motion, useReducedMotion } from "motion/react"

import {
  ArrowRight,
  Sparkles,
  Network,
  NotebookPen,
  BrainCircuit,
  TrendingUp,
  ChevronDown,
} from "lucide-react"

import { Button } from "@/components/ui/button"

const highlights = [
  {
    icon: Network,
    label: "Visual mind maps",
  },
  {
    icon: NotebookPen,
    label: "AI study notes",
  },
  {
    icon: BrainCircuit,
    label: "Smart quizzes",
  },
  {
    icon: TrendingUp,
    label: "Progress tracking",
  },
]

export function HeroSection() {
  const reduceMotion = useReducedMotion()

  const reveal = (delay: number) => ({
    initial: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 24,
    },
    animate: {
      opacity: 1,
      y: 0,
    },
    transition: {
      duration: reduceMotion ? 0 : 0.65,
      delay: reduceMotion ? 0 : delay,
    },
  })

  return (
    <section
      id="home"
      className="relative isolate overflow-hidden px-4 pb-16 pt-36 sm:px-6 sm:pt-44 lg:pb-24 lg:pt-48"
    >
      {/* Decorative background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="grid-background absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

        <div className="absolute -top-40 left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-violet-500/15 blur-[140px]" />

        <div className="absolute left-0 top-1/3 size-72 rounded-full bg-indigo-500/10 blur-[120px]" />

        <div className="absolute right-0 top-1/3 size-72 rounded-full bg-cyan-500/10 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-6xl text-center">

        {/* Announcement badge */}
        <motion.div {...reveal(0)}>
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-4 py-2 text-xs font-semibold text-brand sm:text-sm">
            <Sparkles className="size-4" />

            <span>
              The intelligent way to learn
            </span>
          </div>
        </motion.div>

        {/* Main heading */}
        <motion.h1
          {...reveal(0.1)}
          className="mx-auto mt-8 max-w-5xl text-5xl font-bold leading-[1.1] tracking-[-0.045em] text-foreground sm:text-6xl md:text-7xl lg:text-[84px]"
        >
          Turn curiosity into

          <span className="mt-2 block bg-linear-to-r from-violet-700 via-indigo-600 to-cyan-700 bg-clip-text pb-2 text-transparent dark:from-violet-300 dark:via-indigo-400 dark:to-cyan-300">
            connected knowledge.
          </span>
        </motion.h1>

        {/* Description */}
        <motion.p
          {...reveal(0.2)}
          className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg lg:text-xl"
        >
          Transform complex topics into interactive mind maps,
          intelligent study notes, and personalized quizzes.

          <span className="mt-2 block">
            One intelligent workspace for the way you learn.
          </span>
        </motion.p>

        {/* Call to action */}
        <motion.div
          {...reveal(0.3)}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <Button
            asChild
            size="lg"
            className="brand-gradient shadow-brand group h-14 w-full gap-3 rounded-2xl px-8 text-base font-semibold transition-transform hover:-translate-y-1 sm:w-auto"
          >
            <Link to="/register">
              <Sparkles className="size-5" />

              Start learning

              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            size="lg"
            className="glass-panel h-14 w-full gap-2 rounded-2xl px-8 text-base font-semibold hover:bg-accent sm:w-auto"
          >
            <a href="#features">
              Explore features

              <ChevronDown className="size-4" />
            </a>
          </Button>
        </motion.div>

        {/* Product highlights */}
        <motion.div
          {...reveal(0.4)}
          className="mx-auto mt-12 grid max-w-3xl grid-cols-2 justify-center gap-x-6 gap-y-5 sm:flex sm:flex-wrap"
        >
          {highlights.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-center gap-2 text-xs font-medium text-muted-foreground sm:text-sm"
            >
              <item.icon className="size-4 shrink-0 text-brand" />

              <span>{item.label}</span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
