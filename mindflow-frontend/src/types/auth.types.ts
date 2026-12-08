export interface User {
  id: number;
  fullName: string;
  email: string;
  role: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface RegisterRequest extends LoginRequest {
  fullName: string;
}
export interface AuthResponse {
  token: string;
  tokenType: string;
  user: User;
}
