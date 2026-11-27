import { Link } from "@tanstack/react-router";
import { Heart, House, ScanLine, ShoppingBag, ShoppingCart, UserRound } from "lucide-react";

export function MobileBottomNav({
  active = "home",
  onSearch,
}: {
  active?: "home" | "cart" | "profile";
  onSearch?: () => void;
}) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Navegação mobile">
      <Link
        to="/"
        search={{
          q: "",
          category: "",
          network: "",
          sort: "recent",
          login: false,
        }}
        aria-label="Início"
        aria-current={active === "home" ? "page" : undefined}
      >
        <House size={17} />
      </Link>
      <a href="#favoritos" aria-label="Favoritos">
        <Heart size={17} />
      </a>
      {onSearch && (
        <button className="mobile-nav-search" type="button" aria-label="Buscar coleções" onClick={onSearch}>
          <ScanLine size={26} aria-hidden="true" />
        </button>
      )}
      <Link
        to="/cart"
        aria-label="Carrinho"
        aria-current={active === "cart" ? "page" : undefined}
      >
        {onSearch ? <ShoppingCart size={18} /> : <ShoppingBag size={17} />}
      </Link>
      <Link
        to="/profile"
        aria-label="Meu perfil"
        aria-current={active === "profile" ? "page" : undefined}
      >
        <UserRound size={17} />
      </Link>
    </nav>
  );
}
