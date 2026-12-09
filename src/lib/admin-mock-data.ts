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
  expiryReminderSentFor?: string;
  passcode?: string;
  profileCompleted?: boolean;
  profile?: PgProfileDetails;
}

export const INITIAL_PG_CLIENTS: PgClient[] = [];
