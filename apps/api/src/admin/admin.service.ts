import { Injectable, NotFoundException } from '@nestjs/common';
import { BannerPlacement, OrderStatus, PaymentStatus } from '@prisma/client';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async getDashboardOverview() {
    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      totalCustomers,
      totalProducts,
      revenueAgg,
      recentOrders,
      lowStockItems,
      ordersForMonthly,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({
        where: { status: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PACKED] } },
      }),
      this.prisma.order.count({
        where: { status: OrderStatus.DELIVERED },
      }),
      this.prisma.user.count(),
      this.prisma.product.count({ where: { isActive: true } }),
      this.prisma.order.aggregate({
        where: {
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
        },
        _sum: { totalPaise: true },
        _count: { id: true },
      }),
      this.prisma.order.findMany({
        take: 10,
        orderBy: { placedAt: 'desc' },
        include: {
          items: { select: { productName: true, quantity: true, size: true, color: true } },
        },
      }),
      this.prisma.inventory.findMany({
        where: { stockQuantity: { lte: 5 } },
        take: 12,
        orderBy: { stockQuantity: 'asc' },
        include: {
          variant: {
            include: { product: { select: { name: true, sku: true } } },
          },
        },
      }),
      this.prisma.order.findMany({
        where: {
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
          placedAt: {
            gte: new Date(new Date().setMonth(new Date().getMonth() - 11)),
          },
        },
        select: { placedAt: true, totalPaise: true },
      }),
    ]);

    const monthlyMap = new Map<string, { month: string; revenuePaise: number; orders: number }>();
    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      monthlyMap.set(key, { month: label, revenuePaise: 0, orders: 0 });
    }

    for (const o of ordersForMonthly) {
      const d = new Date(o.placedAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthlyMap.get(key);
      if (bucket) {
        bucket.revenuePaise += o.totalPaise;
        bucket.orders += 1;
      }
    }

    return {
      kpis: {
        totalRevenuePaise: revenueAgg._sum.totalPaise || 0,
        totalSalesCount: revenueAgg._count.id || 0,
        totalOrders,
        pendingOrders,
        completedOrders,
        totalCustomers,
        totalProducts,
        lowStockCount: lowStockItems.length,
      },
      monthlyRevenue: Array.from(monthlyMap.values()),
      recentOrders,
      lowStockAlerts: lowStockItems,
    };
  }

  async listCustomers(search?: string) {
    const users = await this.prisma.user.findMany({
      where: search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        addresses: true,
        orders: {
          orderBy: { placedAt: 'desc' },
          include: { items: true },
        },
      },
    });

    return users.map((u) => {
      const validOrders = u.orders.filter((o) => o.status !== OrderStatus.CANCELLED);
      const totalSpentPaise = validOrders.reduce((s, o) => s + o.totalPaise, 0);
      return {
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
        addresses: u.addresses,
        orderCount: u.orders.length,
        totalSpentPaise,
        orders: u.orders,
      };
    });
  }

  async getCustomerById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        addresses: true,
        orders: {
          orderBy: { placedAt: 'desc' },
          include: { items: true, payments: true },
        },
      },
    });
    if (!user) throw new NotFoundException('Customer not found');
    return user;
  }

  async getReports(period: 'daily' | 'weekly' | 'monthly' | 'yearly' = 'monthly') {
    const now = new Date();
    const start = new Date(now);
    if (period === 'daily') start.setDate(now.getDate() - 1);
    else if (period === 'weekly') start.setDate(now.getDate() - 7);
    else if (period === 'monthly') start.setMonth(now.getMonth() - 1);
    else start.setFullYear(now.getFullYear() - 1);

    const [orders, topProducts, topCustomers] = await Promise.all([
      this.prisma.order.findMany({
        where: {
          placedAt: { gte: start },
          status: { not: OrderStatus.CANCELLED },
        },
        orderBy: { placedAt: 'desc' },
        include: { items: true },
      }),
      this.prisma.product.findMany({
        orderBy: { soldCount: 'desc' },
        take: 20,
        include: { category: { select: { name: true } } },
      }),
      this.listCustomers(),
    ]);

    const totalRevenuePaise = orders.reduce((s, o) => s + o.totalPaise, 0);
    const paidOrders = orders.filter((o) => o.paymentStatus === PaymentStatus.PAID).length;
    const codOrders = orders.filter((o) => o.paymentMethod === 'COD').length;

    return {
      period,
      summary: {
        ordersCount: orders.length,
        totalRevenuePaise,
        averageOrderValuePaise:
          orders.length > 0 ? Math.round(totalRevenuePaise / orders.length) : 0,
        paidOrders,
        codOrders,
      },
      orders,
      productPerformance: topProducts.map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category.name,
        sellingPricePaise: p.sellingPricePaise,
        soldCount: p.soldCount,
        estimatedRevenuePaise: p.soldCount * p.sellingPricePaise,
        ratingAvg: p.ratingAvg,
      })),
      customerPerformance: topCustomers
        .sort((a, b) => b.totalSpentPaise - a.totalSpentPaise)
        .slice(0, 25),
    };
  }

  async exportReport(
    format: 'csv' | 'xlsx',
    type: 'sales' | 'products' | 'customers',
    period: 'daily' | 'weekly' | 'monthly' | 'yearly' = 'monthly',
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    const report = await this.getReports(period);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`UNRULED ${type.toUpperCase()}`);

    if (type === 'sales') {
      sheet.columns = [
        { header: 'Order Number', key: 'orderNumber', width: 22 },
        { header: 'Date', key: 'date', width: 20 },
        { header: 'Customer', key: 'customer', width: 24 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'Payment Method', key: 'paymentMethod', width: 16 },
        { header: 'Payment Status', key: 'paymentStatus', width: 16 },
        { header: 'Order Status', key: 'status', width: 16 },
        { header: 'Total (INR)', key: 'totalInr', width: 14 },
      ];
      for (const o of report.orders) {
        sheet.addRow({
          orderNumber: o.orderNumber,
          date: new Date(o.placedAt).toISOString(),
          customer: o.customerName,
          phone: o.customerPhone,
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          status: o.status,
          totalInr: (o.totalPaise / 100).toFixed(2),
        });
      }
    } else if (type === 'products') {
      sheet.columns = [
        { header: 'SKU', key: 'sku', width: 16 },
        { header: 'Product Name', key: 'name', width: 32 },
        { header: 'Category', key: 'category', width: 22 },
        { header: 'Price (INR)', key: 'priceInr', width: 14 },
        { header: 'Units Sold', key: 'soldCount', width: 14 },
        { header: 'Revenue (INR)', key: 'revenueInr', width: 16 },
      ];
      for (const p of report.productPerformance) {
        sheet.addRow({
          sku: p.sku,
          name: p.name,
          category: p.category,
          priceInr: (p.sellingPricePaise / 100).toFixed(2),
          soldCount: p.soldCount,
          revenueInr: (p.estimatedRevenuePaise / 100).toFixed(2),
        });
      }
    } else {
      sheet.columns = [
        { header: 'Customer Name', key: 'fullName', width: 24 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'Orders', key: 'orderCount', width: 12 },
        { header: 'Total Spent (INR)', key: 'totalInr', width: 18 },
      ];
      for (const c of report.customerPerformance) {
        sheet.addRow({
          fullName: c.fullName,
          email: c.email || '-',
          phone: c.phone || '-',
          orderCount: c.orderCount,
          totalInr: (c.totalSpentPaise / 100).toFixed(2),
        });
      }
    }

    if (format === 'csv') {
      const csvBuf = await workbook.csv.writeBuffer();
      return {
        buffer: Buffer.from(csvBuf),
        mimeType: 'text/csv; charset=utf-8',
        filename: `unruled-${type}-${period}.csv`,
      };
    }

    const xlsxBuf = await workbook.xlsx.writeBuffer();
    return {
      buffer: Buffer.from(xlsxBuf),
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `unruled-${type}-${period}.xlsx`,
    };
  }

  // --- BANNERS & HOMEPAGE SECTIONS ---

  async listBanners() {
    return this.prisma.banner.findMany({
      orderBy: [{ placement: 'asc' }, { sortOrder: 'asc' }],
    });
  }

  async createBanner(data: {
    title: string;
    subtitle?: string;
    badgeText?: string;
    ctaText?: string;
    ctaLink?: string;
    imageUrl: string;
    bgGradient?: string;
    placement?: BannerPlacement;
    sortOrder?: number;
    isActive?: boolean;
  }) {
    const created = await this.prisma.banner.create({ data });
    await this.redis.delByPrefix('home:');
    return created;
  }

  async updateBanner(id: string, data: Partial<{
    title: string;
    subtitle: string;
    badgeText: string;
    ctaText: string;
    ctaLink: string;
    imageUrl: string;
    bgGradient: string;
    placement: BannerPlacement;
    sortOrder: number;
    isActive: boolean;
  }>) {
    const updated = await this.prisma.banner.update({ where: { id }, data });
    await this.redis.delByPrefix('home:');
    return updated;
  }

  async deleteBanner(id: string) {
    await this.prisma.banner.delete({ where: { id } });
    await this.redis.delByPrefix('home:');
    return { deleted: true };
  }

  async listHomeSections() {
    return this.prisma.homeSection.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async updateHomeSection(
    id: string,
    data: { title?: string; subtitle?: string; isVisible?: boolean; sortOrder?: number },
  ) {
    const updated = await this.prisma.homeSection.update({ where: { id }, data });
    await this.redis.delByPrefix('home:');
    return updated;
  }

  async listAuditLogs(limit = 100) {
    return this.prisma.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
  }
}
