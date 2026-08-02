export interface Property {
  id: string;
  ownerId: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerWhatsApp?: string;
  collegeNearby?: string;
  distanceToCollege?: string;
  type?: "hostel" | "pg" | "apartment";
  inTime?: string;
  rules?: string;
  title: string;
  description: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  rent: number;
  deposit: number;
  available: boolean;
  verified?: boolean;
  gender: "boys" | "girls" | "both";
  amenities: string[];
  images: string[];
  rating: number;
  totalReviews: number;
  createdAt: Date;
  updatedAt: Date;
}
