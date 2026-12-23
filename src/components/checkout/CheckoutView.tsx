import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { $buyNow, $cart } from "../../stores/cart";
import type { CartItem } from "../../stores/cart";
import { $user } from "../../stores/session";
import { formatPrice } from "../../utils/format";

export default function CheckoutView() {
  const cartItems = useStore($cart);
  const buyNowItem = useStore($buyNow);
  const user = useStore($user);

  // Read saved data and the URL only after mounting, so it matches the server HTML
  const [mounted, setMounted] = useState(false);
  const [isBuyNow, setIsBuyNow] = useState(false);

  useEffect(() => {
    const buy = new URLSearchParams(window.location.search).get("buy") === "1";
    setIsBuyNow(buy);
    setMounted(true);

    // No session: send the customer to login and bring them back here afterwards
    if (!$user.get()) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.replace(`/login?next=${next}`);
    }
  }, []);

  if (!mounted || !user) return null;

  // "Buy now" shows only that product; otherwise the whole cart
  const items: CartItem[] = isBuyNow ? (buyNowItem ? [buyNowItem] : []) : cartItems;
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (items.length === 0) {
    return (
      <div className="border border-[#EADFC9] bg-white p-6">
        <p className="text-muted">No hay productos para pagar.</p>
        <a href="/products" className="mt-4 inline-block text-sm underline">
          Ver productos
        </a>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div className="border border-[#EADFC9] bg-white p-6">
        <h2 className="font-display text-2xl">Pago</h2>
        <p className="mt-2 text-muted">
          Compra como {user.name} ({user.email})
        </p>
        {/* TODO: shipping address form and payment gateway when the API is ready */}
        <button
          type="button"
          disabled
          className="mt-5 w-full rounded-full bg-sun px-11 py-4 text-xs font-medium uppercase tracking-[0.22em] text-ink disabled:cursor-not-allowed disabled:opacity-60"
        >
          Pagar
        </button>
        <p className="mt-2 text-center text-[13px] text-muted">
          El pago estará disponible pronto.
        </p>
      </div>

      <div className="border border-[#EADFC9] bg-white p-6">
        <h2 className="font-display text-2xl">Resumen</h2>
        <ul className="mt-4">
          {items.map((item) => (
            <li
              key={`${item.slug}-${item.size}`}
              className="flex gap-4 border-b border-[#E6DCCD] py-4"
            >
              <div className="size-16 shrink-0 overflow-hidden border border-[#EADFC9] bg-white">
                {item.image && (
                  <img src={item.image} alt="" className="size-full object-contain" />
                )}
              </div>
              <div className="flex-1 text-sm">
                <p>{item.name}</p>
                <p className="text-muted">
                  Talla {item.size} · Cantidad {item.quantity}
                </p>
              </div>
              <p className="text-sm">{formatPrice(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-between text-lg">
          <span>Total</span>
          <span className="font-medium">{formatPrice(total)}</span>
        </div>
      </div>
    </div>
  );
}