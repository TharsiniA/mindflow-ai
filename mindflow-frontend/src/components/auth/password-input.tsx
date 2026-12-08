import { useState, type ComponentProps } from "react";
export function PasswordInput(props: ComponentProps<"input">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className="h-12 w-full rounded-xl border border-input bg-background px-3 pr-20 outline-none focus-visible:ring-2 focus-visible:ring-brand"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        className="absolute inset-y-0 right-3 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
