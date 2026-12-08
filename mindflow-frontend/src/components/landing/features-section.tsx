
import { motion, useReducedMotion } from "motion/react"

import {
  Network,
  NotebookPen,
  BrainCircuit,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  BookOpen,
  Target,
  ArrowUpRight,
} from "lucide-react"

import { cn } from "@/lib/utils"

/* Mind map visual */

function MindMapVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mt-6 overflow-hidden rounded-2xl border border-border bg-background/60 p-3"
    >
      <svg
        viewBox="0 0 480 230"
        className="w-full"
      >
        <g
          fill="none"
          stroke="#8b5cf6"
          strokeWidth="2"
          opacity="0.7"
        >
          <path d="M240 115 C240 45 90 115 90 45" />
          <path d="M240 115 C240 45 390 115 390 45" />
          <path d="M240 115 C240 185 90 115 90 185" />
          <path d="M240 115 C240 185 390 115 390 185" />
        </g>

        {[
          { x: 90, y: 45, label: "Core concepts" },
          { x: 390, y: 45, label: "Connections" },
          { x: 90, y: 185, label: "Examples" },
          { x: 390, y: 185, label: "Applications" },
        ].map((node) => (
          <g key={node.label}>
            <rect
              x={node.x - 70}
              y={node.y - 20}
              width="140"
              height="40"
              rx="10"
              fill="#6d28d9"
              fillOpacity="0.15"
              stroke="#8b5cf6"
              strokeOpacity="0.6"
            />

            <text
              x={node.x}
              y={node.y + 4}
              textAnchor="middle"
              fill="currentColor"
              fontSize="12"
              fontWeight="500"
            >
              {node.label}
            </text>
          </g>
        ))}

        <rect
          x="165"
          y="90"
          width="150"
          height="50"
          rx="14"
          fill="#7c3aed"
        />

        <text
          x="240"
          y="120"
          textAnchor="middle"
          fill="white"
          fontSize="14"
          fontWeight="600"
        >
          Your topic
        </text>
      </svg>
    </div>
  )
}

/* Study notes visual */

function StudyNotesVisual() {
  return (
    <div
      aria-hidden="true"
      className="mt-6 rounded-2xl border border-border bg-background/60 p-5"
    >
      <div className="flex items-center gap-2">
        <BookOpen className="size-4 text-indigo-500 dark:text-indigo-400" />

        <span className="text-sm font-semibold">
          Understanding the basics
        </span>
      </div>

      <div className="mt-5 space-y-2.5">
        {[100, 85, 94, 65].map((width, index) => (
          <div
            key={index}
            style={{ width: `${width}%` }}
            className="h-2 rounded-full bg-muted-foreground/20"
          />
        ))}
      </div>

      <div className="mt-5 rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
          <Sparkles className="size-4" />
          Key takeaway
        </div>

        <div className="mt-3 space-y-2">
          <div className="h-1.5 w-full rounded-full bg-indigo-500/25" />
          <div className="h-1.5 w-3/4 rounded-full bg-indigo-500/25" />
        </div>
      </div>
    </div>
  )
}

/* Quiz visual */

function QuizVisual() {
  return (
    <div
      aria-hidden="true"
      className="mt-6 rounded-2xl border border-border bg-background/60 p-5"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          Question 3 of 5
        </span>

        <span className="text-xs font-semibold text-brand">
          60%
        </span>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-3/5 rounded-full bg-brand" />
      </div>

      <p className="mt-5 text-sm font-semibold">
        Which concept best describes learning from data?
      </p>

      <div className="mt-4 space-y-2">
        {[
          "Data storage",
          "Machine learning",
          "Network routing",
        ].map((option, index) => (
          <div
            key={option}
            className={cn(
              "flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium",
              index === 1
                ? "border-success/30 bg-success/10 text-success"
                : "border-border bg-card text-muted-foreground"
            )}
          >
            <span>{option}</span>

            {index === 1 && (
              <CheckCircle2 className="size-4 shrink-0" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/* Learning progress visual */

function ProgressVisual() {
  return (
    <div
      aria-hidden="true"
      className="mt-6 rounded-2xl border border-border bg-background/60 p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">
            Example quiz accuracy
          </p>

          <p className="mt-1 text-3xl font-bold tracking-tight">
            92%
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
          <ArrowUpRight className="size-3.5" />
          Improving
        </div>
      </div>

      <svg
        viewBox="0 0 420 130"
        className="mt-5 w-full"
      >
        {[20, 45, 70, 95, 120].map((y) => (
          <line
            key={y}
            x1="0"
            x2="420"
            y1={y}
            y2={y}
            stroke="var(--border)"
            strokeDasharray="4 4"
          />
        ))}

        <path
          d="M5 108 L70 90 L140 98 L210 55 L280 65 L350 30 L415 12 L415 130 L5 130 Z"
          fill="#10b981"
          opacity="0.1"
        />

        <path
          d="M5 108 L70 90 L140 98 L210 55 L280 65 L350 30 L415 12"
          fill="none"
          stroke="var(--success)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
        <span>Attempt 1</span>
        <span>Attempt 4</span>
        <span>Attempt 7</span>
      </div>
    </div>
  )
}

/* Feature configuration */

const features = [
  {
    title: "AI-powered Mind Maps",
    description:
      "Transform complex topics into interactive visual maps. Discover relationships, organize ideas, and explore knowledge at your own pace.",
    icon: Network,
    iconClass:
      "bg-violet-500/10 text-violet-700 dark:text-violet-400",
    layout: "lg:col-span-3",
    visual: MindMapVisual,
  },
  {
    title: "Intelligent Study Notes",
    description:
      "Generate structured study notes from any topic or mind map concept. Focus on understanding instead of endless searching.",
    icon: NotebookPen,
    iconClass:
      "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
    layout: "lg:col-span-2",
    visual: StudyNotesVisual,
  },
  {
    title: "Personalized Quizzes",
    description:
      "Test your understanding with AI-generated quizzes, adjustable difficulty, instant results, and detailed answer reviews.",
    icon: BrainCircuit,
    iconClass:
      "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400",
    layout: "lg:col-span-2",
    visual: QuizVisual,
  },
  {
    title: "Learning Progress",
    description:
      "Understand your learning journey with performance analytics, quiz history, accuracy metrics, and recent activity.",
    icon: TrendingUp,
    iconClass:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    layout: "lg:col-span-3",
    visual: ProgressVisual,
  },
]

/* Main feature section */

export function FeaturesSection() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
    >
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
            <Target className="size-4" />
            Your complete learning toolkit
          </div>

          <h2
            id="features-heading"
            className="mt-6 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl"
          >
            Everything you need to
            <span className="mt-1 block text-brand">
              learn smarter.
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Four powerful tools working together to make
            learning more visual, interactive, and effective.
          </p>
        </motion.div>

        {/* Bento feature grid */}

        <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-5">
          {features.map((feature, index) => (
            <motion.article
              key={feature.title}
              initial={{
                opacity: reduceMotion ? 1 : 0,
                y: reduceMotion ? 0 : 24,
              }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: reduceMotion ? 0 : 0.5,
                delay: reduceMotion ? 0 : index * 0.08,
              }}
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card p-6 transition-colors duration-300 hover:border-brand/40 sm:p-8",
                feature.layout
              )}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand/5 blur-3xl transition-opacity group-hover:opacity-100"
              />

              <div
                className={cn(
                  "flex size-13 items-center justify-center rounded-2xl",
                  feature.iconClass
                )}
              >
                <feature.icon className="size-6" />
              </div>

              <h3 className="mt-6 text-2xl font-bold tracking-tight">
                {feature.title}
              </h3>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {feature.description}
              </p>

              <div className="mt-auto">
                <feature.visual />
              </div>
            </motion.article>
          ))}
        </div>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          Feature illustrations use sample content and
          illustrative performance data.
        </p>
      </div>
    </section>
  )
}
