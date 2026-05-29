import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Bot, Moon, Search, Sun, Boxes } from "lucide-react";
import { cn } from "@/lib/utils";
import { routes } from "@/lib/routes";

function ThemeToggle() {
  const [dark, setDark] = useState(
    () => document.documentElement.classList.contains("dark"),
  );
  return (
    <button
      type="button"
      aria-label="Toggle theme"
      onClick={() => {
        const next = !dark;
        document.documentElement.classList.toggle("dark", next);
        setDark(next);
      }}
      className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

function HeaderSearch() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        navigate(routes.search(q));
      }}
      className="relative hidden md:block"
    >
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search docs…"
        className="h-9 w-64 rounded-md border border-input bg-background pl-8 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
    </form>
  );
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
    isActive
      ? "bg-accent text-foreground"
      : "text-muted-foreground hover:bg-accent hover:text-foreground",
  );

export function Layout() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link to={routes.home()} className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Boxes className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">SearchBox</span>
          </Link>
          <nav className="flex items-center gap-1">
            <NavLink to={routes.home()} end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to={routes.search()} className={navLinkClass}>
              Search
            </NavLink>
            <NavLink to={routes.agents()} className={navLinkClass}>
              <span className="flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5" /> Agents
              </span>
            </NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <HeaderSearch />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="container py-8">
        <Outlet />
      </main>
      <footer className="border-t border-border">
        <div className="container flex flex-col items-center justify-between gap-2 py-6 text-sm text-muted-foreground md:flex-row">
          <span>SearchBox — agent-ready documentation, served as Markdown.</span>
          <span className="font-mono text-xs">https://www.search-box.ai</span>
        </div>
      </footer>
    </div>
  );
}
