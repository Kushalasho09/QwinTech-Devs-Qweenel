export type PlanTier =
  | "Trial"
  | "Starter ₹699"
  | "Pro ₹999"
  | "Multi-PG ₹599/PG"
  | "Starter ₹499"
  | (string & {});
export type SubStatus = "active" | "trial" | "pending" | "paused" | "rejected";

export interface PgProfileDetails {
  pgType: "Boys PG" | "Girls PG" | "Co-Living";
  upiId: string;
  upiQrDataUrl?: string;
  elecRate: number;
  rentDueDay: number;
  guestPlateRate: number;
  dinnerCutoff: string;
  cookPhone: string;
  billMessageTemplate?: string;
  menuMessageTemplate?: string;
  rentReminderEnabled?: boolean;
  lateFeeEnabled?: boolean;
  lateFeePerDay?: number;
  lateFeeGraceDays?: number;
  mealPollsEnabled?: boolean;
  chefAutoSendEnabled?: boolean;
  complaintAlertsEnabled?: boolean;
  expiryReminderEnabled?: boolean;
  ownerSignatureDataUrl?: string;
}

export interface ScheduledPlan {
  planId: string;
  planName: string;
  planLabel: string;
  monthlyFee: number;
  startsAt: string;
  expiresAt: string;
}

export interface PgClient {
  id: string;
  name: string;
  area: string;
  ownerName: string;
  ownerPhone: string;
  beds: number;
  plan: PlanTier;
  monthlyFee: number;
  status: SubStatus;
  botOnline: boolean;
  groupLinked: string;
  joinedAt: string;
  planId?: string;
  planStartedAt?: string;
  planExpiresAt?: string;
  scheduledPlan?: ScheduledPlan;
  expiryReminderSentFor?: string;
  rentReminderSentFor?: string;
  welcomeWaDelivered?: boolean;
  welcomeWaDeliveredAt?: string;
  passcode?: string;
  profileCompleted?: boolean;
  profile?: PgProfileDetails;
}

export const INITIAL_PG_CLIENTS: PgClient[] = [];
