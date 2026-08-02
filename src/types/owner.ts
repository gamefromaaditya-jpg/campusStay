export interface Owner {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  verified: boolean;
  role: "owner";
  profileImage?: string;
  createdAt: Date;
  updatedAt: Date;
}
