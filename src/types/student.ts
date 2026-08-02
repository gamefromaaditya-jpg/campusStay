export interface Student {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  college: string;
  gender: "male" | "female" | "other";
  profileImage?: string;
  role: "student";
  createdAt: Date;
  updatedAt: Date;
}
