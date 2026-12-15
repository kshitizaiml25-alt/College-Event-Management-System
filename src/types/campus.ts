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
  paymentMethod: "Free Entry" | "UPI" | "NetBanking" | "Debit / Credit Card" | "Card / NetBanking";
  paymentSource?: string;
  transactionId: string;
  checkedIn: boolean;
  scanCount?: number;
  checkedInAt?: string;
  checkedInBy?: string;
  teamName?: string;
  teamMembers?: { name: string; usn: string }[];
  whatsappUrl?: string;
  registeredAt: string;
}

export interface WaitlistEntry {
  id: string;
  eventId: string;
  eventTitle: string;
  name: string;
  usn: string;
  email: string;
  phone: string;
  joinedAt: string;
}

export interface EventFeedback {
  id: string;
  eventId: string;
  eventTitle: string;
  registrationCode: string;
  studentName: string;
  usn: string;
  email: string;
  rating: number;
  comment: string;
  submittedAt: string;
}

export interface VolunteerEngagement {
  email: string;
  firstName: string;
  lastName: string;
  usn?: string;
  department?: string;
  loggedIn: boolean;
  lastLoginAt?: string;
  lastSeenAt?: string;
  lastLogoutAt?: string;
  assignedEventId?: string;
  assignedEventTitle?: string;
  assignedEventDate?: string;
  assignedEventVenue?: string;
  assignedBy?: string;
  assignedAt?: string;
  locked?: boolean;
  lockedBy?: string;
  lastCompletedEventTitle?: string;
}
