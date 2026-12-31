export interface User {
  _id: string;
  email: string;
  plan: 'free' | 'premium';
  role: string;
  isVerified: boolean;
  createdAt: string;
}
