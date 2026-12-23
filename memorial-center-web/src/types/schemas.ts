import { z } from 'zod'

export const USER_ROLES = [
  'Admin',
  'Manager',
  'Sales Agent',
  'Cashier',
  'Customer',
] as const

export const UserRoleSchema = z.enum(USER_ROLES)
export type UserRole = z.infer<typeof UserRoleSchema>

export const UserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.email(),
  role: UserRoleSchema,
})
export type User = z.infer<typeof UserSchema>

export const LOT_STATUSES = [
  'Available',
  'Reserved',
  'Sold',
  'Occupied',
  'Maintenance',
  'Not for Sale',
] as const

export const LotStatusSchema = z.enum(LOT_STATUSES)
export type LotStatus = z.infer<typeof LotStatusSchema>

export const LOT_TYPES = [
  'Lawn Lot',
  'Garden Lot',
  'Family Estate',
  'Columbarium Niche',
] as const

export const LotTypeSchema = z.enum(LOT_TYPES)
export type LotType = z.infer<typeof LotTypeSchema>

export const LOT_TIERS = ['Regular', 'Premium', 'Special Premium'] as const
export const LotTierSchema = z.enum(LOT_TIERS)
export type LotTier = z.infer<typeof LotTierSchema>

export const SECTION_CATEGORIES = ['Lawn', 'Family Estate'] as const
export const SectionCategorySchema = z.enum(SECTION_CATEGORIES)
export type SectionCategory = z.infer<typeof SectionCategorySchema>

/**
 * [y, x] coordinate pair in Leaflet CRS.Simple 1000x800 space (y: 0..800, x: 0..1000).
 */
export const CoordinatePairSchema = z.tuple([z.number(), z.number()])
export type CoordinatePair = z.infer<typeof CoordinatePairSchema>

export const SectionNeighborSchema = z.object({
  label: z.string().min(1),
  targetSectionId: z.string().min(1),
  position: CoordinatePairSchema,
})
export type SectionNeighbor = z.infer<typeof SectionNeighborSchema>

export const ParkSectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  pageRef: z.string().min(1),
  category: SectionCategorySchema,
  isDigitized: z.boolean(),
  overviewPolygonCoords: z.array(CoordinatePairSchema).min(3),
  labelPosition: CoordinatePairSchema,
  blueprintImageUrl: z.string().optional(),
  bounds: z.tuple([CoordinatePairSchema, CoordinatePairSchema]),
  neighbors: z.array(SectionNeighborSchema),
})
export type ParkSection = z.infer<typeof ParkSectionSchema>

export const LotSlotOverrideSchema = z.object({
  tier: LotTierSchema.optional(),
  hasTree: z.boolean().optional(),
  status: LotStatusSchema.optional(),
  price: z.number().nonnegative().optional(),
  notes: z.string().optional(),
})
export type LotSlotOverride = z.infer<typeof LotSlotOverrideSchema>

export const LotBlockSchema = z.object({
  id: z.string().min(1),
  sectionId: z.string().min(1),
  blockCode: z.string().min(1),
  gridRows: z.number().int().positive(),
  gridCols: z.number().int().positive(),
  cornerCoords: z.tuple([
    CoordinatePairSchema,
    CoordinatePairSchema,
    CoordinatePairSchema,
    CoordinatePairSchema,
  ]),
  activeSlots: z.array(z.string().min(1)).min(1),
  defaultType: LotTypeSchema,
  defaultTier: LotTierSchema,
  defaultPrice: z.number().nonnegative(),
  dimensions: z.string().min(1),
  slotOverrides: z.record(z.string(), LotSlotOverrideSchema).optional(),
})
export type LotBlock = z.infer<typeof LotBlockSchema>

export const LotSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  sectionId: z.string().min(1),
  section: z.string().min(1),
  block: z.string().min(1),
  blockCode: z.string().min(1),
  slotLetter: z.string().min(1),
  type: LotTypeSchema,
  tier: LotTierSchema,
  hasTree: z.boolean(),
  status: LotStatusSchema,
  price: z.number().nonnegative(),
  dimensions: z.string().min(1),
  polygonCoords: z.array(CoordinatePairSchema).min(3),
  notes: z.string().optional(),
})
export type Lot = z.infer<typeof LotSchema>

export const DeceasedRecordSchema = z.object({
  id: z.string().min(1),
  fullName: z.string().min(1),
  birthDate: z.string().min(1),
  deathDate: z.string().min(1),
  intermentDate: z.string().min(1),
  lotId: z.string().min(1),
  section: z.string().min(1),
  lotCode: z.string().min(1),
})
export type DeceasedRecord = z.infer<typeof DeceasedRecordSchema>

export const INQUIRY_STATUSES = [
  'Pending',
  'Approved - Awaiting Payment',
  'Completed',
  'Released',
] as const

export const InquiryStatusSchema = z.enum(INQUIRY_STATUSES)
export type InquiryStatus = z.infer<typeof InquiryStatusSchema>

export const INQUIRY_TYPES = ['Inquiry', 'Hold Request'] as const

export const InquiryTypeSchema = z.enum(INQUIRY_TYPES)
export type InquiryType = z.infer<typeof InquiryTypeSchema>

export const InquirySchema = z.object({
  id: z.string().min(1),
  lotId: z.string().min(1),
  lotCode: z.string().min(1),
  customerName: z.string().min(1),
  customerEmail: z.email(),
  customerPhone: z.string().min(1),
  type: InquiryTypeSchema,
  status: InquiryStatusSchema,
  notes: z.string(),
  createdAt: z.string().min(1),
  /** When it was released (by staff, or by the customer cancelling), ISO timestamp. */
  releasedAt: z.string().optional(),
})
export type Inquiry = z.infer<typeof InquirySchema>

export const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Check'] as const

export const PaymentMethodSchema = z.enum(PAYMENT_METHODS)
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>

export const PaymentRecordSchema = z.object({
  id: z.string().min(1),
  inquiryId: z.string().min(1),
  lotId: z.string().min(1),
  lotCode: z.string().min(1),
  amount: z.number().positive(),
  method: PaymentMethodSchema,
  receiptNumber: z.string().min(1),
  recordedBy: z.string().min(1),
  createdAt: z.string().min(1),
  /** Payer shown on the receipt. Optional so older records without it stay valid. */
  customerName: z.string().min(1).optional(),
  /** What the receipt is for, e.g. "Full payment", "Down payment", "Installment 7". */
  purpose: z.string().min(1).optional(),
})
export type PaymentRecord = z.infer<typeof PaymentRecordSchema>

/**
 * One entry in the security & admin audit log (mock of GET /audit-events).
 * Receipts are not stored here; the dashboard merges them in from payments.
 */
export const AuditEventSchema = z.object({
  id: z.string().min(1),
  at: z.string().min(1),
  kind: z.enum(['security', 'admin']),
  /** e.g. "Account locked", "Staff invited". */
  action: z.string().min(1),
  /** Who did it, or whose account it concerns for automatic security events. */
  actor: z.string().min(1),
  detail: z.string(),
  /** Email of the account the event concerns, when there is one. */
  subject: z.string().optional(),
})

export type AuditEvent = z.infer<typeof AuditEventSchema>

/** One installment plan as the cashier sees it (mock of GET /installment-accounts). */
export const InstallmentAccountSchema = z.object({
  lotId: z.string().min(1),
  lotCode: z.string().min(1),
  customerName: z.string().min(1),
  monthlyAmount: z.number().positive(),
  termMonths: z.number().int().positive(),
  paidCount: z.number().int().nonnegative(),
  overdueCount: z.number().int().nonnegative(),
  overdueAmount: z.number().nonnegative(),
  daysOverdue: z.number().int().nonnegative(),
  /** First unpaid due date, YYYY-MM-DD. */
  nextDueDate: z.string().min(1),
})

export type InstallmentAccount = z.infer<typeof InstallmentAccountSchema>

export const ServicePackageSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  price: z.number().nonnegative(),
  description: z.string().min(1),
  inclusions: z.array(z.string().min(1)).min(1),
})
export type ServicePackage = z.infer<typeof ServicePackageSchema>

export const CreateInquirySchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your full name.'),
  customerEmail: z.email('Please enter a valid email address.'),
  customerPhone: z.string().trim().min(7, 'Please enter a valid phone number.'),
  type: InquiryTypeSchema,
  notes: z.string().max(500, 'Notes must be 500 characters or fewer.').optional(),
})
export const CustomerInquiryFormSchema = CreateInquirySchema
export type CustomerInquiryFormValues = z.infer<typeof CustomerInquiryFormSchema>

export const StaffLotEditSchema = z.object({
  status: LotStatusSchema,
  price: z
    .number({ error: 'Please enter a valid price.' })
    .positive('Price must be greater than zero.'),
  notes: z.string().max(500, 'Notes must be 500 characters or fewer.').optional(),
})
export type StaffLotEditValues = z.infer<typeof StaffLotEditSchema>

export const RecordPaymentFormSchema = z.object({
  amount: z
    .number({ error: 'Please enter a valid payment amount.' })
    .positive('Amount must be greater than zero.'),
  method: PaymentMethodSchema,
  receiptNumber: z.string().trim().min(3, 'Receipt number is required.'),
})
export type RecordPaymentFormValues = z.infer<typeof RecordPaymentFormSchema>

export const LotRegistryEditSchema = z.object({
  status: LotStatusSchema,
  type: LotTypeSchema,
  price: z
    .number({ error: 'Please enter a valid price.' })
    .positive('Price must be greater than zero.'),
  dimensions: z.string().trim().min(2, 'Dimensions are required.'),
  notes: z.string().max(500, 'Notes must be 500 characters or fewer.').optional(),
})
export type LotRegistryEditValues = z.infer<typeof LotRegistryEditSchema>

export const DeceasedFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  birthDate: z.string().min(1, 'Birth date is required.'),
  deathDate: z.string().min(1, 'Death date is required.'),
  intermentDate: z.string().min(1, 'Interment date is required.'),
  lotId: z.string().min(1, 'Please select a lot.'),
})
export type DeceasedFormValues = z.infer<typeof DeceasedFormSchema>

export const SignInSchema = z.object({
  email: z.email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
  keepSignedIn: z.boolean().optional(),
})
export type SignInFormValues = z.infer<typeof SignInSchema>

export const ForgotPasswordSchema = z.object({
  email: z.email('Please enter a valid email address.'),
})
export type ForgotPasswordFormValues = z.infer<typeof ForgotPasswordSchema>

export const ResetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/\d/, 'Password must include at least one number.'),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
export type ResetPasswordFormValues = z.infer<typeof ResetPasswordSchema>

export const INSTALLMENT_STATUSES = ['Paid', 'Due', 'Upcoming', 'Overdue'] as const
export const InstallmentStatusSchema = z.enum(INSTALLMENT_STATUSES)
export type InstallmentStatus = z.infer<typeof InstallmentStatusSchema>

export const InstallmentSchema = z.object({
  number: z.number().int().positive(),
  dueDate: z.string().min(1),
  amount: z.number().positive(),
  status: InstallmentStatusSchema,
  receiptNumber: z.string().optional(),
  method: PaymentMethodSchema.optional(),
  paidAt: z.string().optional(),
})
export type Installment = z.infer<typeof InstallmentSchema>

export const InstallmentPlanSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  lotId: z.string().min(1),
  lotCode: z.string().min(1),
  sectionId: z.string().min(1),
  sectionName: z.string().min(1),
  blockCode: z.string().min(1),
  lotType: LotTypeSchema,
  totalPrice: z.number().nonnegative(),
  downPayment: z.number().nonnegative(),
  monthlyAmount: z.number().positive(),
  termMonths: z.number().int().positive(),
  purchasedAt: z.string().min(1),
  installments: z.array(InstallmentSchema),
})
export type InstallmentPlan = z.infer<typeof InstallmentPlanSchema>

export const CustomerOwnedLotSchema = z.object({
  lotId: z.string().min(1),
  lotCode: z.string().min(1),
  sectionId: z.string().min(1),
  sectionName: z.string().min(1),
  blockCode: z.string().min(1),
  lotType: LotTypeSchema,
  tier: LotTierSchema,
  dimensions: z.string().min(1),
  status: LotStatusSchema,
  purchasedAt: z.string().min(1),
  careSummary: z.string().min(1),
  directions: z.string().min(1),
  restingPlace: z
    .object({
      fullName: z.string().min(1),
      birthDate: z.string().min(1),
      deathDate: z.string().min(1),
      intermentDate: z.string().min(1),
    })
    .optional(),
  planId: z.string().optional(),
})
export type CustomerOwnedLot = z.infer<typeof CustomerOwnedLotSchema>

export const CustomerHoldItemSchema = z.object({
  id: z.string().min(1),
  lotId: z.string().min(1),
  lotCode: z.string().min(1),
  sectionId: z.string().min(1),
  sectionName: z.string().min(1),
  type: InquiryTypeSchema,
  status: InquiryStatusSchema,
  price: z.number().nonnegative(),
  downPayment: z.number().nonnegative(),
  submittedAt: z.string().min(1),
  expiresAt: z.string().optional(),
  handledBy: z.string().optional(),
  replyNote: z.string().optional(),
  releaseReason: z.string().optional(),
  /** The day it was released at the park, YYYY-MM-DD. */
  releasedAt: z.string().optional(),
})
export type CustomerHoldItem = z.infer<typeof CustomerHoldItemSchema>

export const CustomerRemindersSchema = z.object({
  smsBeforeDue: z.boolean(),
  emailReceipt: z.boolean(),
  parkNews: z.boolean(),
})
export type CustomerReminders = z.infer<typeof CustomerRemindersSchema>

export const CustomerProfileSchema = z.object({
  userId: z.string().min(1),
  accountNumber: z.string().min(1),
  ownerSince: z.string().min(1),
  fullName: z.string().min(1),
  email: z.email(),
  phone: z.string().min(1),
  address: z.string().min(1),
  passwordUpdatedLabel: z.string().min(1),
  reminders: CustomerRemindersSchema,
})
export type CustomerProfile = z.infer<typeof CustomerProfileSchema>

export const CustomerProfileFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  email: z.email('Please enter a valid email address.'),
  phone: z.string().trim().min(7, 'Please enter a valid mobile number.'),
  address: z.string().trim().min(5, 'Please enter your home address.'),
})
export type CustomerProfileFormValues = z.infer<typeof CustomerProfileFormSchema>

export const ChangePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Please enter your current password.'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/\d/, 'Password must include at least one number.'),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
export type ChangePasswordFormValues = z.infer<typeof ChangePasswordFormSchema>

export type LotPatch = Partial<Omit<Lot, 'id'>>
export type CreateDeceasedInput = Omit<DeceasedRecord, 'id'>
export type DeceasedPatch = Partial<Omit<DeceasedRecord, 'id'>>
export type CreateInquiryInput = Omit<Inquiry, 'id' | 'status' | 'createdAt'>
export type RecordPaymentInput = Omit<PaymentRecord, 'id' | 'createdAt' | 'receiptNumber'> & {
  receiptNumber?: string
}
