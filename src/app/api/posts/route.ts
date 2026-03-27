export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, validateRequired, slugify, parsePagination, safeJsonParse, validateMaxLength, isValidStatus, handlePrismaUniqueError } from "@/lib/api-utils";
import { log } from "@/lib/logger";

const POST_STATUSES = ["draft", "published"];

// GET /api/posts — public list
export async function GET(req: NextRequest) {
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const category = req.nextUrl.searchParams.get("category");
    const search = req.nextUrl.searchParams.get("search");

    const where: Record<string, unknown> = { status: "published" };
    if (category) where.categories = { has: category };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
      ];
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        include: {
          author: { select: { id: true, name: true, image: true } },
        },
        orderBy: { date: "desc" },
        skip,
        take: limit,
      }),
      prisma.post.count({ where }),
    ]);

    return successResponse({
      posts,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    log("error", "POSTS_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/posts — admin creates post
export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const missing = validateRequired(body, ["title"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);

    const tooLong = validateMaxLength(body, { title: 300, content: 100000, metaDescription: 500 });
    if (tooLong) return errorResponse(`${tooLong} is too long`, 400);

    if (body.status && !isValidStatus(body.status, POST_STATUSES)) {
      return errorResponse("Invalid status. Allowed: draft, published", 400);
    }

    const slug = body.slug ? slugify(body.slug as string) : slugify(body.title as string);

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (existing) return errorResponse("A post with this slug already exists", 409);

    const post = await prisma.post.create({
      data: {
        title: body.title as string,
        slug,
        content: body.content ? (body.content as Prisma.InputJsonValue) : Prisma.DbNull,
        status: (body.status as string) || "draft",
        image: (body.image as string) || null,
        authorId: user.id,
        date: body.date ? new Date(body.date as string) : new Date(),
        categories: (body.categories as string[]) || [],
        isCornerstone: (body.isCornerstone as boolean) || false,
        metaDescription: (body.metaDescription as string) || null,
        focusKeyphrase: (body.focusKeyphrase as string) || null,
        seoScore: (body.seoScore as string) || null,
        readability: (body.readability as string) || null,
      },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    return successResponse(post, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    return errorResponse("Internal server error", 500);
  }
}
