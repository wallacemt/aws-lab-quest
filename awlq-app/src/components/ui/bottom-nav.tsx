import { BarChart2, ChevronDown, ChevronUp, History, Home, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type CSSProperties } from "react";

const NAV_ITEMS = [
  { href: "/home", label: "Início", icon: Home },
  { href: "/achievements", label: "Conquistas", icon: Trophy },
  { href: "/history", label: "Histórico", icon: History },
  { href: "/leaderboard", label: "Ranking", icon: BarChart2 },
];

export default function BottomNav() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(true);
  const current = NAV_ITEMS.findIndex(
    ({ href }) => pathname === href || pathname?.startsWith(`${href}/`),
  );
  const toggleLabel = isOpen ? "Ocultar menu" : "Mostrar menu";

  return (
    <div className="app-nav">
      <div className="app-nav-post" data-open={isOpen}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="app-nav-toggle"
          aria-expanded={isOpen}
          aria-label={toggleLabel}
          title={toggleLabel}
        >
          {isOpen ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
        </button>
        <nav aria-label="Navegação principal">
          <ul style={{ "--count": NAV_ITEMS.length, "--current": current } as CSSProperties}>
            {current >= 0 && <li className="app-nav-marker" aria-hidden="true" />}
            {NAV_ITEMS.map(({ href, label, icon: Icon }, index) => (
              <li key={href}>
                <Link
                  href={href}
                  className="app-nav-link"
                  aria-current={index === current ? "page" : undefined}
                >
                  <Icon aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
