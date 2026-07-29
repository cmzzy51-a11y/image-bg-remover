export interface ApiError {
  error: string;
  code: string;
  statusCode: number;
}

export interface AuthResponse {
  token: string;
  user: { id: string; email: string };
  credits: number;
}

export interface CreditsResponse {
  balance: number;
  total_used: number;
  total_purchased: number;
}

export interface ProcessOptions {
  size: "preview" | "full" | "auto";
  format: "auto" | "png" | "jpg";
  bgColor?: string;
}

export interface ProcessResult {
  image: ArrayBuffer;
  contentType: string;
  duration: number;
}

export interface PayPalOrderResponse {
  orderID: string;
}

export interface PackageInfo {
  name: string;
  credits: number;
  amount: number;
  label: string;
}

export const CREDIT_PACKAGES: PackageInfo[] = [
  { name: "Starter", credits: 10, amount: 5, label: "$5 / 10 credits" },
  { name: "Value", credits: 25, amount: 10, label: "$10 / 25 credits" },
  { name: "Pro", credits: 60, amount: 20, label: "$20 / 60 credits" },
];
