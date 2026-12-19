import { z } from 'zod';

// Messages are for developers (English) and must never include the received
// value, because DATABASE_URL and CLOUDINARY_URL contain secrets.
const requiredOr = (reason: string) => (issue: { input?: unknown }) =>
  issue.input === undefined ? 'is required' : reason;

const portReason = 'must be an integer between 1 and 65535';
const cloudinaryUrlReason =
  'must be a valid URL with the cloudinary protocol (cloudinary://api_key:api_secret@cloud_name)';

export const envSchema = z.object({
  // Environment variables are strings: check presence first, then coerce.
  PORT: z.string({ error: requiredOr(portReason) }).pipe(
    z.coerce
      .number<string>({ error: portReason })
      .int({ error: portReason })
      .min(1, { error: portReason })
      .max(65535, { error: portReason }),
  ),
  DATABASE_URL: z.url({
    protocol: /^mysql$/,
    error: requiredOr('must be a valid URL with the mysql protocol'),
  }),
  // Not z.coerce.boolean(): it would turn the string "false" into true.
  DATABASE_SSL: z
    .enum(['true', 'false'], { error: 'must be "true" or "false"' })
    .default('true')
    .transform((value) => value === 'true'),
  SWAGGER_ENABLED: z
    .enum(['true', 'false'], { error: 'must be "true" or "false"' })
    .default('false')
    .transform((value) => value === 'true'),
  JWT_SECRET: z
    .string({ error: requiredOr('must be at least 32 characters') })
    .min(32, { error: 'must be at least 32 characters' }),
  JWT_EXPIRES_IN: z
    .string({ error: 'must match ^\\d+[smhd]$ (for example 1h)' })
    .regex(/^\d+[smhd]$/, {
      error: 'must match ^\\d+[smhd]$ (for example 1h)',
    })
    .default('1h')
    .transform((value) => value as `${number}${'s' | 'm' | 'h' | 'd'}`),
  CLOUDINARY_URL: z
    .url({
      protocol: /^cloudinary$/,
      error: requiredOr(cloudinaryUrlReason),
    })
    .refine(
      (value) => {
        try {
          const parsed = new URL(value);
          return (
            parsed.username.length > 0 &&
            parsed.password.length > 0 &&
            parsed.hostname.length > 0
          );
        } catch {
          return false;
        }
      },
      { error: cloudinaryUrlReason },
    ),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `- ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid environment variables:\n${lines.join('\n')}`);
  }

  return result.data;
}
