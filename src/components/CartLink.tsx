import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ShoppingCart } from "lucide-react";
import { getCart } from "../lib/api";

export function CartLink() {
  const { data } = useQuery({ queryKey: ["cart"], queryFn: getCart });
  const count =
    data?.items.reduce((total, line) => total + line.quantity, 0) ?? 0;
  return (
    <Link
      to="/cart"
      className="icon-button cart-button"
      aria-label={`Carrinho, ${count} itens`}
    >
      <ShoppingCart className="cart-icon-mobile" size={20} aria-hidden="true" />
      <svg className="cart-icon-desktop" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M2.2 2.7 5.2 5.6a3 3 0 0 0 2.1.9h12.9l-1.6 8.4a3.5 3.5 0 0 1-3.4 2.9H8.8a3.2 3.2 0 0 1-3.2-3.2V6.2M9 10.2h6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="8.2" cy="21" r="1" fill="currentColor" />
        <circle cx="16.5" cy="21" r="1" fill="currentColor" />
      </svg>
      <span className="cart-count" aria-hidden="true">{count}</span>
    </Link>
  );
}
