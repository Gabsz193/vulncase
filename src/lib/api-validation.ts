import { NextResponse } from "next/server";
import { z } from "zod";

type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; response: NextResponse };

export function formatValidationError(error: z.ZodError): NextResponse {
  const flattened = z.flattenError(error);
  const firstMessage =
    error.issues[0]?.message ?? "Dados de entrada inválidos";

  return NextResponse.json(
    {
      error: firstMessage,
      fieldErrors: flattened.fieldErrors,
      formErrors: flattened.formErrors,
    },
    { status: 400 },
  );
}

export async function parseJsonBody<T>(
  req: Request,
  schema: z.ZodType<T>,
): Promise<ValidationResult<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Corpo da requisição não é um JSON válido" },
        { status: 400 },
      ),
    };
  }

  const result = schema.safeParse(raw);
  if (!result.success) {
    return {
      success: false,
      response: formatValidationError(result.error),
    };
  }

  return { success: true, data: result.data };
}

export async function parseRouteParams<T>(
  params: Promise<unknown>,
  schema: z.ZodType<T>,
): Promise<ValidationResult<T>> {
  const resolved = await params;
  const result = schema.safeParse(resolved);
  if (!result.success) {
    return {
      success: false,
      response: formatValidationError(result.error),
    };
  }
  return { success: true, data: result.data };
}
