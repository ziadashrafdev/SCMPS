import type { Context } from 'hono';
import { z } from 'zod';

export async function parseBody<TSchema extends z.ZodType>(
  c: Context,
  schema: TSchema,
): Promise<z.infer<TSchema>> {
  return schema.parse(await c.req.json());
}

export function parseUuid(value: string): string {
  return z.string().uuid().parse(value);
}
