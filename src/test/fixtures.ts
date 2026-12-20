import type {
  AdminCategory,
  AiChatResult,
  CustomerDashboard,
  NotificationItem,
  PaginationMeta,
  Payment,
  PaymentDetail,
  PublicArea,
  PublicCategory,
  PublicUser,
  RecyclingCenter,
  RecyclingRecord,
  RequestDetail,
  RequestItem,
  RequestListRecycling,
  Role,
  UploadedAsset,
} from "@/types/api";

export const ISO = "2026-01-15T10:30:00.000Z";

export function makeMeta(overrides: Partial<PaginationMeta> = {}): PaginationMeta {
  const total = overrides.total ?? 1;
  const limit = overrides.limit ?? 10;
  const totalPages = overrides.totalPages ?? Math.max(1, Math.ceil(total / limit));
  return {
    page: 1,
    limit,
    total,
    totalPages,
    hasNextPage: false,
    hasPreviousPage: false,
    ...overrides,
  };
}

export function makeUser(overrides: Partial<PublicUser> = {}): PublicUser {
  return {
    id: "user-1",
    name: "Ayesha Rahman",
    email: "ayesha@example.com",
    phone: "01712345678",
    role: "CUSTOMER",
    isActive: true,
    mustChangePassword: false,
    image: null,
    ...overrides,
  };
}

export function makeRoleUser(role: Role, overrides: Partial<PublicUser> = {}): PublicUser {
  const base = makeUser();
  if (role === "OPERATOR") {
    return { ...base, id: "operator-1", name: "Karim Hossain", email: "karim@loopwise.test", role, ...overrides };
  }
  if (role === "ADMIN") {
    return { ...base, id: "admin-1", name: "Nadia Islam", email: "admin@loopwise.test", role, ...overrides };
  }
  return { ...base, role, ...overrides };
}

export function makeRequestItem(overrides: Partial<RequestItem> = {}): RequestItem {
  return {
    categoryId: "cat-plastic",
    categoryName: "Plastic bottles",
    categoryNameSnapshot: "Plastic bottles",
    estimatedWeight: 2000,
    actualWeight: null,
    savedUnitPrice: 2000,
    estimatedLineFee: 4000,
    actualLineFee: null,
    description: "Clean PET bottles, caps removed",
    wasteImageUrl: null,
    ...overrides,
  };
}

export function makeRecyclingRecord(overrides: Partial<RecyclingRecord> = {}): RecyclingRecord {
  return {
    id: "rec-1",
    categoryId: "cat-plastic",
    categoryName: "Plastic bottles",
    actualWeight: 2100,
    recyclableWeight: 1900,
    nonRecyclableWeight: 200,
    recyclingCenter: { id: "center-1", name: "Mirpur Recycling Hub", location: "Mirpur, Dhaka" },
    processingNotes: "Caps and labels removed",
    processingStatus: "PROCESSED",
    processedAt: ISO,
    ...overrides,
  };
}

export function makeRequestDetail(overrides: Partial<RequestDetail> = {}): RequestDetail {
  const items = overrides.items ?? [
    makeRequestItem(),
    makeRequestItem({
      categoryId: "cat-paper",
      categoryName: "Paper & cardboard",
      categoryNameSnapshot: "Paper & cardboard",
      estimatedWeight: 1000,
      savedUnitPrice: 500,
      estimatedLineFee: 500,
      description: "Dry cardboard boxes",
    }),
  ];
  const records = overrides.recycling?.records ?? [];
  const processed = records.filter((record) => record.processingStatus === "PROCESSED").length;
  return {
    id: "req-1",
    requestNumber: "LW-2026-0001",
    customerId: "user-1",
    assignedOperatorId: null,
    items,
    pickup: {
      address: "House 12, Road 5, Dhanmondi",
      areaId: "area-1",
      city: "Dhaka",
      preferredDate: "2026-02-01T00:00:00.000Z",
      preferredTimeSlot: "MORNING",
      instructions: "Call before arriving",
      confirmedDate: null,
      confirmedTimeSlot: null,
    },
    estimatedFee: 4500,
    finalFee: null,
    status: "REQUESTED",
    paymentStatus: "UNPAID",
    rejectionReason: null,
    collectionNotes: null,
    collectionProofUrl: null,
    collectionDate: null,
    createdAt: ISO,
    updatedAt: ISO,
    timeline: [
      {
        status: "REQUESTED",
        at: ISO,
        actorId: "user-1",
        actorRole: "CUSTOMER",
        note: "Request submitted",
      },
    ],
    customer: { id: "user-1", name: "Ayesha Rahman", phone: "01712345678", email: "ayesha@example.com" },
    assignedOperator: null,
    ...overrides,
    recycling: {
      records,
      summary: overrides.recycling?.summary ?? {
        totalCategories: items.length,
        recordedCategories: records.length,
        processedCategories: processed,
        allProcessed: records.length === items.length && processed === items.length,
        totalRecyclableWeight: records.reduce((sum, r) => sum + r.recyclableWeight, 0),
        totalNonRecyclableWeight: records.reduce((sum, r) => sum + r.nonRecyclableWeight, 0),
      },
    },
  };
}

export function makeRequestListItem(overrides: Partial<RequestListRecycling> = {}): RequestListRecycling {
  const base = makeRequestDetail();
  return {
    id: base.id,
    requestNumber: base.requestNumber,
    customerId: base.customerId,
    assignedOperatorId: base.assignedOperatorId,
    items: base.items,
    pickup: base.pickup,
    estimatedFee: base.estimatedFee,
    finalFee: base.finalFee,
    status: base.status,
    paymentStatus: base.paymentStatus,
    rejectionReason: base.rejectionReason,
    collectionNotes: base.collectionNotes,
    collectionProofUrl: base.collectionProofUrl,
    collectionDate: base.collectionDate,
    createdAt: base.createdAt,
    updatedAt: base.updatedAt,
    customer: base.customer,
    assignedOperator: base.assignedOperator,
    recycling: {
      categoriesRequested: 2,
      recordedCategories: 0,
      processedCategories: 0,
      pendingCategories: 0,
      allProcessed: false,
    },
    ...overrides,
  };
}

export function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: "pay-1",
    requestId: "req-1",
    requestNumber: "LW-2026-0001",
    transactionId: "TXN-ABC-123",
    gatewayName: "SSLCommerz",
    amount: 4500,
    currency: "BDT",
    method: "bKash",
    status: "PAID",
    paidAt: ISO,
    createdAt: ISO,
    updatedAt: ISO,
    ...overrides,
  };
}

export function makePaymentDetail(overrides: Partial<PaymentDetail> = {}): PaymentDetail {
  const base: PaymentDetail = {
    ...makePayment(),
    requestNumber: "LW-2026-0001",
    gatewayValidationReference: "VAL-REF-1",
    failureReason: null,
    gatewayPageUrl: null,
    request: {
      id: "req-1",
      requestNumber: "LW-2026-0001",
      status: "PAID",
      paymentStatus: "PAID",
      finalFee: 4500,
    },
  };
  return { ...base, ...overrides } as PaymentDetail;
}

export function makeNotification(overrides: Partial<NotificationItem> = {}): NotificationItem {
  return {
    id: "notif-1",
    recipientId: "user-1",
    type: "REQUEST_APPROVED",
    title: "Request approved",
    message: "Your collection request LW-2026-0001 has been approved and assigned to an operator.",
    requestId: "req-1",
    readAt: null,
    createdAt: ISO,
    updatedAt: ISO,
    ...overrides,
  };
}

export function makePublicCategory(overrides: Partial<PublicCategory> = {}): PublicCategory {
  return {
    id: "cat-plastic",
    name: "Plastic bottles",
    description: "Clean PET bottles accepted for recycling.",
    imageUrl: "/images/sorted-waste-bins.jpg",
    acceptedWasteExamples: ["Water bottles", "Milk jugs"],
    pricePerKg: 2000,
    status: "ACTIVE",
    createdAt: ISO,
    updatedAt: ISO,
    ...overrides,
  };
}

export function makeAdminCategory(overrides: Partial<AdminCategory> = {}): AdminCategory {
  return {
    ...makePublicCategory(),
    normalizedName: "plastic bottles",
    imagePublicId: "loopwise/categories/plastic",
    createdBy: "admin-1",
    ...overrides,
  };
}

export function makePublicArea(overrides: Partial<PublicArea> = {}): PublicArea {
  return {
    id: "area-1",
    areaName: "Dhanmondi",
    cityOrDistrict: "Dhaka",
    description: "Covers Dhanmondi residential roads and nearby streets.",
    status: "ACTIVE",
    createdAt: ISO,
    updatedAt: ISO,
    ...overrides,
  };
}

export function makeRecyclingCenter(overrides: Partial<RecyclingCenter> = {}): RecyclingCenter {
  return {
    id: "center-1",
    name: "Mirpur Recycling Hub",
    location: "Mirpur, Dhaka",
    description: "Plastic and paper processing partner.",
    status: "ACTIVE",
    isDemoData: false,
    ...overrides,
  };
}

export function makeUpload(overrides: Partial<UploadedAsset> = {}): UploadedAsset {
  return {
    id: "upload-1",
    url: "https://res.cloudinary.com/loopwise/image/upload/sample.jpg",
    publicId: "loopwise/uploads/sample",
    purpose: "WASTE_IMAGE",
    mimeType: "image/jpeg",
    bytes: 12345,
    originalName: "sample.jpg",
    requestId: null,
    ...overrides,
  };
}

export function makeCustomerDashboard(overrides: Partial<CustomerDashboard> = {}): CustomerDashboard {
  return {
    totalRequests: 4,
    pendingRequests: 1,
    scheduledPickups: 1,
    completedCollections: 2,
    totalWasteCollectedGrams: 6200,
    totalAmountPaidMinor: 9000,
    recentRequests: [],
    requestStatusOverview: [{ status: "REQUESTED", count: 1 }],
    ...overrides,
  };
}

export function makeAiReply(overrides: Partial<AiChatResult> = {}): AiChatResult {
  return {
    reply: "You can request a pickup from your dashboard after choosing a waste category and service area.",
    model: "gemini-2.0-flash",
    ...overrides,
  };
}
