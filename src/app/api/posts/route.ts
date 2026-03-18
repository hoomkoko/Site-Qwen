import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, validateRequired, slugify, parsePagination } from "@/lib/api-utils";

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
  } catch {
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/posts — admin creates post
export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const body = await req.json();

    const missing = validateRequired(body, ["title"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);

    const slug = body.slug || slugify(body.title);

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (existing) return errorResponse("A post with this slug already exists", 409);

    const post = await prisma.post.create({
      data: {
        title: body.title,
        slug,
        content: body.content || null,
        status: body.status || "draft",
        image: body.image || null,
        authorId: user.id,
        date: body.date ? new Date(body.date) : new Date(),
        categories: body.categories || [],
        isCornerstone: body.isCornerstone || false,
        metaDescription: body.metaDescription || null,
        focusKeyphrase: body.focusKeyphrase || null,
        seoScore: body.seoScore || null,
        readability: body.readability || null,
      },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    return successResponse(post, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
