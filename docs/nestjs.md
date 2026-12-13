# NestJS notes

This app's version of NestJS is likely newer than what you know.
https://docs.nestjs.com/llms.txt indexes its documentation, with a
markdown page per chapter.

## ESM
Nest's packages are ESM only, and this project is ESM too: relative imports
end in `.js`, `__dirname` doesn't exist (use `import.meta.dirname`), and
tests run on Vitest, so mocks are `vi.fn()`, not `jest.fn()`.

## First-party packages
Check them before adding another library or writing your own:
- Database: [`@nestjs/typeorm`](https://docs.nestjs.com/data/typeorm.md)
- Configuration: [`@nestjs/config`](https://docs.nestjs.com/application/configuration.md)
- OpenAPI: [`@nestjs/swagger`](https://docs.nestjs.com/openapi/introduction.md)
- Sign-in: [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication.md).
  Permissions: [`@nestjs/authorization`](https://docs.nestjs.com/security/authorization.md).
  Rate limiting: [`@nestjs/throttler`](https://docs.nestjs.com/security/rate-limiting.md)
- Email: [`@nestjs/mail`](https://docs.nestjs.com/application/mail.md).
  Files: [`@nestjs/storage`](https://docs.nestjs.com/application/file-storage.md)
- Queues: [`@nestjs/bullmq`](https://docs.nestjs.com/application/queues.md).
  Scheduled jobs: [`@nestjs/schedule`](https://docs.nestjs.com/application/task-scheduling.md)

## Validation and serialization
See docs/validation.md. Nest supports Standard Schema libraries such as
Zod (https://docs.nestjs.com/application/validation.md): requests use
`StandardSchemaValidationPipe` and responses use
`StandardSchemaSerializerInterceptor` with `@SerializeOptions({ schema })`,
both from `@nestjs/common`. DTO rules are in docs/conventions.md.

## OpenAPI
Swagger setup is split between `src/common/swagger/` and feature-specific
OpenAPI metadata kept alongside each module. Nest's Swagger integration
converts the request DTO Standard Schemas into OpenAPI schemas. The docs UI
is mounted only when `SWAGGER_ENABLED=true`; keep it disabled in production
unless there is an explicit access-control strategy.