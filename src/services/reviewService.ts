import { $user } from "../stores/session";
import { ApiError, isApiConfigured, request } from "./http";

// Photo rules shared by the form and (later) validated again by the backend
export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export interface Review {
  id: number;
  rating: number;
  title: string;
  comment: string;
  authorName: string;
  createdAt: string;
  verifiedPurchase: boolean;
  images: string[];
}

export interface ReviewsResponse {
  average: number;
  total: number;
  // Count of reviews per star level, e.g. { 5: 10, 4: 2 }
  distribution: Record<number, number>;
  reviews: Review[];
}

export type ReviewEligibility = "can_review" | "not_purchased" | "already_reviewed";

export interface NewReview {
  rating: number;
  title: string;
  comment: string;
  photos: File[];
}

// Reviews belong to the model, not the color: "6077-snake-napa-metal-oro" -> "6077"
export function getModelCode(slug: string): string {
  return slug.split("-")[0];
}

const emptyReviews: ReviewsResponse = { average: 0, total: 0, distribution: {}, reviews: [] };

export async function getReviews(modelCode: string): Promise<ReviewsResponse> {
  if (!isApiConfigured) {
    if (import.meta.env.DEV) return mockGetReviews(modelCode);
    return emptyReviews;
  }

  return request<ReviewsResponse>(`/api/products/${encodeURIComponent(modelCode)}/reviews`);
}

// The server decides this by checking the user's orders. The frontend never decides it
export async function getEligibility(modelCode: string): Promise<ReviewEligibility> {
  if (!isApiConfigured) {
    if (import.meta.env.DEV) return mockGetEligibility(modelCode);
    return "not_purchased";
  }

  const result = await request<{ status: ReviewEligibility }>(
    `/api/products/${encodeURIComponent(modelCode)}/reviews/eligibility`,
  );
  return result.status;
}

export async function submitReview(modelCode: string, data: NewReview): Promise<void> {
  if (!isApiConfigured) {
    if (import.meta.env.DEV) return mockSubmitReview(modelCode);
    throw new ApiError(503, "El servicio no está disponible por ahora.");
  }

  // Multipart so the photos travel with the text. The backend stores the files
  // and saves only their URLs in the database
  const form = new FormData();
  form.append("rating", String(data.rating));
  form.append("title", data.title);
  form.append("comment", data.comment);
  data.photos.forEach((photo) => form.append("photos", photo));

  return request<void>(`/api/products/${encodeURIComponent(modelCode)}/reviews`, {
    method: "POST",
    body: form,
  });
}

// ---------------------------------------------------------------------------
// TEMPORARY: development mocks. Delete everything below when the API is ready
// ---------------------------------------------------------------------------

type MockReview = Review & { modelCode: string };

// Only approved reviews are public. New ones would stay PENDING on the server
const mockApproved: MockReview[] = [
  {
    id: 1,
    modelCode: "6077",
    rating: 5,
    title: "¡Los zapatos más cómodos que tengo!",
    comment:
      "Me sorprendió lo suaves que son por dentro. No me lastimaron el primer día de uso y la talla corresponde a la guía de medidas.",
    authorName: "Mariana S.",
    createdAt: "2026-11-20T12:00:00Z",
    verifiedPurchase: true,
    images: ["/images/products/6077-snake-napa-metal-oro/6077-snake-napa-metal-oro-6.webp"],
  },
  {
    id: 2,
    modelCode: "6077",
    rating: 4,
    title: "Muy bonitos",
    comment: "El color es igual al de las fotos y combina con todo. Los uso casi a diario.",
    authorName: "Valeria M.",
    createdAt: "2026-11-28T12:00:00Z",
    verifiedPurchase: true,
    images: [],
  },
];

// "email:modelCode" of users who already sent a review in this session
const mockReviewed = new Set<string>();

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function mockGetReviews(modelCode: string): Promise<ReviewsResponse> {
  await wait(400);

  const reviews = mockApproved
    .filter((r) => r.modelCode === modelCode)
    .map(({ modelCode: _modelCode, ...review }) => review);

  const distribution: Record<number, number> = {};
  reviews.forEach((r) => {
    distribution[r.rating] = (distribution[r.rating] ?? 0) + 1;
  });

  const total = reviews.length;
  const average = total ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0;

  return { average, total, distribution, reviews };
}

// Only demo@test.com "has bought" in the mock, so all three views can be tested
async function mockGetEligibility(modelCode: string): Promise<ReviewEligibility> {
  await wait(300);

  const user = $user.get();
  if (!user || user.email.toLowerCase() !== "demo@test.com") return "not_purchased";
  if (mockReviewed.has(`${user.email}:${modelCode}`)) return "already_reviewed";
  return "can_review";
}

async function mockSubmitReview(modelCode: string): Promise<void> {
  await wait(700);

  const user = $user.get();
  if (user) mockReviewed.add(`${user.email}:${modelCode}`);
}