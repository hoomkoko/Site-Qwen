export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, AuthError } from '@/lib/auth';

export async function GET() {
  try {
    const user = await requireAuth();
    const items = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: { tour: { select: { id: true, title: true, slug: true, price: true, mainImage: true, adultPrice: true, adultDiscount: true, childPrice: true, childDiscount: true, infantPrice: true, infantDiscount: true, pricingType: true, durationText: true, currency: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { tourId, adultCount = 1, childCount = 0, date } = body;

    if (!tourId) return NextResponse.json({ error: 'tourId is required' }, { status: 400 });

    const tour = await prisma.tour.findUnique({ where: { id: tourId }, select: { id: true } });
    if (!tour) return NextResponse.json({ error: 'Tour not found' }, { status: 404 });

    const item = await prisma.cartItem.create({
      data: {
        userId: user.id,
        tourId,
        adultCount: Math.max(0, Number(adultCount) || 1),
        childCount: Math.max(0, Number(childCount) || 0),
        date: date || null,
      },
      include: { tour: { select: { id: true, title: true, slug: true, price: true, mainImage: true, adultPrice: true, adultDiscount: true, childPrice: true, childDiscount: true, infantPrice: true, infantDiscount: true, pricingType: true, durationText: true, currency: true } } },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// PUT /api/cart — update cart item quantity
export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { id, adultCount, childCount } = body;

    if (!id) return NextResponse.json({ error: 'Item id is required' }, { status: 400 });

    const item = await prisma.cartItem.findUnique({ where: { id } });
    if (!item || item.userId !== user.id) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const data: Record<string, number> = {};
    if (adultCount !== undefined) data.adultCount = Math.max(0, Number(adultCount) || 0);
    if (childCount !== undefined) data.childCount = Math.max(0, Number(childCount) || 0);

    const updated = await prisma.cartItem.update({
      where: { id },
      data,
      include: { tour: { select: { id: true, title: true, slug: true, price: true, mainImage: true, adultPrice: true, adultDiscount: true, childPrice: true, childDiscount: true, infantPrice: true, infantDiscount: true, pricingType: true, durationText: true, currency: true } } },
    });

    return NextResponse.json({ item: updated });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get('id');
    const clearAll = searchParams.get('all');

    if (clearAll === 'true') {
      await prisma.cartItem.deleteMany({ where: { userId: user.id } });
      return NextResponse.json({ message: 'Cart cleared' });
    }

    if (!itemId) return NextResponse.json({ error: 'Item id required' }, { status: 400 });

    const item = await prisma.cartItem.findUnique({ where: { id: itemId } });
    if (!item || item.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await prisma.cartItem.delete({ where: { id: itemId } });
    return NextResponse.json({ message: 'Removed' });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
