import type { UserAccount, UserRole } from '../types';
import farmerModel from '../assets/images/farmer-role-default.jpg';
import businessModel from '../assets/images/business-role-default.jpg';

export function defaultProfileAvatar(role: UserRole): string | undefined {
  if (role === 'farmer') return farmerModel;
  if (role === 'agricultural_business') return businessModel;
  return undefined;
}

export function profileAvatar(user: UserAccount): string | undefined {
  return user.avatarUrl || user.documents?.avatarData || defaultProfileAvatar(user.role);
}
