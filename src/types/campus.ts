export type UserRole = "student" | "volunteer" | "admin";

export interface AuthUser {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  usn?: string;
  department?: string;
  college?: string;
}

export interface Registration {
  id: string;
  registrationCode: string;
  confirmationId: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  eventCategory: string;
  name: string;
  usn: string;
  email: string;
  phone: string;
  department: string;
  semester: string;
  college: string;
  year: string;
  eventSpecificAnswer?: string;
  feeAmount: number;
  paymentStatus: "free" | "paid";
  paymentMethod: "Free Entry" | "UPI" | "Card / NetBanking";
  transactionId: string;
  checkedIn: boolean;
  scanCount?: number;
  checkedInAt?: string;
  checkedInBy?: string;
  whatsappUrl?: string;
  registeredAt: string;
}
