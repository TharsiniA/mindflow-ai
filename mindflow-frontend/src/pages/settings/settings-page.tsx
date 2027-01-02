import { useAuth } from '@/hooks/use-auth'
import ChangePasswordForm from './change-password-form'
import { useTheme } from '@/hooks/use-theme'
import { Button } from '@/components/ui/button'

const themes = [
  { value: 'light', label: 'Light', description: 'Use a bright appearance.' },
  { value: 'dark', label: 'Dark', description: 'Use a darker appearance.' },
  { value: 'system', label: 'System', description: 'Follow your device preference.' },
] as const

export default function SettingsPage() {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()

  if (!user) return null

  return (
    <main className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Profile & settings</h1>
        <p className="mt-2 text-muted-foreground">
          View your account and personalize your learning workspace.
        </p>
      </header>

      <section className="space-y-4 rounded-2xl border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Account details</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-sm text-muted-foreground">Full name</dt>
            <dd className="break-words font-medium">{user.fullName}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-muted-foreground">Email address</dt>
            <dd className="break-all font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Account role</dt>
            <dd className="font-medium">{user.role}</dd>
          </div>
        </dl>
        <p className="text-sm text-muted-foreground">
          Account details are currently read-only.
        </p>
      </section>

      <ChangePasswordForm onChanged={logout} />

      <section className="space-y-4 rounded-2xl border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Appearance</h2>
        <fieldset className="grid gap-3 sm:grid-cols-3">
          <legend className="mb-3 text-sm text-muted-foreground">Colour theme</legend>
          {themes.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-xl border p-4"
            >
              <input
                type="radio"
                name="appearance-theme"
                value={option.value}
                checked={theme === option.value}
                onChange={() => setTheme(option.value)}
                className="mt-1"
                aria-label={option.label}
              />
              <span>
                <span className="block font-medium">{option.label}</span>
                <span className="block text-sm text-muted-foreground">
                  {option.description}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <p className="text-sm text-muted-foreground">
          Your preference is saved in this browser.
        </p>
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Current session</h2>
        <p className="text-sm text-muted-foreground">
          Sign out of MindFlow on this browser.
        </p>
        <Button variant="outline" onClick={logout}>Sign out of this browser</Button>
      </section>
    </main>
  )
}
