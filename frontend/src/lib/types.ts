export type Role = "Customer" | "Tailor" | "Admin";

export interface User { _id: string; emailid: string; utype: Role; name: string; status: boolean; dos?: string; lastLogin?: string }

export interface Service { name: string; price: number; days: number }

export interface Tailor {
  _id: string; emailid: string; name: string; contact?: string; city: string; category: string; specialty: string;
  since: string; worktype: string; shopAddress?: string; shopCity?: string; bio?: string; languages: string[];
  services: Service[]; startingPrice: number; homeVisit: boolean; social?: string; profilepic?: string; portfolio: string[];
  kycStatus: "None" | "Pending" | "Verified" | "Rejected"; verified: boolean; rating: number; reviewCount: number;
  ordersCompleted: number; acceptingOrders: boolean; aadharMasked?: string; aadharcard?: string; dob?: string; gender?: string;
  address?: string; createdAt?: string;
}

export type BookingStatus = "Requested" | "Confirmed" | "Stitching" | "Trial" | "Ready" | "Delivered" | "Declined" | "Cancelled";

export interface Booking {
  _id: string; code: string; customerEmail: string; customerName: string; customerPhone?: string; tailor: string;
  tailorEmail: string; tailorName: string; service: string; estimatedPrice: number; quote: number; fabric: string;
  fitting: string; measurements: Record<string, string>; measurementLabel: string; notes: string; preferredDate?: string;
  dueDate?: string; status: BookingStatus; history: { status: BookingStatus; at: string; by: string; note: string }[];
  reviewed: boolean; createdAt: string; updatedAt: string;
}

export interface Review {
  _id: string; tailor: string; customerName: string; customerEmail?: string; service: string; star: number; review: string;
  verifiedOrder: boolean; reply: string; createdAt: string;
}

export interface Measurement { _id: string; label: string; unit: "in" | "cm"; values: Record<string, string>; updatedAt: string }

export interface Summary {
  total: number; active: number; delivered: number; requested: number; byStatus: Record<string, number>;
  lifetimeValue: number; monthValue: number; pipelineValue: number; uniqueClients: number;
  months: { month: string; value: number; orders: number }[];
  upcoming: { _id: string; code: string; service: string; dueDate: string; status: BookingStatus; name: string }[];
}
