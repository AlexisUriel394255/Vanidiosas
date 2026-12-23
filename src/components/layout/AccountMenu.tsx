import { useEffect, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import { User } from "lucide-react";
import { $user, clearUser } from "../../stores/session";
import { logout } from "../../services/authService";

export default function AccountMenu() {
  const user = useStore($user);

  // The session lives in localStorage, so we show it only after mounting
  // to keep the first render identical to the server HTML
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  // Close the menu on outside click or Escape
  useEffect(() => {
    if (!open) return;

    function handleClick(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  async function handleLogout() {
    setLeaving(true);
    try {
      await logout();
    } catch {
      // Even if the server call fails, the local session is cleared below
    } finally {
      clearUser();
      setOpen(false);
      setLeaving(false);
    }
  }

  // Guest (or first render): plain link to the login page
  if (!mounted || !user) {
    return (
      <a href="/login" aria-label="Iniciar sesión" className="flex size-11 items-center justify-center">
        <User size={22} strokeWidth={1.5} />
      </a>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Mi cuenta"
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex size-11 items-center justify-center"
      >
        <User size={22} strokeWidth={1.5} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-1 w-60 max-w-[calc(100vw-2.5rem)] border border-[#E6DCCD] bg-ivory p-4 shadow-sm"
        >
          <p className="truncate font-medium">{user.name}</p>
          <p className="mb-4 truncate text-[13px] text-muted">{user.email}</p>
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            disabled={leaving}
            className="w-full border border-ink px-4 py-2.5 text-xs uppercase tracking-[0.2em] transition-colors hover:bg-ink hover:text-ivory disabled:opacity-60"
          >
            {leaving ? "Saliendo..." : "Salir"}
          </button>
        </div>
      )}
    </div>
  );
}