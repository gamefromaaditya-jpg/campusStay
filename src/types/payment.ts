export type PaymentMethod = "UPI" | "Card" | "NetBanking" | "Wallet" | "Cash";
export type PaymentTxStatus = "Initiated" | "Success" | "Failed" | "Refunded";

export interface Payment {
  id: string;
  bookingId: string;
  studentId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentTxStatus;
  transactionId?: string;
  createdAt: Date;
}
