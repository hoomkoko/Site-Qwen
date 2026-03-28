export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, parsePagination } from "@/lib/api-utils";
import { log } from "@/lib/logger";

// GET /api/gallery — public list
export async function GET(req: NextRequest) {
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const category = req.nextUrl.searchParams.get("category");

    const where = category ? { category } : {};

    const [images, total] = await Promise.all([
      prisma.galleryImage.findMany({
        where,
        orderBy: { orderIndex: "asc" },
        skip,
        take: limit,
      }),
      prisma.galleryImage.count({ where }),
    ]);

    return successResponse({
      images,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    log("error", "GALLERY_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/gallery — admin: add image
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();

    if (!body.url) return errorResponse("URL is required", 400);

    const image = await prisma.galleryImage.create({
      data: {
        url: body.url,
        alt: body.alt || null,
        category: body.category || null,
        orderIndex: body.orderIndex ?? 0,
        author: body.author || null,
      },
    });

    return successResponse(image, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
