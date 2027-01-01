import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdjustmentReason, Gender, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

export interface ProductFilterQuery {
  search?: string;
  categorySlug?: string;
  gender?: Gender;
  size?: string;
  color?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
  isNewArrival?: boolean;
  isTrending?: boolean;
  isBestSeller?: boolean;
  isFeatured?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'discount';
  page?: number;
  limit?: number;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async getHomepagePayload() {
    const cacheKey = 'home:payload:v1';
    const cached = await this.redis.getJson(cacheKey);
    if (cached) return cached;

    const productInclude = {
      category: { select: { id: true, name: true, slug: true, gender: true } },
      variants: {
        where: { isActive: true },
        include: { inventory: true },
      },
    };

    const [
      banners,
      sections,
      categories,
      newArrivals,
      trending,
      bestSellers,
      mens,
      womens,
      featured,
      recommended,
    ] = await Promise.all([
      this.prisma.banner.findMany({
        where: { isActive: true },
        orderBy: [{ placement: 'asc' }, { sortOrder: 'asc' }],
      }),
      this.prisma.homeSection.findMany({
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.product.findMany({
        where: { isActive: true, isNewArrival: true },
        include: productInclude,
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      this.prisma.product.findMany({
        where: { isActive: true, isTrending: true },
        include: productInclude,
        orderBy: { soldCount: 'desc' },
        take: 8,
      }),
      this.prisma.product.findMany({
        where: { isActive: true, isBestSeller: true },
        include: productInclude,
        orderBy: { soldCount: 'desc' },
        take: 8,
      }),
      this.prisma.product.findMany({
        where: { isActive: true, gender: Gender.MEN },
        include: productInclude,
        orderBy: { soldCount: 'desc' },
        take: 8,
      }),
      this.prisma.product.findMany({
        where: { isActive: true, gender: Gender.WOMEN },
        include: productInclude,
        orderBy: { soldCount: 'desc' },
        take: 8,
      }),
      this.prisma.product.findMany({
        where: { isActive: true, isFeatured: true },
        include: productInclude,
        orderBy: { updatedAt: 'desc' },
        take: 8,
      }),
      this.prisma.product.findMany({
        where: { isActive: true },
        include: productInclude,
        orderBy: [{ ratingAvg: 'desc' }, { soldCount: 'desc' }],
        take: 8,
      }),
    ]);

    const payload = {
      banners,
      sections,
      categories,
      newArrivals,
      trending,
      bestSellers,
      mens,
      womens,
      featured,
      recommended,
    };

    await this.redis.setJson(cacheKey, payload, 90);
    return payload;
  }

  async findAll(query: ProductFilterQuery, includeInactive = false) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(48, Math.max(1, Number(query.limit || 20)));
    const skip = (page - 1) * limit;

    const cacheKey = `products:list:${JSON.stringify({ ...query, page, limit, includeInactive })}`;
    if (!includeInactive) {
      const cached = await this.redis.getJson(cacheKey);
      if (cached) return cached;
    }

    const where: Prisma.ProductWhereInput = {
      ...(includeInactive ? {} : { isActive: true }),
      ...(query.gender ? { gender: query.gender } : {}),
      ...(query.isNewArrival !== undefined ? { isNewArrival: query.isNewArrival } : {}),
      ...(query.isTrending !== undefined ? { isTrending: query.isTrending } : {}),
      ...(query.isBestSeller !== undefined ? { isBestSeller: query.isBestSeller } : {}),
      ...(query.isFeatured !== undefined ? { isFeatured: query.isFeatured } : {}),
      ...(query.categorySlug
        ? { category: { slug: query.categorySlug } }
        : {}),
      ...(query.minPricePaise !== undefined || query.maxPricePaise !== undefined
        ? {
            sellingPricePaise: {
              ...(query.minPricePaise !== undefined
                ? { gte: Number(query.minPricePaise) }
                : {}),
              ...(query.maxPricePaise !== undefined
                ? { lte: Number(query.maxPricePaise) }
                : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
              { sku: { contains: query.search, mode: 'insensitive' } },
              { tags: { has: query.search.toLowerCase() } },
              { category: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
      ...(query.size || query.color
        ? {
            variants: {
              some: {
                isActive: true,
                ...(query.size ? { size: query.size } : {}),
                ...(query.color
                  ? { color: { contains: query.color, mode: 'insensitive' } }
                  : {}),
              },
            },
          }
        : {}),
    };

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    switch (query.sort) {
      case 'price_asc':
        orderBy = { sellingPricePaise: 'asc' };
        break;
      case 'price_desc':
        orderBy = { sellingPricePaise: 'desc' };
        break;
      case 'best_selling':
        orderBy = { soldCount: 'desc' };
        break;
      case 'discount':
        orderBy = { discountPercent: 'desc' };
        break;
      default:
        orderBy = { createdAt: 'desc' };
    }

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true, gender: true } },
          variants: {
            where: { isActive: true },
            include: { inventory: true },
            orderBy: [{ color: 'asc' }, { size: 'asc' }],
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const result = {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    if (!includeInactive) {
      await this.redis.setJson(cacheKey, result, 90);
    }
    return result;
  }

  async findBySlug(slug: string, userId?: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        variants: {
          where: { isActive: true },
          include: { inventory: true },
          orderBy: [{ color: 'asc' }, { size: 'asc' }],
        },
        reviews: {
          include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found');
    }

    if (userId) {
      await this.prisma.recentlyViewed
        .upsert({
          where: { userId_productId: { userId, productId: product.id } },
          update: { viewedAt: new Date() },
          create: { userId, productId: product.id },
        })
        .catch(() => undefined);
    }

    const related = await this.prisma.product.findMany({
      where: {
        isActive: true,
        id: { not: product.id },
        OR: [{ categoryId: product.categoryId }, { gender: product.gender }],
      },
      include: {
        category: { select: { id: true, name: true, slug: true, gender: true } },
        variants: { where: { isActive: true }, include: { inventory: true } },
      },
      take: 4,
      orderBy: { soldCount: 'desc' },
    });

    return { product, related };
  }

  async getRecentlyViewed(userId: string) {
    const entries = await this.prisma.recentlyViewed.findMany({
      where: { userId },
      orderBy: { viewedAt: 'desc' },
      take: 8,
      include: {
        product: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
            variants: { where: { isActive: true }, include: { inventory: true } },
          },
        },
      },
    });
    return entries.map((e) => e.product).filter((p) => p.isActive);
  }

  async addReview(
    productId: string,
    userId: string,
    data: { rating: number; title?: string; comment: string },
  ) {
    if (data.rating < 1 || data.rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5');
    }

    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundException('Product not found');

    const purchased = await this.prisma.orderItem.findFirst({
      where: {
        productId,
        order: { userId, status: { not: 'CANCELLED' } },
      },
    });

    const review = await this.prisma.review.upsert({
      where: { productId_userId: { productId, userId } },
      update: {
        rating: data.rating,
        title: data.title,
        comment: data.comment,
        isVerifiedPurchase: Boolean(purchased),
      },
      create: {
        productId,
        userId,
        rating: data.rating,
        title: data.title,
        comment: data.comment,
        isVerifiedPurchase: Boolean(purchased),
      },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });

    const stats = await this.prisma.review.aggregate({
      where: { productId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await this.prisma.product.update({
      where: { id: productId },
      data: {
        ratingAvg: Number((stats._avg.rating || 0).toFixed(2)),
        reviewCount: stats._count.rating,
      },
    });

    await this.redis.delByPrefix('products:');
    await this.redis.delByPrefix('home:');
    return review;
  }

  async adminCreateProduct(
    adminId: string,
    data: {
      name: string;
      slug?: string;
      sku: string;
      description: string;
      fabricCare?: string;
      sizeGuideJson?: unknown;
      originalPricePaise: number;
      sellingPricePaise: number;
      images: string[];
      categoryId: string;
      gender: Gender;
      tags?: string[];
      isNewArrival?: boolean;
      isTrending?: boolean;
      isBestSeller?: boolean;
      isFeatured?: boolean;
      isActive?: boolean;
      variants: Array<{
        size: string;
        color: string;
        colorHex?: string;
        sku?: string;
        stockQuantity: number;
        lowStockThreshold?: number;
        priceOverridePaise?: number;
      }>;
    },
  ) {
    const slug = (
      data.slug ||
      data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    ).toLowerCase();

    const existing = await this.prisma.product.findFirst({
      where: { OR: [{ slug }, { sku: data.sku }] },
    });
    if (existing) {
      throw new ConflictException('Product slug or SKU already exists');
    }

    const discountPercent =
      data.originalPricePaise > data.sellingPricePaise
        ? Math.round(
            ((data.originalPricePaise - data.sellingPricePaise) /
              data.originalPricePaise) *
              100,
          )
        : 0;

    const product = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: data.name.trim(),
          slug,
          sku: data.sku.trim().toUpperCase(),
          description: data.description,
          fabricCare: data.fabricCare,
          sizeGuideJson: (data.sizeGuideJson as any) ?? undefined,
          originalPricePaise: data.originalPricePaise,
          sellingPricePaise: data.sellingPricePaise,
          discountPercent,
          images: data.images,
          categoryId: data.categoryId,
          gender: data.gender,
          tags: (data.tags || []).map((t) => t.toLowerCase()),
          isNewArrival: Boolean(data.isNewArrival),
          isTrending: Boolean(data.isTrending),
          isBestSeller: Boolean(data.isBestSeller),
          isFeatured: Boolean(data.isFeatured),
          isActive: data.isActive ?? true,
        },
      });

      for (const v of data.variants) {
        const variantSku =
          v.sku ||
          `${created.sku}-${v.color.slice(0, 3).toUpperCase()}-${v.size.replace(/\s+/g, '')}`;
        await tx.productVariant.create({
          data: {
            productId: created.id,
            sku: variantSku,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex || '#151515',
            priceOverridePaise: v.priceOverridePaise ?? null,
            inventory: {
              create: {
                stockQuantity: Math.max(0, v.stockQuantity),
                lowStockThreshold: v.lowStockThreshold ?? 5,
                adjustments: {
                  create: {
                    adminId,
                    delta: Math.max(0, v.stockQuantity),
                    previousQty: 0,
                    newQty: Math.max(0, v.stockQuantity),
                    reason: AdjustmentReason.INITIAL,
                    note: 'Created via Admin Product Studio',
                  },
                },
              },
            },
          },
        });
      }

      return tx.product.findUnique({
        where: { id: created.id },
        include: {
          category: true,
          variants: { include: { inventory: true } },
        },
      });
    });

    await this.redis.delByPrefix('products:');
    await this.redis.delByPrefix('home:');
    return product;
  }

  async adminUpdateProduct(
    id: string,
    adminId: string,
    data: Partial<{
      name: string;
      description: string;
      fabricCare: string;
      originalPricePaise: number;
      sellingPricePaise: number;
      images: string[];
      categoryId: string;
      gender: Gender;
      tags: string[];
      isNewArrival: boolean;
      isTrending: boolean;
      isBestSeller: boolean;
      isFeatured: boolean;
      isActive: boolean;
      variants: Array<{
        id?: string;
        size: string;
        color: string;
        colorHex?: string;
        stockQuantity: number;
        lowStockThreshold?: number;
      }>;
    }>,
  ) {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      include: { variants: { include: { inventory: true } } },
    });
    if (!existing) throw new NotFoundException('Product not found');

    const orig = data.originalPricePaise ?? existing.originalPricePaise;
    const sell = data.sellingPricePaise ?? existing.sellingPricePaise;
    const discountPercent =
      orig > sell ? Math.round(((orig - sell) / orig) * 100) : 0;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          ...(data.name ? { name: data.name.trim() } : {}),
          ...(data.description ? { description: data.description } : {}),
          ...(data.fabricCare !== undefined ? { fabricCare: data.fabricCare } : {}),
          originalPricePaise: orig,
          sellingPricePaise: sell,
          discountPercent,
          ...(data.images ? { images: data.images } : {}),
          ...(data.categoryId ? { categoryId: data.categoryId } : {}),
          ...(data.gender ? { gender: data.gender } : {}),
          ...(data.tags ? { tags: data.tags.map((t) => t.toLowerCase()) } : {}),
          ...(data.isNewArrival !== undefined ? { isNewArrival: data.isNewArrival } : {}),
          ...(data.isTrending !== undefined ? { isTrending: data.isTrending } : {}),
          ...(data.isBestSeller !== undefined ? { isBestSeller: data.isBestSeller } : {}),
          ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        },
      });

      if (data.variants) {
        for (const v of data.variants) {
          const match = existing.variants.find(
            (ev) => ev.id === v.id || (ev.size === v.size && ev.color === v.color),
          );
          if (match && match.inventory) {
            const prevQty = match.inventory.stockQuantity;
            const nextQty = Math.max(0, v.stockQuantity);
            await tx.productVariant.update({
              where: { id: match.id },
              data: { colorHex: v.colorHex || match.colorHex, isActive: true },
            });
            if (prevQty !== nextQty) {
              await tx.inventory.update({
                where: { id: match.inventory.id },
                data: {
                  stockQuantity: nextQty,
                  lowStockThreshold: v.lowStockThreshold ?? match.inventory.lowStockThreshold,
                },
              });
              await tx.inventoryAdjustment.create({
                data: {
                  inventoryId: match.inventory.id,
                  adminId,
                  delta: nextQty - prevQty,
                  previousQty: prevQty,
                  newQty: nextQty,
                  reason: AdjustmentReason.CORRECTION,
                  note: 'Updated via Admin Product Edit',
                },
              });
            }
          } else {
            const variantSku = `${existing.sku}-${v.color.slice(0, 3).toUpperCase()}-${v.size.replace(/\s+/g, '')}-${Date.now().toString().slice(-3)}`;
            await tx.productVariant.create({
              data: {
                productId: id,
                sku: variantSku,
                size: v.size,
                color: v.color,
                colorHex: v.colorHex || '#151515',
                inventory: {
                  create: {
                    stockQuantity: Math.max(0, v.stockQuantity),
                    lowStockThreshold: v.lowStockThreshold ?? 5,
                    adjustments: {
                      create: {
                        adminId,
                        delta: Math.max(0, v.stockQuantity),
                        previousQty: 0,
                        newQty: Math.max(0, v.stockQuantity),
                        reason: AdjustmentReason.INITIAL,
                        note: 'Added variant in Admin Product Edit',
                      },
                    },
                  },
                },
              },
            });
          }
        }
      }

      return tx.product.findUnique({
        where: { id },
        include: {
          category: true,
          variants: { include: { inventory: true } },
        },
      });
    });

    await this.redis.delByPrefix('products:');
    await this.redis.delByPrefix('home:');
    return updated;
  }

  async adminDeleteProduct(id: string) {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!existing) throw new NotFoundException('Product not found');

    if (existing._count.orderItems > 0) {
      await this.prisma.product.update({
        where: { id },
        data: { isActive: false },
      });
    } else {
      await this.prisma.product.delete({ where: { id } });
    }

    await this.redis.delByPrefix('products:');
    await this.redis.delByPrefix('home:');
    return { deleted: true };
  }
}
