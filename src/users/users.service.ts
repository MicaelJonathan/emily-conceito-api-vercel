import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { User } from './entities/user.entity.js';
import { UserRole } from './user-role.enum.js';

export interface UserConflicts {
  emailExists: boolean;
  cpfExists: boolean;
}

export interface CreateUserInput {
  name: string;
  email: string;
  cpf: string;
  passwordHash: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async findConflicts(email: string, cpf: string): Promise<UserConflicts> {
    const matches = await this.usersRepository.find({
      where: [{ email }, { cpf }],
      select: { id: true, email: true, cpf: true },
    });

    return {
      emailExists: matches.some((user) => user.email === email),
      cpfExists: matches.some((user) => user.cpf === cpf),
    };
  }

  async create(input: CreateUserInput): Promise<User> {
    const user = this.usersRepository.create({
      name: input.name,
      email: input.email,
      cpf: input.cpf,
      passwordHash: input.passwordHash,
      role: UserRole.CUSTOMER,
    });

    return this.usersRepository.save(user);
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ id });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }
}
