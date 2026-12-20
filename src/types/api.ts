/**
 * LOOPWISE API types — derived from the Express backend serializers, validators
 * and Mongoose models. Kept deliberately exact: no invented fields, no merged
 * status enums.
 */

export const ROLES = ["ADMIN", "OPERATOR", "CUSTOMER"] as const;
export type Role = (typeof ROLES)[number];

export const REQUEST_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "CANCELLED",
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const PAYMENT_STATUSES = ["UNPAID", "PENDING", "PAID", "FAILED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_RECORD_STATUSES = ["PENDING", "PAID", "FAILED"] as const;
export type PaymentRecordStatus = (typeof PAYMENT_RECORD_STATUSES)[number];

export const RECYCLING_PROCESSING_STATUSES = ["PENDING", "PROCESSED"] as const;
export type RecyclingProcessingStatus = (typeof RECYCLING_PROCESSING_STATUSES)[number];

export const ACTIVE_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export type ActiveStatus = (typeof ACTIVE_STATUSES)[number];

export const TIME_SLOTS = ["MORNING", "AFTERNOON", "EVENING"] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number];

export const TIME_SLOT_LABELS: Record<TimeSlot, string> = {
  MORNING: "Morning (08:00 - 12:00)",
  AFTERNOON: "Afternoon (12:00 - 16:00)",
  EVENING: "Evening (16:00 - 20:00)",
};

export const NOTIFICATION_TYPES = [
  "REQUEST_CREATED",
  "REQUEST_APPROVED",
  "REQUEST_REJECTED",
  "REQUEST_CANCELLED",
  "REQUEST_REASSIGNED",
  "PICKUP_SCHEDULED",
  "WASTE_COLLECTED",
  "PAYMENT_COMPLETED",
  "RECYCLING_COMPLETED",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const UPLOAD_PURPOSES = [
  "CATEGORY_IMAGE",
  "PROFILE_IMAGE",
  "WASTE_IMAGE",
  "COLLECTION_PROOF",
] as const;
export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];

/** Statuses a customer may cancel a request from (pre-collection only). */
export const CUSTOMER_CANCELLABLE_STATUSES: readonly RequestStatus[] = ["REQUESTED", "APPROVED", "SCHEDULED"];
export const ADMIN_CANCELLABLE_STATUSES: readonly RequestStatus[] = ["REQUESTED", "APPROVED", "SCHEDULED"];
export const ADMIN_REJECTABLE_STATUSES: readonly RequestStatus[] = ["REQUESTED", "APPROVED"];
export const ADMIN_ASSIGNABLE_STATUSES: readonly RequestStatus[] = ["APPROVED", "SCHEDULED"];
export const COLLECTED_REQUEST_STATUSES: readonly RequestStatus[] = ["AWAITING_PAYMENT", "PAID", "COMPLETED"];

export const LIMITS = {
  MAX_REQUEST_ITEMS: 20,
  MAX_WEIGHT_GRAMS_PER_ITEM: 1_000_000,
  MAX_PRICE_PER_KG_MINOR: 10_000_000,
  MAX_PAGE_SIZE: 100,
  MAX_MESSAGE_CHARS: 1500,
  MAX_AI_MESSAGES: 20,
  MAX_TOTAL_AI_CHARS: 12000,
} as const;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  image: string | null;
}

export interface UploadedAsset {
  id: string;
  url: string;
  publicId: string;
  purpose: UploadPurpose;
  mimeType: string;
  bytes: number;
  originalName: string;
  requestId: string | null;
}

/* ------------------------------- Catalogue ------------------------------- */

export interface PublicCategory {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  acceptedWasteExamples: string[];
  /** Integer minor units (poisha) per kg. 1 BDT = 100 poisha. */
  pricePerKg: number;
  status: ActiveStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCategory {
  id: string;
  name: string;
  normalizedName: string;
  description: string;
  imageUrl: string;
  imagePublicId: string;
  acceptedWasteExamples: string[];
  pricePerKg: number;
  status: ActiveStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCategoryDetail extends AdminCategory {
  usageCount: number;
  isUsed: boolean;
}

export interface PublicArea {
  id: string;
  areaName: string;
  cityOrDistrict: string;
  description: string;
  status: ActiveStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminArea {
  id: string;
  areaName: string;
  normalizedName: string;
  cityOrDistrict: string;
  description: string;
  status: ActiveStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAreaDetail extends AdminArea {
  usageCount: number;
  isUsed: boolean;
}

export interface RecyclingCenter {
  id: string;
  name: string;
  location: string;
  description: string | null;
  status: ActiveStatus;
  isDemoData: boolean;
}

/* ------------------------------- Requests -------------------------------- */

export interface RequestItem {
  categoryId: string;
  categoryName: string;
  categoryNameSnapshot: string;
  estimatedWeight: number;
  actualWeight: number | null;
  savedUnitPrice: number;
  estimatedLineFee: number;
  actualLineFee: number | null;
  description: string | null;
  wasteImageUrl: string | null;
}

export interface RequestPickup {
  address: string;
  areaId: string;
  city: string;
  preferredDate: string;
  preferredTimeSlot: TimeSlot;
  instructions: string | null;
  confirmedDate: string | null;
  confirmedTimeSlot: TimeSlot | null;
}

export interface UserSummary {
  id: string;
  name: string;
  phone: string | null;
  email?: string;
}

export interface RequestBase {
  id: string;
  requestNumber: string;
  customerId: string;
  assignedOperatorId: string | null;
  items: RequestItem[];
  pickup: RequestPickup;
  estimatedFee: number;
  finalFee: number | null;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  rejectionReason: string | null;
  collectionNotes: string | null;
  collectionProofUrl: string | null;
  collectionDate: string | null;
  createdAt: string;
  updatedAt: string;
}

/** List item returned for admin/operator lists (customer lists return plain RequestBase). */
export interface RequestListItem extends RequestBase {
  customer?: UserSummary | null;
  assignedOperator?: UserSummary | null;
}

export interface TimelineEntry {
  status: RequestStatus;
  at: string;
  actorId: string | null;
  actorRole: Role | null;
  note: string | null;
}

export interface RecyclingRecord {
  id: string;
  categoryId: string;
  categoryName: string | null;
  actualWeight: number;
  recyclableWeight: number;
  nonRecyclableWeight: number;
  recyclingCenter: { id: string; name: string; location: string } | null;
  processingNotes: string | null;
  processingStatus: RecyclingProcessingStatus;
  processedAt: string | null;
}

export interface RecyclingSummary {
  totalCategories: number;
  recordedCategories: number;
  processedCategories: number;
  allProcessed: boolean;
  totalRecyclableWeight: number;
  totalNonRecyclableWeight: number;
}

export interface RequestDetail extends RequestBase {
  timeline: TimelineEntry[];
  customer?: UserSummary | null;
  assignedOperator?: UserSummary | null;
  recycling: {
    records: RecyclingRecord[];
    summary: RecyclingSummary;
  };
  /** Present on the admin request detail response. */
  payments?: Array<{
    id: string;
    transactionId: string;
    amount: number;
    currency: string;
    status: PaymentRecordStatus;
    method: string | null;
    gatewayValidationReference: string | null;
    paidAt: string | null;
    failureReason: string | null;
    gatewayPageUrl: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
}

export interface RequestListRecycling extends RequestBase {
  customer?: UserSummary | null;
  assignedOperator?: UserSummary | null;
  recycling: {
    categoriesRequested: number;
    recordedCategories: number;
    processedCategories: number;
    pendingCategories: number;
    allProcessed: boolean;
  };
}

/* ------------------------------- Payments -------------------------------- */

export interface Payment {
  id: string;
  requestId: string;
  requestNumber?: string | null;
  transactionId: string;
  gatewayName: string;
  /** Integer minor units. */
  amount: number;
  currency: string;
  method: string | null;
  status: PaymentRecordStatus;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentDetail extends Payment {
  requestNumber: string | null;
  gatewayValidationReference: string | null;
  failureReason: string | null;
  gatewayPageUrl: string | null;
  request: {
    id: string;
    requestNumber: string;
    status: RequestStatus;
    paymentStatus: PaymentStatus;
    finalFee: number | null;
  } | null;
}

export interface PaymentSessionResult {
  payment: Payment;
  gatewayPageUrl: string | null;
  reused: boolean;
}

/* ----------------------------- Notifications ----------------------------- */

export interface NotificationItem {
  id: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  requestId: string | null;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/* --------------------------------- AI ------------------------------------ */

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatResult {
  reply: string;
  model: string;
}

/* ------------------------------- Analytics ------------------------------- */

export interface RequestStatusRow {
  status: string;
  count: number;
}

export interface WasteByCategoryRow {
  categoryId: string;
  categoryName: string;
  totalWeightGrams: number;
  requests: number;
}

export interface MonthlyWasteRow {
  month: string;
  totalWeightGrams: number;
  requests: number;
}

export interface MonthlyRevenueRow {
  month: string;
  revenueMinor: number;
  payments: number;
}

export interface AreaWiseRow {
  areaId: string;
  areaName: string;
  cityOrDistrict: string;
  totalWeightGrams: number;
  requests: number;
}

export interface RecyclingCenterPerformanceRow {
  recyclingCenterId: string;
  name: string;
  location: string;
  isDemoData: boolean;
  recyclableWeightGrams: number;
  nonRecycledWeightGrams: number;
  totalProcessedWeightGrams: number;
  processedRecords: number;
}

export interface RecycledVsNonRecycled {
  recycledWeightGrams: number;
  nonRecycledWeightGrams: number;
  totalProcessedWeightGrams: number;
  processedRecords: number;
}

export interface CustomerDashboard {
  totalRequests: number;
  pendingRequests: number;
  scheduledPickups: number;
  completedCollections: number;
  totalWasteCollectedGrams: number;
  totalAmountPaidMinor: number;
  recentRequests: RequestBase[];
  requestStatusOverview: RequestStatusRow[];
}

export interface CustomerAnalytics {
  totals: {
    totalRequests: number;
    totalWasteCollectedGrams: number;
    totalAmountPaidMinor: number;
  };
  wasteByCategory: WasteByCategoryRow[];
  recycledVsNonRecycled: RecycledVsNonRecycled;
  monthlyWasteCollection: MonthlyWasteRow[];
  monthlyRevenue: MonthlyRevenueRow[];
  areaWiseCollection: AreaWiseRow[];
  recyclingCenterPerformance: RecyclingCenterPerformanceRow[];
  requestStatusDistribution: RequestStatusRow[];
}

export interface OperatorDashboard {
  totalAssignedRequests: number;
  newAssignedRequests: number;
  scheduledPickups: number;
  collectedRequests: number;
  completedRequests: number;
  totalCollectedWasteWeightGrams: number;
  collectionStatistics: {
    totalAssignedRequests: number;
    newAssignedRequests: number;
    scheduledPickups: number;
    collectedRequests: number;
    completedRequests: number;
    totalCollectedWeightGrams: number;
    averageCollectedWeightGrams: number;
    recycledWeightGrams: number;
    nonRecycledWeightGrams: number;
  };
  wasteCategoryDistribution: WasteByCategoryRow[];
  requestStatusDistribution: RequestStatusRow[];
}

export interface OperatorAnalytics {
  totals: {
    totalAssignedRequests: number;
    totalCollectedWeightGrams: number;
  };
  wasteByCategory: WasteByCategoryRow[];
  recycledVsNonRecycled: RecycledVsNonRecycled;
  monthlyWasteCollection: MonthlyWasteRow[];
  monthlyRevenue: MonthlyRevenueRow[];
  areaWiseCollection: AreaWiseRow[];
  recyclingCenterPerformance: RecyclingCenterPerformanceRow[];
  requestStatusDistribution: RequestStatusRow[];
}

export interface AdminDashboard {
  totalCustomers: number;
  totalOperators: number;
  totalCollectionRequests: number;
  pendingRequests: number;
  scheduledPickups: number;
  completedRequests: number;
  totalWasteCollectedGrams: number;
  totalRecycledWasteGrams: number;
  totalRevenueMinor: number;
  charts: {
    monthlyCollectionRequests: Array<{ month: string; requests: number; totalWeightGrams: number }>;
    monthlyRevenue: MonthlyRevenueRow[];
    wasteCategoryDistribution: WasteByCategoryRow[];
    recycledVsNonRecycled: RecycledVsNonRecycled;
    requestStatusDistribution: RequestStatusRow[];
  };
}

export interface AdminAnalytics {
  totals: {
    totalRequests: number;
    totalWasteCollectedGrams: number;
    totalVerifiedRevenueMinor: number;
  };
  wasteByCategory: WasteByCategoryRow[];
  recycledVsNonRecycled: RecycledVsNonRecycled;
  monthlyWasteCollection: MonthlyWasteRow[];
  monthlyRevenue: MonthlyRevenueRow[];
  areaWiseCollection: AreaWiseRow[];
  recyclingCenterPerformance: RecyclingCenterPerformanceRow[];
  requestStatusDistribution: RequestStatusRow[];
}

/* ------------------------------ Admin users ------------------------------ */

export interface OperatorDetail {
  operator: PublicUser & { createdAt?: string; updatedAt?: string };
  statistics: {
    totalAssignedRequests: number;
    completedRequests: number;
    collectedRequests: number;
    totalCollectedWeightGrams: number;
  };
  recentAssignedRequests: Array<{
    id: string;
    requestNumber: string;
    status: RequestStatus;
    estimatedFee: number;
    finalFee: number | null;
    createdAt: string;
  }>;
}

/* ----------------------------- Query params ------------------------------ */

export interface ListQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export type RequestListSort =
  | "createdAt"
  | "updatedAt"
  | "preferredDate"
  | "estimatedFee"
  | "finalFee";

export interface RequestListQuery extends ListQuery {
  startDate?: string;
  endDate?: string;
  status?: RequestStatus;
  sortBy?: RequestListSort | "status";
  sortOrder?: "asc" | "desc";
  paymentStatus?: PaymentStatus;
}

export interface PaymentListQuery extends ListQuery {
  startDate?: string;
  endDate?: string;
  status?: PaymentRecordStatus;
  sortBy?: "createdAt" | "updatedAt" | "paidAt" | "amount";
  sortOrder?: "asc" | "desc";
}

export interface NotificationListQuery {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  type?: NotificationType;
}
