
import { motion, useReducedMotion } from "motion/react"

import {
  Search,
  Network,
  NotebookPen,
  Target,
  ArrowRight,
  Sparkles,
  Workflow,
} from "lucide-react"

import { cn } from "@/lib/utils"

const steps = [
  {
    number: "01",
    title: "Choose a topic",
    description:
      "Enter any subject, concept, or question you want to understand. Your curiosity is the starting point.",
    icon: Search,
    iconClass:
      "bg-violet-500/10 text-violet-700 dark:text-violet-400",
    borderClass: "hover:border-violet-500/40",
    glowClass: "bg-violet-500/10",
    example: "e.g. Machine Learning",
  },
  {
    number: "02",
    title: "Visualize knowledge",
    description:
      "Let AI transform your topic into an interactive mind map with connected concepts and meaningful relationships.",
    icon: Network,
    iconClass:
      "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
    borderClass: "hover:border-indigo-500/40",
    glowClass: "bg-indigo-500/10",
    example: "Explore connected concepts",
  },
  {
    number: "03",
    title: "Explore & understand",
    description:
      "Generate detailed study notes from your topic or individual mind map nodes to deepen your understanding.",
    icon: NotebookPen,
    iconClass:
      "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400",
    borderClass: "hover:border-cyan-500/40",
    glowClass: "bg-cyan-500/10",
    example: "Generate concept-specific notes",
  },
  {
    number: "04",
    title: "Practice & master",
    description:
      "Challenge yourself with AI-generated quizzes, review your answers, and monitor your learning progress.",
    icon: Target,
    iconClass:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    borderClass: "hover:border-emerald-500/40",
    glowClass: "bg-emerald-500/10",
    example: "Practice, review, and improve",
  },
]

export function HowItWorksSection() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="relative isolate scroll-mt-24 overflow-hidden border-y border-border/60 bg-muted/20 px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
    >
      {/* Decorative background */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="grid-background absolute inset-0 opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]" />

        <div className="absolute left-1/2 top-0 h-96 w-[600px] -translate-x-1/2 rounded-full bg-violet-500/10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-7xl">

        {/* Section heading */}

        <motion.div
          initial={{
            opacity: reduceMotion ? 1 : 0,
            y: reduceMotion ? 0 : 20,
          }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: reduceMotion ? 0 : 0.5,
          }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/10 px-4 py-2 text-xs font-semibold text-brand">
            <Workflow className="size-4" />

            From curiosity to clarity
          </div>

          <h2
            id="how-it-works-heading"
            className="mt-6 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl"
          >
            Your learning journey,

            <span className="mt-1 block text-brand">
              simplified.
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            From your first question to deeper understanding,
            MindFlow AI connects every step of your learning
            journey in one intelligent workspace.
          </p>
        </motion.div>

        {/* Learning workflow */}

        <ol className="relative mt-16 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

          {steps.map((step, index) => (
            <motion.li
              key={step.number}
              initial={{
                opacity: reduceMotion ? 1 : 0,
                y: reduceMotion ? 0 : 24,
              }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{
                once: true,
                amount: 0.15,
              }}
              transition={{
                duration: reduceMotion ? 0 : 0.5,
                delay: reduceMotion ? 0 : index * 0.1,
              }}
              className={cn(
                "group relative flex h-full flex-col rounded-3xl border border-border bg-card p-6 transition-colors duration-300 sm:p-7",
                step.borderClass
              )}
            >
              {/* Background glow */}

              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute right-0 top-0 size-32 rounded-full opacity-50 blur-3xl transition-opacity group-hover:opacity-100",
                  step.glowClass
                )}
              />

              {/* Step number and icon */}

              <div className="relative flex items-center justify-between gap-3">
                <div
                  className={cn(
                    "flex size-14 items-center justify-center rounded-2xl",
                    step.iconClass
                  )}
                >
                  <step.icon className="size-7" />
                </div>

                <span
                  aria-hidden="true"
                  className="text-4xl font-bold tracking-tighter text-muted-foreground/25"
                >
                  {step.number}
                </span>
              </div>

              {/* Step information */}

              <h3 className="relative mt-7 text-xl font-bold tracking-tight">
                {step.title}
              </h3>

              <p className="relative mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>

              {/* Example */}

              <div className="relative mt-6 rounded-xl border border-border bg-muted/40 px-3 py-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-3.5 shrink-0 text-brand" />

                  <span className="text-xs font-medium text-muted-foreground">
                    {step.example}
                  </span>
                </div>
              </div>

              {/* Desktop connector */}

              {index < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className="absolute -right-[19px] top-1/2 z-10 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-brand shadow-sm lg:flex"
                >
                  <ArrowRight className="size-4" />
                </div>
              )}
            </motion.li>
          ))}
        </ol>

        {/* Learning philosophy */}

        <motion.div
          initial={{
            opacity: reduceMotion ? 1 : 0,
            y: reduceMotion ? 0 : 15,
          }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: reduceMotion ? 0 : 0.5,
          }}
          className="mx-auto mt-12 max-w-3xl rounded-2xl border border-brand/15 bg-brand/5 px-6 py-6 text-center"
        >
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-semibold text-brand sm:text-base">
            <span>Explore</span>

            <ArrowRight
              aria-hidden="true"
              className="size-4"
            />

            <span>Understand</span>

            <ArrowRight
              aria-hidden="true"
              className="size-4"
            />

            <span>Practice</span>

            <ArrowRight
              aria-hidden="true"
              className="size-4"
            />

            <span>Improve</span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Learning is not just about memorizing information.
            It is about building connections and understanding
            the bigger picture.
          </p>
        </motion.div>
      </div>
    </section>
  )
}
