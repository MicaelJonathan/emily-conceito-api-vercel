import type { Request } from 'express';
import type { User } from '../../users/entities/user.entity.js';

export interface AuthenticatedRequest extends Request {
  user: User;
}
