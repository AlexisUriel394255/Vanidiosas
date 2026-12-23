import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useStore } from "@nanostores/react";
import { $user } from "../../stores/session";
import { ApiError } from "../../services/http";
import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTOS,
  MAX_PHOTO_BYTES,
  getEligibility,
  getModelCode,
  getReviews,
  submitReview,
} from "../../services/reviewService";
import type { ReviewEligibility, ReviewsResponse } from "../../services/reviewService";

interface Props {
  productSlug: string;
}

function Stars({ value }: { value: number }) {
  return (
    <span className="tracking-widest text-sun-deep" aria-label={`${value} de 5 estrellas`}>
      {"★".repeat(value)}
      <span className="opacity-30">{"★".repeat(5 - value)}</span>
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function ReviewForm({ modelCode, onSent }: { modelCode: string; onSent: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [photoError, setPhotoError] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  // Keeps the latest photos so previews can be released when the form unmounts
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => {
    return () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
  }, []);

  function handlePick(e: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    // Reset the input so the same file can be picked again after removing it
    e.target.value = "";
    setPhotoError("");

    const next = [...photos];
    for (const file of picked) {
      if (next.length >= MAX_PHOTOS) {
        setPhotoError(`Máximo ${MAX_PHOTOS} fotos.`);
        break;
      }
      if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
        setPhotoError("Solo se permiten imágenes JPG, PNG o WebP.");
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setPhotoError("Cada foto debe pesar máximo 5 MB.");
        continue;
      }
      next.push({ file, url: URL.createObjectURL(file) });
    }
    setPhotos(next);
  }

  function removePhoto(index: number) {
    URL.revokeObjectURL(photos[index].url);
    setPhotos(photos.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (rating === 0) return setError("Elige una calificación de 1 a 5 estrellas.");
    if (title.trim().length < 3) return setError("Escribe un título de al menos 3 caracteres.");
    if (comment.trim().length < 10) return setError("Cuéntanos un poco más (mínimo 10 caracteres).");

    setSending(true);
    try {
      await submitReview(modelCode, {
        rating,
        title: title.trim(),
        comment: comment.trim(),
        photos: photos.map((p) => p.file),
      });
      onSent();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo enviar tu reseña. Intenta de nuevo.");
      setSending(false);
    }
  }

  const shown = hover || rating;

  return (
    <form onSubmit={handleSubmit} className="space-y-5 border border-[#EADFC9] bg-white p-6 md:p-8" noValidate>
      <h3 className="font-display text-2xl font-medium">Escribe tu reseña</h3>

      <div>
        <p className="mb-1 text-sm font-medium">Calificación</p>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`}
              aria-pressed={rating === n}
              className={`text-3xl leading-none transition ${n <= shown ? "text-sun-deep" : "text-black/20"}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="review-title" className="mb-1 block text-sm font-medium">
          Título
        </label>
        <input
          id="review-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          className="w-full border border-[#EADFC9] px-3 py-2 text-[15px]"
        />
      </div>

      <div>
        <label htmlFor="review-comment" className="mb-1 block text-sm font-medium">
          Tu opinión
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          rows={5}
          className="w-full border border-[#EADFC9] px-3 py-2 text-[15px]"
        />
        <p className="mt-1 text-right text-xs text-muted">{comment.length}/1000</p>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Fotos (opcional, hasta {MAX_PHOTOS})</p>
        <div className="flex flex-wrap items-center gap-3">
          {photos.map((p, i) => (
            <div key={p.url} className="relative">
              <img src={p.url} alt={`Foto ${i + 1}`} className="size-20 border border-[#EFE6D6] object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                aria-label={`Quitar foto ${i + 1}`}
                className="absolute -right-2 -top-2 size-6 rounded-full bg-black text-sm leading-6 text-white"
              >
                ×
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="flex size-20 cursor-pointer items-center justify-center border border-dashed border-black/30 text-3xl text-muted">
              +
              <input
                type="file"
                accept={ALLOWED_PHOTO_TYPES.join(",")}
                multiple
                onChange={handlePick}
                className="sr-only"
              />
            </label>
          )}
        </div>
        {photoError && <p className="mt-2 text-sm text-red-700">{photoError}</p>}
      </div>

      <p className="text-sm text-muted">Tu reseña se publicará después de revisarla.</p>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-black/85 disabled:opacity-50"
      >
        {sending ? "Enviando..." : "Enviar reseña"}
      </button>
    </form>
  );
}

export default function ProductReviews({ productSlug }: Props) {
  const modelCode = getModelCode(productSlug);
  const user = useStore($user);

  // The session lives in localStorage, so we render the session-dependent part
  // only after mounting to avoid a mismatch with the server HTML
  const [mounted, setMounted] = useState(false);
  const [data, setData] = useState<ReviewsResponse | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [eligibility, setEligibility] = useState<ReviewEligibility | "error" | null>(null);
  const [justSent, setJustSent] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    let cancelled = false;
    getReviews(modelCode)
      .then((result) => !cancelled && setData(result))
      .catch(() => !cancelled && setLoadError(true));
    return () => {
      cancelled = true;
    };
  }, [modelCode]);

  useEffect(() => {
    setEligibility(null);
    setJustSent(false);
    if (!user) return;

    let cancelled = false;
    getEligibility(modelCode)
      .then((result) => !cancelled && setEligibility(result))
      .catch(() => !cancelled && setEligibility("error"));
    return () => {
      cancelled = true;
    };
  }, [modelCode, user?.id]);

  function handleSent() {
    setJustSent(true);
    setEligibility("already_reviewed");
  }

  const nextUrl = mounted
    ? encodeURIComponent(`${window.location.pathname}#reviews`)
    : "";

  return (
    <section id="reviews" className="mt-16 scroll-mt-24" aria-labelledby="reviews-title">
      <div className="mb-8">
        <h2 id="reviews-title" className="font-display text-3xl font-medium md:text-4xl">
          Reseñas de clientas
        </h2>
        <div className="mt-3.5 h-[3px] w-16 bg-sun"></div>
      </div>

      {/* Summary */}
      {data && data.total > 0 && (
        <div className="mb-10 grid gap-6 border border-[#EADFC9] bg-white p-6 md:grid-cols-[200px_1fr] md:p-8">
          <div>
            <p className="font-display text-5xl font-medium">{data.average.toFixed(1)}</p>
            <Stars value={Math.round(data.average)} />
            <p className="mt-1 text-sm text-muted">
              {data.total} {data.total === 1 ? "reseña" : "reseñas"}
            </p>
          </div>
          <ul className="space-y-1.5">
            {[5, 4, 3, 2, 1].map((n) => {
              const count = data.distribution[n] ?? 0;
              const percent = data.total ? (count / data.total) * 100 : 0;
              return (
                <li key={n} className="flex items-center gap-3 text-sm">
                  <span className="w-8 shrink-0">{n} ★</span>
                  <span className="h-2 flex-1 bg-[#EFE5D6]">
                    <span className="block h-full bg-sun" style={{ width: `${percent}%` }} />
                  </span>
                  <span className="w-6 shrink-0 text-right text-muted">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* List */}
      {loadError ? (
        <p className="text-sm text-muted">No pudimos cargar las reseñas. Intenta más tarde.</p>
      ) : !data ? (
        <p className="text-sm text-muted">Cargando reseñas...</p>
      ) : data.reviews.length === 0 ? (
        <p className="text-sm text-muted">Aún no hay reseñas para este modelo.</p>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {data.reviews.map((r) => (
            <li key={r.id} className="flex flex-col gap-2.5 border border-t-[3px] border-[#EADFC9] border-t-sun bg-white p-6">
              <Stars value={r.rating} />
              <h3 className="font-display text-xl font-medium">{r.title}</h3>
              <p className="text-[15px] leading-relaxed text-muted">{r.comment}</p>
              {r.images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {r.images.map((src) => (
                    <img
                      key={src}
                      src={src}
                      alt="Foto de la reseña"
                      loading="lazy"
                      className="size-20 border border-[#EFE6D6] object-cover"
                    />
                  ))}
                </div>
              )}
              <div className="mt-auto border-t border-[#EFE5D6] pt-3 text-sm">
                <p className="font-medium">{r.authorName}</p>
                <p className="text-[13px] text-muted">
                  {formatDate(r.createdAt)}
                  {r.verifiedPurchase && (
                    <span className="ml-2 font-medium text-sun-deep">✓ Compra verificada</span>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Write a review */}
      {mounted && (
        <div className="mt-10">
          {!user ? (
            <div className="border border-[#EADFC9] bg-white p-6 text-sm">
              <p className="mb-3">Inicia sesión para escribir una reseña.</p>
              <div className="flex flex-wrap gap-3">
                <a href={`/login?next=${nextUrl}`} className="bg-black px-5 py-2.5 font-medium text-white">
                  Iniciar sesión
                </a>
                <a href={`/register?next=${nextUrl}`} className="border border-black px-5 py-2.5 font-medium">
                  Crear cuenta
                </a>
              </div>
            </div>
          ) : eligibility === null ? (
            <p className="text-sm text-muted">Verificando tu cuenta...</p>
          ) : eligibility === "error" ? (
            <p className="text-sm text-muted">No pudimos verificar tu cuenta. Intenta más tarde.</p>
          ) : justSent ? (
            <p role="status" className="border border-[#EADFC9] bg-white p-6 text-sm">
              ¡Gracias por tu reseña! La revisaremos y se publicará pronto.
            </p>
          ) : eligibility === "already_reviewed" ? (
            <p className="border border-[#EADFC9] bg-white p-6 text-sm">
              Ya escribiste una reseña para este modelo. ¡Gracias!
            </p>
          ) : eligibility === "not_purchased" ? (
            <p className="border border-[#EADFC9] bg-white p-6 text-sm">
              Solo las clientas que compraron este modelo pueden escribir una reseña.
            </p>
          ) : (
            <ReviewForm modelCode={modelCode} onSent={handleSent} />
          )}
        </div>
      )}
    </section>
  );
}