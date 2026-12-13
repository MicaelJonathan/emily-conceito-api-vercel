import { MigrationInterface, QueryRunner } from 'typeorm';

export class NameUserUniqueConstraints1797198360031 implements MigrationInterface {
  name = 'NameUserUniqueConstraints1797198360031';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_230b925048540454c8b4c481e1\` ON \`users\``,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`UQ_users_cpf\` ON \`users\` (\`cpf\`)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`UQ_users_email\` ON \`users\` (\`email\`)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX \`UQ_users_email\` ON \`users\``);
    await queryRunner.query(`DROP INDEX \`UQ_users_cpf\` ON \`users\``);
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`IDX_230b925048540454c8b4c481e1\` ON \`users\` (\`cpf\`)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\` (\`email\`)`,
    );
  }
}
