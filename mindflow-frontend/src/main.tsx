import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@/providers/theme-provider";
import "./index.css";
import "./ui-polish.css"
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="dark" storageKey="mindflow-theme">
      <App />
    </ThemeProvider>
  </StrictMode>,
);
