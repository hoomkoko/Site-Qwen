export const dynamic = "force-dynamic";
import { requireAdmin, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse, parsePagination } from "@/lib/api-utils";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const action = searchParams.get("action");
    const targetType = searchParams.get("targetType");
    const userId = searchParams.get("userId");

    // Build where clause with optional filters
    const where: Record<string, unknown> = {};
    if (action) where.action = action;
    if (targetType) where.targetType = targetType;
    if (userId) where.userId = userId;

    const cursor = searchParams.get("cursor");
    let paginationArgs: Record<string, unknown>;
    if (cursor) {
      paginationArgs = { take: limit, skip: 1, cursor: { id: cursor } };
    } else {
      paginationArgs = { take: limit, skip };
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        ...paginationArgs,
      }),
      prisma.auditLog.count({ where }),
    ]);

    const hasMore = logs.length === limit;
    const nextCursor = hasMore && logs.length > 0 ? logs[logs.length - 1].id : null;

    return successResponse({
      data: logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        nextCursor,
        hasMore,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }
    return errorResponse("Internal server error", 500);
  }
}
