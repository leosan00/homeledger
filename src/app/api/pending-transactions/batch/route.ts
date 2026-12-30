import type { NextRequest } from "next/server";
import { z } from "zod";
import { batchResolvePendingTransactionsUseCase } from "../../../../application/use-cases/BatchResolvePendingTransactionsUseCase";
import {
  confirmPendingTransactionUseCase,
  discardPendingTransactionUseCase,
} from "../../../../application/use-cases/ConfirmPendingTransactionUseCase";
import { errorResponse } from "../../_lib/errorResponse";
import { createRepositories } from "../../_lib/repositories";
import {
  ConfirmBodySchema,
  type ConfirmFields,
  confirmDeps,
  toConfirmFields,
} from "../_lib/confirmBody";

const MAX_ITEMS = 200;

const BodySchema = z
  .object({
    confirm: z.array(ConfirmBodySchema.extend({ id: z.string().min(1) })),
    discard: z.array(z.string().min(1)),
  })
  .refine((body) => body.confirm.length + body.discard.length <= MAX_ITEMS, {
    message: `At most ${MAX_ITEMS} pending transactions per batch`,
  });

type ConfirmItem = ConfirmFields & { id: string };

function invalid(error: unknown, details?: unknown) {
  return Response.json({ error, details }, { status: 400 });
}

export async function POST(request: NextRequest) {
  try {
    const parsed = BodySchema.safeParse(await request.json());
    if (!parsed.success) return invalid("Invalid request body", parsed.error.issues);

    const confirm: ConfirmItem[] = [];
    for (const { id, ...body } of parsed.data.confirm) {
      const fields = toConfirmFields(body);
      if (!fields.value) return invalid(fields.error);
      confirm.push({ id, ...fields.value });
    }

    const repositories = createRepositories();
    const deps = confirmDeps(repositories);
    const results = await batchResolvePendingTransactionsUseCase(
      { confirm, discard: parsed.data.discard },
      {
        confirm: (item) =>
          confirmPendingTransactionUseCase({ ...item, recordId: crypto.randomUUID() }, deps),
        discard: (id) => discardPendingTransactionUseCase(id, repositories.pendingTransaction),
      },
    );
    return Response.json({ results });
  } catch (error) {
    return errorResponse(error);
  }
}
