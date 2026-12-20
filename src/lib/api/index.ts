import { apiRequest, uploadFormData, type QueryValue } from "./http";
import type {
  ActiveStatus,
  AdminAnalytics,
  AdminArea,
  AdminAreaDetail,
  AdminCategory,
  AdminCategoryDetail,
  AdminDashboard,
  AiChatMessage,
  AiChatResult,
  CustomerAnalytics,
  CustomerDashboard,
  NotificationItem,
  NotificationListQuery,
  OperatorAnalytics,
  OperatorDashboard,
  OperatorDetail,
  Paginated,
  Payment,
  PaymentDetail,
  PaymentListQuery,
  PaymentSessionResult,
  PublicArea,
  PublicCategory,
  PublicUser,
  RecyclingCenter,
  RequestBase,
  RequestDetail,
  RequestListItem,
  RequestListQuery,
  RequestListRecycling,
  TimeSlot,
  UploadPurpose,
  UploadedAsset,
  UserSummary,
} from "@/types/api";

/* ------------------------------- Health ---------------------------------- */

export const getHealth = () =>
  apiRequest<Record<string, unknown>>("/health", { auth: false });

/* -------------------------------- Auth ----------------------------------- */

export const getMe = () => apiRequest<{ user: PublicUser }>("/auth/me");
export const getCustomerProfile = () => apiRequest<{ profile: PublicUser }>("/customer/profile");
export const updateCustomerProfile = (body: {
  name?: string;
  phone?: string;
  imageUrl?: string;
  imagePublicId?: string;
}) => apiRequest<{ profile: PublicUser }>("/customer/profile", { method: "PATCH", body });

/* ------------------------------ Catalogue -------------------------------- */

export const listPublicCategories = (query?: { page?: number; limit?: number; search?: string }) =>
  apiRequest<Paginated<PublicCategory>>("/categories", { auth: false, query: query as Record<string, QueryValue> });

export const getPublicCategory = (id: string) =>
  apiRequest<{ category: PublicCategory }>(`/categories/${id}`, { auth: false });

export const listPublicAreas = (query?: { page?: number; limit?: number; search?: string }) =>
  apiRequest<Paginated<PublicArea>>("/areas", { auth: false, query: query as Record<string, QueryValue> });

export const listRecyclingCenters = () =>
  apiRequest<{ items: RecyclingCenter[] }>("/recycling-centers");

/* ------------------------------- Uploads --------------------------------- */

export const uploadImage = (
  file: File,
  purpose: UploadPurpose,
  requestId?: string,
  onProgress?: (percent: number) => void,
) => {
  const form = new FormData();
  form.append("file", file);
  form.append("purpose", purpose);
  if (requestId) form.append("requestId", requestId);
  return uploadFormData<{ upload: UploadedAsset }>("/uploads", form, { onProgress });
};

/* --------------------------- Notifications ------------------------------- */

export const listNotifications = (query?: NotificationListQuery) => {
  const q: Record<string, QueryValue> = {};
  if (query?.page) q.page = query.page;
  if (query?.limit) q.limit = query.limit;
  if (query?.unreadOnly !== undefined) q.unreadOnly = query.unreadOnly;
  if (query?.type) q.type = query.type;
  return apiRequest<Paginated<NotificationItem>>("/notifications", { query: q });
};

export const markNotificationRead = (id: string) =>
  apiRequest<{ notification: NotificationItem }>(`/notifications/${id}/read`, { method: "PATCH" });

export const markAllNotificationsRead = () =>
  apiRequest<{ updated: number }>("/notifications/read-all", { method: "PATCH" });

/* ---------------------------------- AI ----------------------------------- */

export const chatWithAssistant = (messages: AiChatMessage[]) =>
  apiRequest<AiChatResult>("/ai/chat", { method: "POST", body: { messages } });

/* ------------------------------- Customer -------------------------------- */

export interface CreateRequestItemInput {
  categoryId: string;
  estimatedWeight: number;
  description?: string;
  wasteImageUrl?: string;
  imagePublicId?: string;
}

export interface CreateRequestInput {
  items: CreateRequestItemInput[];
  pickup: {
    address: string;
    areaId: string;
    city: string;
    preferredDate: string;
    preferredTimeSlot: TimeSlot;
    instructions?: string;
  };
}

export const createCustomerRequest = (body: CreateRequestInput) =>
  apiRequest<{ request: RequestDetail }>("/customer/requests", { method: "POST", body });

export const listCustomerRequests = (query?: RequestListQuery & { page?: number; limit?: number }) =>
  apiRequest<Paginated<RequestBase>>("/customer/requests", { query: query as Record<string, QueryValue> });

export const getCustomerRequest = (id: string) =>
  apiRequest<{ request: RequestDetail }>(`/customer/requests/${id}`);

export const cancelCustomerRequest = (id: string, reason?: string) =>
  apiRequest<{ request: RequestDetail }>(`/customer/requests/${id}/cancel`, {
    method: "PATCH",
    body: reason ? { reason } : {},
  });

export const getCustomerDashboard = () =>
  apiRequest<{ dashboard: CustomerDashboard }>("/customer/dashboard");

export const getCustomerAnalytics = () =>
  apiRequest<{ analytics: CustomerAnalytics }>("/customer/analytics");

/* ------------------------------- Payments -------------------------------- */

export const createPaymentSession = (requestId: string, idempotencyKey?: string) =>
  apiRequest<PaymentSessionResult>(`/payments/${requestId}/session`, {
    method: "POST",
    body: idempotencyKey ? { idempotencyKey } : {},
  });

export const listCustomerPayments = (query?: PaymentListQuery) =>
  apiRequest<Paginated<Payment>>("/customer/payments", { query: query as Record<string, QueryValue> });

export const getCustomerPayment = (id: string) =>
  apiRequest<{ payment: PaymentDetail }>(`/customer/payments/${id}`);

/* ------------------------------- Operator -------------------------------- */

export const getOperatorDashboard = () =>
  apiRequest<{ dashboard: OperatorDashboard }>("/operator/dashboard");

export const getOperatorAnalytics = () =>
  apiRequest<{ analytics: OperatorAnalytics }>("/operator/analytics");

export const listOperatorRequests = (query?: RequestListQuery) =>
  apiRequest<Paginated<RequestListItem>>("/operator/requests", {
    query: query as Record<string, QueryValue>,
  });

export const getOperatorRequest = (id: string) =>
  apiRequest<{ request: RequestDetail }>(`/operator/requests/${id}`);

export const scheduleOperatorPickup = (
  id: string,
  body: { confirmedDate: string; confirmedTimeSlot: TimeSlot },
) => apiRequest<{ request: RequestDetail }>(`/operator/requests/${id}/schedule`, { method: "PATCH", body });

export const recordOperatorCollection = (
  id: string,
  body: {
    items: Array<{ categoryId: string; actualWeight: number }>;
    collectionNotes?: string;
    collectionDate?: string;
    collectionProofUrl?: string;
    collectionProofPublicId?: string;
  },
) => apiRequest<{ request: RequestDetail }>(`/operator/requests/${id}/collection`, { method: "PATCH", body });

export interface RecyclingRecordInput {
  categoryId: string;
  actualWeight?: number;
  recyclableWeight: number;
  nonRecyclableWeight: number;
  recyclingCenterId?: string;
  processingNotes?: string;
  processingStatus?: "PENDING" | "PROCESSED";
}

export const updateOperatorRecycling = (id: string, records: RecyclingRecordInput[]) =>
  apiRequest<{ request: RequestDetail }>(`/operator/requests/${id}/recycling`, {
    method: "PATCH",
    body: { records },
  });

export const completeOperatorRequest = (id: string) =>
  apiRequest<{ request: RequestDetail }>(`/operator/requests/${id}/complete`, { method: "PATCH" });

export const listOperatorRecycling = (query?: {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
}) => apiRequest<Paginated<RequestListRecycling>>("/operator/recycling", { query: query as Record<string, QueryValue> });

/* --------------------------------- Admin --------------------------------- */

export const getAdminDashboard = () =>
  apiRequest<{ dashboard: AdminDashboard }>("/admin/dashboard");

export const getAdminAnalytics = () =>
  apiRequest<{ analytics: AdminAnalytics }>("/admin/analytics");

export interface AdminListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: ActiveStatus;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export const listAdminCategories = (query?: AdminListQuery) =>
  apiRequest<Paginated<AdminCategory>>("/admin/categories", { query: query as Record<string, QueryValue> });

export const getAdminCategory = (id: string) =>
  apiRequest<{ category: AdminCategoryDetail }>(`/admin/categories/${id}`);

export interface CategoryInput {
  name: string;
  description: string;
  imageUrl: string;
  imagePublicId: string;
  acceptedWasteExamples: string[];
  pricePerKg: number;
  status?: ActiveStatus;
}

export const createAdminCategory = (body: CategoryInput) =>
  apiRequest<{ category: AdminCategory }>("/admin/categories", { method: "POST", body });

export const updateAdminCategory = (id: string, body: Partial<CategoryInput>) =>
  apiRequest<{ category: AdminCategory }>(`/admin/categories/${id}`, { method: "PATCH", body });

export const deleteAdminCategory = (id: string) =>
  apiRequest<{ id: string; deleted: true }>(`/admin/categories/${id}`, { method: "DELETE" });

export const listAdminAreas = (query?: AdminListQuery) =>
  apiRequest<Paginated<AdminArea>>("/admin/areas", { query: query as Record<string, QueryValue> });

export const getAdminArea = (id: string) =>
  apiRequest<{ area: AdminAreaDetail }>(`/admin/areas/${id}`);

export interface AreaInput {
  areaName: string;
  cityOrDistrict: string;
  description: string;
  status?: ActiveStatus;
}

export const createAdminArea = (body: AreaInput) =>
  apiRequest<{ area: AdminArea }>("/admin/areas", { method: "POST", body });

export const updateAdminArea = (id: string, body: Partial<AreaInput>) =>
  apiRequest<{ area: AdminArea }>(`/admin/areas/${id}`, { method: "PATCH", body });

export const deleteAdminArea = (id: string) =>
  apiRequest<{ id: string; deleted: true }>(`/admin/areas/${id}`, { method: "DELETE" });

export const listAdminOperators = (query?: {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  sortBy?: "name" | "email" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
}) =>
  apiRequest<Paginated<PublicUser>>("/admin/operators", {
    query: query as Record<string, QueryValue>,
  });

export const getAdminOperator = (id: string) =>
  apiRequest<OperatorDetail>(`/admin/operators/${id}`);

export const createAdminOperator = (body: {
  name: string;
  email: string;
  phone: string;
  temporaryPassword: string;
}) => apiRequest<{ operator: PublicUser }>("/admin/operators", { method: "POST", body });

export const updateAdminOperator = (
  id: string,
  body: { name?: string; phone?: string; isActive?: boolean },
) => apiRequest<{ operator: PublicUser }>(`/admin/operators/${id}`, { method: "PATCH", body });

export const deleteAdminOperator = (id: string) =>
  apiRequest<{ id: string; deleted: true }>(`/admin/operators/${id}`, { method: "DELETE" });

export const listAdminRequests = (query?: RequestListQuery) =>
  apiRequest<Paginated<RequestListItem>>("/admin/requests", { query: query as Record<string, QueryValue> });

export const getAdminRequest = (id: string) =>
  apiRequest<{ request: RequestDetail }>(`/admin/requests/${id}`);

export const approveAdminRequest = (id: string, operatorId: string) =>
  apiRequest<{ request: RequestDetail }>(`/admin/requests/${id}/approve`, {
    method: "PATCH",
    body: { operatorId },
  });

export const rejectAdminRequest = (id: string, reason: string) =>
  apiRequest<{ request: RequestDetail }>(`/admin/requests/${id}/reject`, {
    method: "PATCH",
    body: { reason },
  });

export const reassignAdminRequest = (id: string, operatorId: string) =>
  apiRequest<{ request: RequestDetail }>(`/admin/requests/${id}/reassign`, {
    method: "PATCH",
    body: { operatorId },
  });

export const cancelAdminRequest = (id: string, reason?: string) =>
  apiRequest<{ request: RequestDetail }>(`/admin/requests/${id}/cancel`, {
    method: "PATCH",
    body: reason ? { reason } : {},
  });

export const deleteAdminRequest = (id: string) =>
  apiRequest<{ id: string; deleted: true }>(`/admin/requests/${id}`, { method: "DELETE" });

/* ------------------------------ Type helpers ----------------------------- */

export type { UserSummary };
