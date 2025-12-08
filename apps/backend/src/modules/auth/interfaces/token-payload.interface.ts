export interface TokenPayload {
  sub: string; // User ID
  tenantId: string;
  email: string;
  roles: Array<{
    id: string;
    name: string;
  }>;
}
