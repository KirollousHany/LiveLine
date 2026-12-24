export type UserRole = 'Admin' | 'Organization';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  role: UserRole;
  displayName: string;
  expiresAtUtc: string;
}

export interface CreateOrganizationRequest {
  name: string;
  email: string;
  password: string;
}

export interface UpdateOrganizationRequest {
  name: string;
  email: string;
  password: string | null;
}

export interface OrganizationSummary {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
  createdAtUtc: string;
}
