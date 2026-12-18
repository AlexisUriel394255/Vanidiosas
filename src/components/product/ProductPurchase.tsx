import { useState } from 'react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { MAX_QUANTITY, addToCart, openCart, setBuyNow } from '../../stores/cart';

type Props = {
  productName: string;
  sizes: string[];
  slug: string;
  price: number;
  image?: string;
};

type Feedback = { type: 'error' | 'success'; text: string };

// Send an AddToCart event to Meta Pixel (no-op if the Pixel is not loaded)
function trackAddToCart(name: string, slug: string, price: number, quantity: number) {
  (window as any).fbq?.('track', 'AddToCart', {
    content_name: name,
    content_ids: [slug],
    value: price * quantity,
    currency: 'MXN',
  });
}

export default function ProductPurchase({ productName, sizes, slug, price, image }: Props) {
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function selectSize(size: string) {
    setSelectedSize(size);
    setFeedback(null);
  }

  function changeQuantity(next: number) {
    setQuantity(Math.min(Math.max(next, 1), MAX_QUANTITY));
  }

  // Returns the size when valid, or null after showing an error
  function requireSize(): string | null {
    if (!selectedSize) {
      setFeedback({ type: 'error', text: 'Selecciona tu talla para continuar.' });
      return null;
    }
    return selectedSize;
  }

  // Adds to the cart and opens the side panel. No login needed
  function handleAddToCart() {
    const size = requireSize();
    if (!size) return;

    addToCart({ slug, name: productName, price, image, size }, quantity);
    trackAddToCart(productName, slug, price, quantity);
    setFeedback({ type: 'success', text: 'Agregado al carrito.' });
    openCart();
  }

  // Goes straight to the payment page with only this product. The cart is untouched
  function handleBuyNow() {
    const size = requireSize();
    if (!size) return;

    setBuyNow({ slug, name: productName, price, image, size }, quantity);
    window.location.href = '/checkout?buy=1';
  }

  return (
    <div className="mt-8">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-[0.22em]">
          Talla {selectedSize && <span className="text-muted">· {selectedSize}</span>}
        </p>
        <a href="/size-guide" className="text-[13px] text-muted underline hover:text-ink">
          Guía de tallas
        </a>
      </div>
      <div className="flex flex-wrap gap-2">
        {sizes.map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => selectSize(size)}
            aria-pressed={selectedSize === size}
            className={`size-12 border text-sm transition-colors ${
              selectedSize === size
                ? 'border-ink bg-sun font-medium text-ink'
                : 'border-[#D9CBA8] bg-white hover:border-ink'
            }`}
          >
            {size}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em]">Cantidad</p>
        <div className="inline-flex items-center border border-[#D9CBA8] bg-white">
          <button
            type="button"
            onClick={() => changeQuantity(quantity - 1)}
            disabled={quantity <= 1}
            aria-label="Quitar una unidad"
            className="flex size-11 items-center justify-center disabled:opacity-40"
          >
            <Minus size={16} />
          </button>
          <span className="w-12 text-center text-sm" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => changeQuantity(quantity + 1)}
            disabled={quantity >= MAX_QUANTITY}
            aria-label="Agregar una unidad"
            className="flex size-11 items-center justify-center disabled:opacity-40"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3">
        <button
          type="button"
          onClick={handleBuyNow}
          className="flex w-full items-center justify-center gap-2 bg-sun px-9 py-4 text-xs font-medium uppercase tracking-[0.2em] text-ink transition-colors hover:bg-[#ffd74a]"
        >
          Comprar ahora
        </button>
        <button
          type="button"
          onClick={handleAddToCart}
          className="flex w-full items-center justify-center gap-2 border border-ink bg-transparent px-9 py-4 text-xs font-medium uppercase tracking-[0.2em] text-ink transition-colors hover:bg-ink hover:text-white"
        >
          <ShoppingBag size={18} />
          Agregar al carrito
        </button>
      </div>

      {feedback && (
        <p
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-4 flex items-center gap-2 text-sm ${
            feedback.type === 'error' ? 'text-red-700' : 'text-ink'
          }`}
        >
          {feedback.type === 'success' && <Check size={18} className="text-sun-deep" />}
          {feedback.text}
        </p>
      )}
    </div>
  );
}