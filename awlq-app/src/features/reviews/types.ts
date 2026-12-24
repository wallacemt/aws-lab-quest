export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: "Aguardando moderação",
  approved: "Aprovada",
  rejected: "Rejeitada",
};

export const REVIEW_MIN_LENGTH = 20;
export const REVIEW_MAX_LENGTH = 280;

export interface ReviewInput {
  rating: number;
  text: string;
  publicConsent: boolean;
}

export interface AppReview extends ReviewInput {
  id: string;
  status: ReviewStatus;
}

export interface AdminReview extends AppReview {
  featured: boolean;
  updatedAt: string;
  user: { username: string | null };
}

export interface AdminReviewPage {
  reviews: AdminReview[];
  total: number;
  pageSize: number;
}

export type ModerationAction = "approve" | "reject" | "feature" | "unfeature";
