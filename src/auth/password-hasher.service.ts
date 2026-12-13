import { Inject, Injectable, Optional } from '@nestjs/common';
import bcrypt from 'bcryptjs';

export const DEFAULT_BCRYPT_COST = 11;
export const BCRYPT_COST = Symbol('BCRYPT_COST');

@Injectable()
export class PasswordHasherService {
  private readonly cost: number;
  private readonly dummyHash: string;

  constructor(@Optional() @Inject(BCRYPT_COST) cost: number = DEFAULT_BCRYPT_COST) {
    this.cost = cost;
    this.dummyHash = bcrypt.hashSync(
      'emily-conceito-dummy-timing-password',
      this.cost,
    );
  }

  async hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.cost);
  }

  async verify(plain: string, passwordHash: string | null): Promise<boolean> {
    if (passwordHash === null) {
      await bcrypt.compare(plain, this.dummyHash);
      return false;
    }

    return bcrypt.compare(plain, passwordHash);
  }
}
