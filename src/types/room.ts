export interface Room {
  id: string;
  propertyId: string;
  roomNumber?: string;
  type: "single" | "double" | "triple" | "quad";
  capacity: number;
  occupied: number;
  rent: number;
  deposit: number;
  sharing?: 1 | 2 | 3 | 4;
  price?: number;
  available: boolean;
  furnished?: boolean;
  wifi?: boolean;
  ac?: boolean;
  attachedBathroom?: boolean;
  balcony?: boolean;
  amenities: string[];
  images: string[];
  createdAt: Date;
  updatedAt: Date;
}
