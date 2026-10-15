import { UserRole } from '../users/user-role.enum';

/** JWT payload'ı / request.user şekli. */
export interface AuthenticatedUser {
  sub: string; // user id
  username: string;
  role: UserRole;
}
