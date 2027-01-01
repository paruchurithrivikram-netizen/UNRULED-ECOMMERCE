import {
  PrismaClient,
  Gender,
  AdminRole,
  DiscountType,
  BannerPlacement,
  AdjustmentReason,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PaymentRecordStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const TOPS_SIZE_GUIDE = {
  unit: 'inches',
  note: 'Relaxed streetwear boxy fit. Take your normal size for intended drop-shoulder drape, or size down for a cleaner cut.',
  headers: ['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'],
  rows: [
    ['XS', '42', '27.0', '20.5', '8.5'],
    ['S', '44', '28.0', '21.5', '9.0'],
    ['M', '46', '29.0', '22.5', '9.5'],
    ['L', '48', '30.0', '23.5', '10.0'],
    ['XL', '50', '31.0', '24.5', '10.5'],
  ],
};

const HOODIE_SIZE_GUIDE = {
  unit: 'inches',
  note: '460 GSM heavyweight brushed French terry with double-lined hood.',
  headers: ['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'],
  rows: [
    ['S', '46', '27.5', '23.0', '23.5'],
    ['M', '48', '28.5', '24.0', '24.0'],
    ['L', '50', '29.5', '25.0', '24.5'],
    ['XL', '52', '30.5', '26.0', '25.0'],
  ],
};

const BOTTOMS_SIZE_GUIDE = {
  unit: 'inches',
  note: 'Relaxed architectural leg with adjustable waist drawcord/tabs.',
  headers: ['Size', 'Waist', 'Inseam', 'Outseam', 'Thigh'],
  rows: [
    ['28', '29.0', '30.0', '41.0', '25.5'],
    ['30', '31.0', '30.5', '41.5', '26.5'],
    ['32', '33.0', '31.0', '42.0', '27.5'],
    ['34', '35.0', '31.5', '42.5', '28.5'],
  ],
};

const ACCESSORY_SIZE_GUIDE = {
  unit: 'cm',
  note: 'Adjustable streetwear fit.',
  headers: ['Size', 'Width / Crown', 'Depth / Strap'],
  rows: [['ONE SIZE', '56-61', 'Adjustable']],
};

async function main() {
  console.log('Seeding UNRULED database...');

  // 1. Seed Super Admin (strictly separate Admin table)
  const adminEmail = process.env.ADMIN_SEED_EMAIL || 'admin@unruled.store';
  const adminPassword =
    process.env.ADMIN_SEED_PASSWORD || 'UnruledAdmin!2026';
  const adminHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.admin.upsert({
    where: { email: adminEmail },
    update: { fullName: 'UNRULED Studio Director', role: AdminRole.SUPER_ADMIN },
    create: {
      email: adminEmail,
      passwordHash: adminHash,
      fullName: 'UNRULED Studio Director',
      role: AdminRole.SUPER_ADMIN,
      isActive: true,
    },
  });

  // 2. Seed Sample Customers
  const customerHash = await bcrypt.hash('UnruledUser!2026', 12);
  const koushik = await prisma.user.upsert({
    where: { email: 'koushik@unruled.store' },
    update: {},
    create: {
      email: 'koushik@unruled.store',
      phone: '+919876543210',
      passwordHash: customerHash,
      fullName: 'Koushik Rao',
      emailVerified: true,
      phoneVerified: true,
      addresses: {
        create: [
          {
            label: 'Home',
            fullName: 'Koushik Rao',
            phone: '+919876543210',
            line1: '42 Jubilee Hills Road No. 36',
            line2: 'Near Peddamma Temple',
            city: 'Hyderabad',
            state: 'Telangana',
            postalCode: '500033',
            country: 'India',
            isDefault: true,
          },
        ],
      },
    },
  });

  const aanya = await prisma.user.upsert({
    where: { email: 'aanya@unruled.store' },
    update: {},
    create: {
      email: 'aanya@unruled.store',
      phone: '+919811223344',
      passwordHash: customerHash,
      fullName: 'Aanya Mehta',
      emailVerified: true,
      phoneVerified: true,
      addresses: {
        create: [
          {
            label: 'Studio',
            fullName: 'Aanya Mehta',
            phone: '+919811223344',
            line1: '18 Bandra West, Chapel Road',
            city: 'Mumbai',
            state: 'Maharashtra',
            postalCode: '400050',
            country: 'India',
            isDefault: true,
          },
        ],
      },
    },
  });

  // 3. Seed All 20 Required Categories (Men: 9, Women: 8, Accessories: 3)
  const categoryDefs: Array<{
    name: string;
    slug: string;
    gender: Gender;
    imageUrl: string;
    sortOrder: number;
    description: string;
  }> = [
    // MEN
    {
      name: 'Oversized T-shirts',
      slug: 'men-oversized-t-shirts',
      gender: Gender.MEN,
      imageUrl: '/images/products/oversized-tee-black-front.svg',
      sortOrder: 1,
      description: '280 GSM dropped-shoulder boxy silhouettes.',
    },
    {
      name: 'Regular T-shirts',
      slug: 'men-regular-t-shirts',
      gender: Gender.MEN,
      imageUrl: '/images/products/regular-tee-white-front.svg',
      sortOrder: 2,
      description: '240 GSM combed cotton everyday crewnecks.',
    },
    {
      name: 'Shirts',
      slug: 'men-shirts',
      gender: Gender.MEN,
      imageUrl: '/images/products/overshirt-ivory-front.svg',
      sortOrder: 3,
      description: 'Boxy camp-collar and structured utility overshirts.',
    },
    {
      name: 'Hoodies',
      slug: 'men-hoodies',
      gender: Gender.MEN,
      imageUrl: '/images/products/hoodie-bone-front.svg',
      sortOrder: 4,
      description: '460 GSM heavyweight brushed fleece hoodies.',
    },
    {
      name: 'Sweatshirts',
      slug: 'men-sweatshirts',
      gender: Gender.MEN,
      imageUrl: '/images/products/sweatshirt-charcoal-front.svg',
      sortOrder: 5,
      description: 'Garment-dyed raw hem crewnecks.',
    },
    {
      name: 'Cargo Pants',
      slug: 'men-cargo-pants',
      gender: Gender.MEN,
      imageUrl: '/images/products/cargo-slate-front.svg',
      sortOrder: 6,
      description: '8-pocket articulated tactical ripstop cargos.',
    },
    {
      name: 'Jeans',
      slug: 'men-jeans',
      gender: Gender.MEN,
      imageUrl: '/images/products/denim-washed-front.svg',
      sortOrder: 7,
      description: '14oz raw & vintage-washed baggy Japanese selvedge fits.',
    },
    {
      name: 'Trousers',
      slug: 'men-trousers',
      gender: Gender.MEN,
      imageUrl: '/images/products/trousers-stone-front.svg',
      sortOrder: 8,
      description: 'Pleated wide-leg tailored street trousers.',
    },
    {
      name: 'Shorts',
      slug: 'men-shorts',
      gender: Gender.MEN,
      imageUrl: '/images/products/shorts-black-front.svg',
      sortOrder: 9,
      description: 'Heavyweight sweatshorts & nylon utility shorts.',
    },
    // WOMEN
    {
      name: 'Oversized T-shirts',
      slug: 'women-oversized-t-shirts',
      gender: Gender.WOMEN,
      imageUrl: '/images/products/women-oversized-tee-front.svg',
      sortOrder: 10,
      description: 'Relaxed boxy tees with structured ribbed necklines.',
    },
    {
      name: 'Regular T-shirts',
      slug: 'women-regular-t-shirts',
      gender: Gender.WOMEN,
      imageUrl: '/images/products/women-regular-tee-front.svg',
      sortOrder: 11,
      description: 'Soft-touch fitted & baby-tee essentials.',
    },
    {
      name: 'Tops',
      slug: 'women-tops',
      gender: Gender.WOMEN,
      imageUrl: '/images/products/women-top-white-front.svg',
      sortOrder: 12,
      description: 'Ribbed cropped tanks, corsets & sculptural tops.',
    },
    {
      name: 'Shirts',
      slug: 'women-shirts',
      gender: Gender.WOMEN,
      imageUrl: '/images/products/women-shirt-ivory-front.svg',
      sortOrder: 13,
      description: 'Crisp cropped poplin and boyfriend shirts.',
    },
    {
      name: 'Hoodies',
      slug: 'women-hoodies',
      gender: Gender.WOMEN,
      imageUrl: '/images/products/women-hoodie-orange-front.svg',
      sortOrder: 14,
      description: 'Boxy & cropped heavyweight fleece hoodies.',
    },
    {
      name: 'Jeans',
      slug: 'women-jeans',
      gender: Gender.WOMEN,
      imageUrl: '/images/products/women-jeans-front.svg',
      sortOrder: 15,
      description: 'High-rise wide-leg carpenter & baggy denim.',
    },
    {
      name: 'Trousers',
      slug: 'women-trousers',
      gender: Gender.WOMEN,
      imageUrl: '/images/products/women-trousers-stone-front.svg',
      sortOrder: 16,
      description: 'Fluid draped parachute & tailored street trousers.',
    },
    {
      name: 'Casual Wear',
      slug: 'women-casual-wear',
      gender: Gender.WOMEN,
      imageUrl: '/images/products/women-casual-set-front.svg',
      sortOrder: 17,
      description: 'Matching lounge sets, zip-ups & off-duty uniform.',
    },
    // ACCESSORIES
    {
      name: 'Caps',
      slug: 'accessories-caps',
      gender: Gender.ACCESSORIES,
      imageUrl: '/images/products/cap-black-front.svg',
      sortOrder: 18,
      description: '6-panel structured twill caps & beanies.',
    },
    {
      name: 'Bags',
      slug: 'accessories-bags',
      gender: Gender.ACCESSORIES,
      imageUrl: '/images/products/bag-crossbody-front.svg',
      sortOrder: 19,
      description: 'Technical ripstop crossbodies, slings & totes.',
    },
    {
      name: 'Other accessories',
      slug: 'accessories-other',
      gender: Gender.ACCESSORIES,
      imageUrl: '/images/products/accessory-belt-front.svg',
      sortOrder: 20,
      description: 'Tactical webbing belts, crew socks & hardware.',
    },
  ];

  const categoriesBySlug: Record<string, string> = {};
  for (const cat of categoryDefs) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        gender: cat.gender,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        description: cat.description,
      },
      create: cat,
    });
    categoriesBySlug[cat.slug] = saved.id;
  }

  // 4. Seed Products spanning all categories
  const productSeeds = [
    {
      name: 'NO LIMITS 280GSM Boxy Tee',
      slug: 'no-limits-280gsm-boxy-tee',
      sku: 'UNR-MT-001',
      description:
        'Cut from custom-milled 280 GSM ring-spun cotton jersey with a high-ribbed collar, dropped shoulder seam, and subtle tonal UNRULED monogram embroidery on the chest.',
      fabricCare: '100% Combed Ring-Spun Cotton (280 GSM). Cold wash inside out. Do not tumble dry.',
      sizeGuideJson: TOPS_SIZE_GUIDE,
      originalPricePaise: 249900,
      sellingPricePaise: 179900,
      images: [
        '/images/products/oversized-tee-black-front.svg',
        '/images/products/oversized-tee-black-back.svg',
        '/images/products/oversized-tee-black-detail.svg',
      ],
      categorySlug: 'men-oversized-t-shirts',
      gender: Gender.MEN,
      tags: ['oversized', '280gsm', 'boxy', 'drop-01'],
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Jet Black', hex: '#151515', stockBySize: { S: 18, M: 24, L: 14, XL: 4 } },
        { name: 'Optic White', hex: '#F5F5F5', stockBySize: { S: 12, M: 16, L: 9, XL: 0 } },
      ],
    },
    {
      name: 'APEX 460GSM Heavyweight Hoodie',
      slug: 'apex-460gsm-heavyweight-hoodie',
      sku: 'UNR-MH-002',
      description:
        'Architectural 460 GSM brushed French terry hoodie featuring a double-layered self hood without drawcords, signal orange bartack reinforcement, and structured rib cuffs.',
      fabricCare: '100% French Terry Cotton (460 GSM). Dry clean or gentle cold wash.',
      sizeGuideJson: HOODIE_SIZE_GUIDE,
      originalPricePaise: 549900,
      sellingPricePaise: 429900,
      images: [
        '/images/products/hoodie-bone-front.svg',
        '/images/products/hoodie-bone-back.svg',
        '/images/products/hoodie-bone-detail.svg',
      ],
      categorySlug: 'men-hoodies',
      gender: Gender.MEN,
      tags: ['hoodie', 'heavyweight', 'fleece', 'drop-01'],
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Bone Cream', hex: '#EAE3D5', stockBySize: { S: 10, M: 15, L: 12, XL: 6 } },
        { name: 'Jet Black', hex: '#151515', stockBySize: { S: 8, M: 14, L: 3, XL: 7 } },
      ],
    },
    {
      name: 'MONOLITH 8-Pocket Utility Cargo',
      slug: 'monolith-8-pocket-utility-cargo',
      sku: 'UNR-MC-003',
      description:
        'Engineered from water-repellent cotton-nylon ripstop with articulated knee darts, bellows cargo compartments, internal drawcord hem toggles, and orange pull tabs.',
      fabricCare: '72% Cotton / 28% Ripstop Nylon. Cold machine wash.',
      sizeGuideJson: BOTTOMS_SIZE_GUIDE,
      originalPricePaise: 499900,
      sellingPricePaise: 389900,
      images: [
        '/images/products/cargo-slate-front.svg',
        '/images/products/cargo-slate-back.svg',
        '/images/products/cargo-slate-detail.svg',
      ],
      categorySlug: 'men-cargo-pants',
      gender: Gender.MEN,
      tags: ['cargo', 'ripstop', 'utility', 'wide-leg'],
      isNewArrival: false,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      sizes: ['28', '30', '32', '34'],
      colors: [
        { name: 'Charcoal Slate', hex: '#3A3D42', stockBySize: { '28': 11, '30': 20, '32': 15, '34': 5 } },
        { name: 'Jet Black', hex: '#151515', stockBySize: { '28': 9, '30': 14, '32': 2, '34': 8 } },
      ],
    },
    {
      name: 'STUDIO Camp-Collar Overshirt',
      slug: 'studio-camp-collar-overshirt',
      sku: 'UNR-MS-004',
      description:
        'Boxy tailored overshirt crafted in textured Japanese cotton twill with concealed corozo buttons and twin utility chest pockets.',
      fabricCare: '100% Textured Cotton Twill. Steam or warm iron.',
      sizeGuideJson: TOPS_SIZE_GUIDE,
      originalPricePaise: 379900,
      sellingPricePaise: 299900,
      images: [
        '/images/products/overshirt-ivory-front.svg',
        '/images/products/overshirt-ivory-back.svg',
        '/images/products/overshirt-ivory-detail.svg',
      ],
      categorySlug: 'men-shirts',
      gender: Gender.MEN,
      tags: ['shirt', 'overshirt', 'camp-collar'],
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isFeatured: true,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Ivory Chalk', hex: '#F3EFE6', stockBySize: { S: 9, M: 16, L: 11, XL: 6 } },
        { name: 'Carbon', hex: '#232323', stockBySize: { S: 7, M: 12, L: 10, XL: 4 } },
      ],
    },
    {
      name: 'CORE 240GSM Essential Tee',
      slug: 'core-240gsm-essential-tee',
      sku: 'UNR-MR-005',
      description:
        'Clean regular-cut streetwear tee with matte silicone UNRULED crest on the chest and zero-torque collar rib.',
      fabricCare: '100% Organic Cotton (240 GSM).',
      sizeGuideJson: TOPS_SIZE_GUIDE,
      originalPricePaise: 159900,
      sellingPricePaise: 119900,
      images: [
        '/images/products/regular-tee-white-front.svg',
        '/images/products/regular-tee-white-back.svg',
        '/images/products/regular-tee-white-detail.svg',
      ],
      categorySlug: 'men-regular-t-shirts',
      gender: Gender.MEN,
      tags: ['essential', 'regular-fit', 'cotton'],
      isNewArrival: false,
      isTrending: false,
      isBestSeller: true,
      isFeatured: false,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Optic White', hex: '#F5F5F5', stockBySize: { S: 25, M: 30, L: 22, XL: 15 } },
        { name: 'Jet Black', hex: '#151515', stockBySize: { S: 20, M: 28, L: 18, XL: 10 } },
      ],
    },
    {
      name: 'RAW-EDGE Garment Crewneck',
      slug: 'raw-edge-garment-crewneck',
      sku: 'UNR-MSW-006',
      description:
        '420 GSM loop-back cotton sweatshirt finished with mineral pigment dye and reverse flatlock seam construction.',
      fabricCare: '100% Loopback Cotton.',
      sizeGuideJson: HOODIE_SIZE_GUIDE,
      originalPricePaise: 399900,
      sellingPricePaise: 319900,
      images: [
        '/images/products/sweatshirt-charcoal-front.svg',
        '/images/products/sweatshirt-charcoal-back.svg',
        '/images/products/sweatshirt-charcoal-detail.svg',
      ],
      categorySlug: 'men-sweatshirts',
      gender: Gender.MEN,
      tags: ['sweatshirt', 'crewneck', 'pigment-dyed'],
      isNewArrival: true,
      isTrending: true,
      isBestSeller: false,
      isFeatured: false,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Charcoal Slate', hex: '#3A3D42', stockBySize: { S: 10, M: 14, L: 9, XL: 5 } },
      ],
    },
    {
      name: 'REBEL Baggy Selvedge Denim',
      slug: 'rebel-baggy-selvedge-denim',
      sku: 'UNR-MJ-007',
      description:
        '14oz vintage-washed wide baggy jeans featuring custom brushed gunmetal hardware and orange contrast bar-tacks.',
      fabricCare: '100% Cotton 14oz Denim.',
      sizeGuideJson: BOTTOMS_SIZE_GUIDE,
      originalPricePaise: 469900,
      sellingPricePaise: 379900,
      images: [
        '/images/products/denim-washed-front.svg',
        '/images/products/denim-washed-back.svg',
        '/images/products/denim-washed-detail.svg',
      ],
      categorySlug: 'men-jeans',
      gender: Gender.MEN,
      tags: ['denim', 'jeans', 'baggy'],
      isNewArrival: false,
      isTrending: true,
      isBestSeller: false,
      isFeatured: true,
      sizes: ['28', '30', '32', '34'],
      colors: [
        { name: 'Washed Indigo', hex: '#4B5D73', stockBySize: { '28': 8, '30': 14, '32': 12, '34': 6 } },
        { name: 'Faded Black', hex: '#28282B', stockBySize: { '28': 7, '30': 11, '32': 9, '34': 4 } },
      ],
    },
    {
      name: 'ATELIER Pleated Wide Trousers',
      slug: 'atelier-pleated-wide-trousers',
      sku: 'UNR-MTR-008',
      description:
        'Double-pleated tailored streetwear trousers with clean drape, concealed hook closure, and relaxed full-length fall.',
      fabricCare: '65% Polyester / 33% Viscose / 2% Elastane.',
      sizeGuideJson: BOTTOMS_SIZE_GUIDE,
      originalPricePaise: 429900,
      sellingPricePaise: 339900,
      images: [
        '/images/products/trousers-stone-front.svg',
        '/images/products/trousers-stone-back.svg',
        '/images/products/trousers-stone-detail.svg',
      ],
      categorySlug: 'men-trousers',
      gender: Gender.MEN,
      tags: ['trousers', 'pleated', 'tailored'],
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isFeatured: false,
      sizes: ['28', '30', '32', '34'],
      colors: [
        { name: 'Stone Sand', hex: '#CFC7B8', stockBySize: { '28': 6, '30': 10, '32': 8, '34': 5 } },
      ],
    },
    {
      name: 'KINETIC Heavyweight Sweatshorts',
      slug: 'kinetic-heavyweight-sweatshorts',
      sku: 'UNR-MSH-009',
      description:
        'Above-knee 380 GSM French terry shorts with raw hem finish, deep zip pocket, and signal orange embroidered crest.',
      fabricCare: '100% French Terry Cotton.',
      sizeGuideJson: BOTTOMS_SIZE_GUIDE,
      originalPricePaise: 219900,
      sellingPricePaise: 159900,
      images: [
        '/images/products/shorts-black-front.svg',
        '/images/products/shorts-black-back.svg',
        '/images/products/shorts-black-detail.svg',
      ],
      categorySlug: 'men-shorts',
      gender: Gender.MEN,
      tags: ['shorts', 'sweatshorts', 'summer'],
      isNewArrival: false,
      isTrending: false,
      isBestSeller: true,
      isFeatured: false,
      sizes: ['28', '30', '32', '34'],
      colors: [
        { name: 'Jet Black', hex: '#151515', stockBySize: { '28': 14, '30': 22, '32': 18, '34': 11 } },
      ],
    },
    // WOMEN
    {
      name: 'SIGNAL Cropped Heavy Hoodie',
      slug: 'signal-cropped-heavy-hoodie',
      sku: 'UNR-WH-010',
      description:
        'Signature UNRULED vibrant orange boxy cropped hoodie in 440 GSM fleece with drop shoulders and subtle monochrome crest.',
      fabricCare: '100% Brushed Cotton Fleece.',
      sizeGuideJson: HOODIE_SIZE_GUIDE,
      originalPricePaise: 449900,
      sellingPricePaise: 349900,
      images: [
        '/images/products/women-hoodie-orange-front.svg',
        '/images/products/women-hoodie-orange-back.svg',
        '/images/products/women-hoodie-orange-detail.svg',
      ],
      categorySlug: 'women-hoodies',
      gender: Gender.WOMEN,
      tags: ['hoodie', 'orange', 'cropped', 'drop-01'],
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Signal Orange', hex: '#FF6B1A', stockBySize: { XS: 12, S: 18, M: 15, L: 7 } },
        { name: 'Jet Black', hex: '#151515', stockBySize: { XS: 9, S: 14, M: 10, L: 4 } },
      ],
    },
    {
      name: 'FLUID Sculpted Rib Crop Top',
      slug: 'fluid-sculpted-rib-crop-top',
      sku: 'UNR-WTP-011',
      description:
        '2x2 heavyweight micro-ribbed cotton-modal crop top with clean square neckline and contrast orange woven neck label.',
      fabricCare: '94% Cotton / 6% Elastane.',
      sizeGuideJson: TOPS_SIZE_GUIDE,
      originalPricePaise: 179900,
      sellingPricePaise: 129900,
      images: [
        '/images/products/women-top-white-front.svg',
        '/images/products/women-top-white-back.svg',
        '/images/products/women-top-white-detail.svg',
      ],
      categorySlug: 'women-tops',
      gender: Gender.WOMEN,
      tags: ['top', 'ribbed', 'minimal'],
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Optic White', hex: '#F5F5F5', stockBySize: { XS: 15, S: 24, M: 20, L: 11 } },
        { name: 'Jet Black', hex: '#151515', stockBySize: { XS: 11, S: 19, M: 14, L: 8 } },
      ],
    },
    {
      name: 'DRAPE Wide-Leg Street Trousers',
      slug: 'drape-wide-leg-street-trousers',
      sku: 'UNR-WTR-012',
      description:
        'High-waisted architectural trousers with crisp front pleats, puddle hem length, and hidden side pockets.',
      fabricCare: '70% Tencel / 30% Linen Twill.',
      sizeGuideJson: BOTTOMS_SIZE_GUIDE,
      originalPricePaise: 429900,
      sellingPricePaise: 329900,
      images: [
        '/images/products/women-trousers-stone-front.svg',
        '/images/products/women-trousers-stone-back.svg',
        '/images/products/women-trousers-stone-detail.svg',
      ],
      categorySlug: 'women-trousers',
      gender: Gender.WOMEN,
      tags: ['trousers', 'wide-leg', 'stone'],
      isNewArrival: false,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      sizes: ['28', '30', '32', '34'],
      colors: [
        { name: 'Stone Sand', hex: '#CFC7B8', stockBySize: { '28': 10, '30': 14, '32': 11, '34': 3 } },
      ],
    },
    {
      name: 'VANGUARD Women Oversized Tee',
      slug: 'vanguard-women-oversized-tee',
      sku: 'UNR-WOT-013',
      description:
        'Relaxed longline jersey tee with dropped shoulder volume and bold tonal back UNRULED star graphic.',
      fabricCare: '100% Combed Cotton (260 GSM).',
      sizeGuideJson: TOPS_SIZE_GUIDE,
      originalPricePaise: 219900,
      sellingPricePaise: 159900,
      images: [
        '/images/products/women-oversized-tee-front.svg',
        '/images/products/women-oversized-tee-back.svg',
        '/images/products/women-oversized-tee-detail.svg',
      ],
      categorySlug: 'women-oversized-t-shirts',
      gender: Gender.WOMEN,
      tags: ['oversized', 'women', 'graphic'],
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isFeatured: true,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Bone Cream', hex: '#EAE3D5', stockBySize: { XS: 14, S: 18, M: 12, L: 9 } },
      ],
    },
    {
      name: 'SILK-TOUCH Fitted Baby Tee',
      slug: 'silk-touch-fitted-baby-tee',
      sku: 'UNR-WRT-014',
      description:
        'Ultra-soft enzyme-washed regular baby tee with precision orange crest embroidery.',
      fabricCare: '95% Supima Cotton / 5% Elastane.',
      sizeGuideJson: TOPS_SIZE_GUIDE,
      originalPricePaise: 149900,
      sellingPricePaise: 109900,
      images: [
        '/images/products/women-regular-tee-front.svg',
        '/images/products/women-regular-tee-back.svg',
        '/images/products/women-regular-tee-detail.svg',
      ],
      categorySlug: 'women-regular-t-shirts',
      gender: Gender.WOMEN,
      tags: ['baby-tee', 'regular', 'essential'],
      isNewArrival: false,
      isTrending: false,
      isBestSeller: true,
      isFeatured: false,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Jet Black', hex: '#151515', stockBySize: { XS: 16, S: 22, M: 17, L: 9 } },
      ],
    },
    {
      name: 'POPLIN Cropped Boxy Shirt',
      slug: 'poplin-cropped-boxy-shirt',
      sku: 'UNR-WSH-015',
      description:
        'Crisp 100% cotton poplin cropped button-down with boxy sleeves and dropped chest pocket.',
      fabricCare: '100% Cotton Poplin.',
      sizeGuideJson: TOPS_SIZE_GUIDE,
      originalPricePaise: 329900,
      sellingPricePaise: 249900,
      images: [
        '/images/products/women-shirt-ivory-front.svg',
        '/images/products/women-shirt-ivory-back.svg',
        '/images/products/women-shirt-ivory-detail.svg',
      ],
      categorySlug: 'women-shirts',
      gender: Gender.WOMEN,
      tags: ['shirt', 'poplin', 'cropped'],
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isFeatured: false,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Optic White', hex: '#F5F5F5', stockBySize: { XS: 9, S: 15, M: 11, L: 6 } },
      ],
    },
    {
      name: 'ICON Carpenter Wide Jeans',
      slug: 'icon-carpenter-wide-jeans',
      sku: 'UNR-WJ-016',
      description:
        'High-waisted rigid baggy denim with utility hammer loop and vintage sun-faded wash.',
      fabricCare: '100% Cotton Denim.',
      sizeGuideJson: BOTTOMS_SIZE_GUIDE,
      originalPricePaise: 449900,
      sellingPricePaise: 359900,
      images: [
        '/images/products/women-jeans-front.svg',
        '/images/products/women-jeans-back.svg',
        '/images/products/women-jeans-detail.svg',
      ],
      categorySlug: 'women-jeans',
      gender: Gender.WOMEN,
      tags: ['jeans', 'carpenter', 'wide-leg'],
      isNewArrival: false,
      isTrending: true,
      isBestSeller: false,
      isFeatured: false,
      sizes: ['28', '30', '32', '34'],
      colors: [
        { name: 'Vintage Wash', hex: '#6F8299', stockBySize: { '28': 10, '30': 13, '32': 9, '34': 5 } },
      ],
    },
    {
      name: 'OFF-DUTY Zip Lounge Set',
      slug: 'off-duty-zip-lounge-set',
      sku: 'UNR-WCW-017',
      description:
        'Coordinated casual street loungewear with two-way gunmetal zip and relaxed wide-leg silhouette.',
      fabricCare: '100% Cotton Interlock.',
      sizeGuideJson: TOPS_SIZE_GUIDE,
      originalPricePaise: 489900,
      sellingPricePaise: 399900,
      images: [
        '/images/products/women-casual-set-front.svg',
        '/images/products/women-casual-set-back.svg',
        '/images/products/women-casual-set-detail.svg',
      ],
      categorySlug: 'women-casual-wear',
      gender: Gender.WOMEN,
      tags: ['casual', 'lounge', 'set'],
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isFeatured: true,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Bone Cream', hex: '#EAE3D5', stockBySize: { XS: 8, S: 12, M: 10, L: 5 } },
      ],
    },
    // ACCESSORIES
    {
      name: 'CREST 6-Panel Twill Cap',
      slug: 'crest-6-panel-twill-cap',
      sku: 'UNR-AC-018',
      description:
        'Unstructured brushed cotton twill cap with 3D embroidered UNRULED shield crest and brushed steel clasp.',
      fabricCare: '100% Brushed Cotton Twill. Spot clean only.',
      sizeGuideJson: ACCESSORY_SIZE_GUIDE,
      originalPricePaise: 149900,
      sellingPricePaise: 119900,
      images: [
        '/images/products/cap-black-front.svg',
        '/images/products/cap-black-back.svg',
        '/images/products/cap-black-detail.svg',
      ],
      categorySlug: 'accessories-caps',
      gender: Gender.ACCESSORIES,
      tags: ['cap', 'hat', 'unisex'],
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      sizes: ['ONE SIZE'],
      colors: [
        { name: 'Jet Black', hex: '#151515', stockBySize: { 'ONE SIZE': 32 } },
        { name: 'Signal Orange', hex: '#FF6B1A', stockBySize: { 'ONE SIZE': 14 } },
      ],
    },
    {
      name: 'STEALTH Ripstop Crossbody Bag',
      slug: 'stealth-ripstop-crossbody-bag',
      sku: 'UNR-AB-019',
      description:
        'Weather-resistant ballistic ripstop sling with magnetic fidlock buckle, internal laptop/phone sleeve, and signature orange paracord pulls.',
      fabricCare: '100% 420D Ballistic Nylon Ripstop.',
      sizeGuideJson: ACCESSORY_SIZE_GUIDE,
      originalPricePaise: 349900,
      sellingPricePaise: 269900,
      images: [
        '/images/products/bag-crossbody-front.svg',
        '/images/products/bag-crossbody-back.svg',
        '/images/products/bag-crossbody-detail.svg',
      ],
      categorySlug: 'accessories-bags',
      gender: Gender.ACCESSORIES,
      tags: ['bag', 'crossbody', 'ripstop'],
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      sizes: ['ONE SIZE'],
      colors: [
        { name: 'Jet Black', hex: '#151515', stockBySize: { 'ONE SIZE': 19 } },
      ],
    },
    {
      name: 'TACTICAL Fidlock Webbing Belt',
      slug: 'tactical-fidlock-webbing-belt',
      sku: 'UNR-AO-020',
      description:
        'Heavy-duty jacquard nylon belt engraved with NO RULES. NO LIMITS. and quick-release anodized aluminum buckle.',
      fabricCare: '100% High-Tensile Nylon Webbing.',
      sizeGuideJson: ACCESSORY_SIZE_GUIDE,
      originalPricePaise: 129900,
      sellingPricePaise: 99900,
      images: [
        '/images/products/accessory-belt-front.svg',
        '/images/products/accessory-belt-back.svg',
        '/images/products/accessory-belt-detail.svg',
      ],
      categorySlug: 'accessories-other',
      gender: Gender.ACCESSORIES,
      tags: ['belt', 'accessory', 'hardware'],
      isNewArrival: false,
      isTrending: false,
      isBestSeller: false,
      isFeatured: false,
      sizes: ['ONE SIZE'],
      colors: [
        { name: 'Jet Black / Orange', hex: '#151515', stockBySize: { 'ONE SIZE': 4 } },
      ],
    },
  ];

  const seededProducts: Array<{ id: string; sku: string; name: string; sellingPricePaise: number; firstVariantId?: string }> = [];

  for (const p of productSeeds) {
    const discountPercent = Math.round(
      ((p.originalPricePaise - p.sellingPricePaise) / p.originalPricePaise) * 100,
    );

    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      seededProducts.push({
        id: existing.id,
        sku: existing.sku,
        name: existing.name,
        sellingPricePaise: existing.sellingPricePaise,
      });
      continue;
    }

    const created = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        description: p.description,
        fabricCare: p.fabricCare,
        sizeGuideJson: p.sizeGuideJson,
        originalPricePaise: p.originalPricePaise,
        sellingPricePaise: p.sellingPricePaise,
        discountPercent,
        images: p.images,
        categoryId: categoriesBySlug[p.categorySlug],
        gender: p.gender,
        tags: p.tags,
        isNewArrival: p.isNewArrival,
        isTrending: p.isTrending,
        isBestSeller: p.isBestSeller,
        isFeatured: p.isFeatured,
        ratingAvg: 4.8,
        reviewCount: 2,
        soldCount: p.isBestSeller ? 48 : 14,
      },
    });

    let firstVariantId: string | undefined;

    for (const colorObj of p.colors) {
      const colorCode = colorObj.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
      for (const size of p.sizes) {
        const qty = colorObj.stockBySize[size] ?? 10;
        const variantSku = `${p.sku}-${colorCode}-${size.replace(/\s+/g, '')}`;
        const variant = await prisma.productVariant.create({
          data: {
            productId: created.id,
            sku: variantSku,
            size,
            color: colorObj.name,
            colorHex: colorObj.hex,
            inventory: {
              create: {
                stockQuantity: qty,
                reservedQuantity: 0,
                lowStockThreshold: 5,
                adjustments: {
                  create: {
                    adminId: admin.id,
                    delta: qty,
                    previousQty: 0,
                    newQty: qty,
                    reason: AdjustmentReason.INITIAL,
                    note: 'Initial studio drop stock',
                  },
                },
              },
            },
          },
        });
        if (!firstVariantId && qty > 0) {
          firstVariantId = variant.id;
        }
      }
    }

    // Add authentic reviews
    await prisma.review.createMany({
      data: [
        {
          productId: created.id,
          userId: koushik.id,
          rating: 5,
          title: 'Heavyweight drape hits different',
          comment: 'Fabric density and stitching feel ultra-premium. True boxy streetwear silhouette.',
          isVerifiedPurchase: true,
        },
        {
          productId: created.id,
          userId: aanya.id,
          rating: 5,
          title: 'Clean finish & fast delivery',
          comment: 'Zero loose threads and the color holds perfectly after washing.',
          isVerifiedPurchase: true,
        },
      ],
      skipDuplicates: true,
    });

    seededProducts.push({
      id: created.id,
      sku: created.sku,
      name: created.name,
      sellingPricePaise: created.sellingPricePaise,
      firstVariantId,
    });
  }

  // 5. Coupons
  await prisma.coupon.upsert({
    where: { code: 'UNRULED15' },
    update: {},
    create: {
      code: 'UNRULED15',
      description: '15% off Drop 01 orders above ₹2,499',
      discountType: DiscountType.PERCENT,
      discountValue: 15,
      minOrderPaise: 249900,
      maxDiscountPaise: 150000,
      usageLimit: 1000,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'NOLIMITS500' },
    update: {},
    create: {
      code: 'NOLIMITS500',
      description: 'Flat ₹500 off orders above ₹3,999',
      discountType: DiscountType.FLAT,
      discountValue: 50000,
      minOrderPaise: 399900,
      usageLimit: 500,
      isActive: true,
    },
  });

  // 6. Promotional Banners (Hero + Exclusive Offers)
  const existingBanners = await prisma.banner.count();
  if (existingBanners === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: 'DROP 01: NO RULES. NO LIMITS.',
          subtitle: 'Up to 30% Off Heavyweight Streetwear Essentials',
          badgeText: 'SEASON 01',
          ctaText: 'Shop Now',
          ctaLink: '/shop',
          imageUrl: '/images/products/hoodie-bone-front.svg',
          bgGradient: 'linear-gradient(135deg, #FF6B1A 0%, #E9570A 100%)',
          placement: BannerPlacement.HERO,
          sortOrder: 1,
          isActive: true,
        },
        {
          title: 'MONOLITH CARGO & UTILITY',
          subtitle: 'Technical ripstop silhouettes built for concrete movement',
          badgeText: 'TRENDING NOW',
          ctaText: 'Explore Men',
          ctaLink: '/men',
          imageUrl: '/images/products/cargo-slate-front.svg',
          bgGradient: 'linear-gradient(135deg, #151515 0%, #2B2B2B 100%)',
          placement: BannerPlacement.HERO,
          sortOrder: 2,
          isActive: true,
        },
        {
          title: 'WOMEN SIGNAL EDIT',
          subtitle: 'Boxy 440 GSM fleece, sculpted ribs & wide-leg drape',
          badgeText: 'NEW COLLECTION',
          ctaText: 'Shop Women',
          ctaLink: '/women',
          imageUrl: '/images/products/women-hoodie-orange-front.svg',
          bgGradient: 'linear-gradient(135deg, #FF6B1A 0%, #FF8A47 100%)',
          placement: BannerPlacement.HERO,
          sortOrder: 3,
          isActive: true,
        },
        {
          title: 'USE CODE UNRULED15 FOR 15% OFF',
          subtitle: 'Valid on your first Drop 01 cart above ₹2,499',
          badgeText: 'EXCLUSIVE OFFER',
          ctaText: 'Claim Offer',
          ctaLink: '/shop?sort=discount',
          imageUrl: '/images/products/bag-crossbody-front.svg',
          bgGradient: 'linear-gradient(135deg, #FF6B1A 0%, #D94D05 100%)',
          placement: BannerPlacement.EXCLUSIVE_OFFER,
          sortOrder: 1,
          isActive: true,
        },
      ],
    });
  }

  // 7. Homepage Sections
  const sections = [
    { key: 'categories', title: 'Categories', subtitle: 'Shop by Silhouette', sortOrder: 1 },
    { key: 'new_arrivals', title: 'New Arrivals', subtitle: 'Fresh from Drop 01', sortOrder: 2 },
    { key: 'trending', title: 'Trending Products', subtitle: 'Most Copped This Week', sortOrder: 3 },
    { key: 'best_sellers', title: 'Best Sellers', subtitle: 'Community Icons', sortOrder: 4 },
    { key: 'mens', title: "Men's Collection", subtitle: 'Boxy Tees, Hoodies & Cargos', sortOrder: 5 },
    { key: 'womens', title: "Women's Collection", subtitle: 'Cropped Fleece & Wide Drape', sortOrder: 6 },
    { key: 'exclusive_offers', title: 'Exclusive Offers', subtitle: 'Limited Drop Perks', sortOrder: 7 },
    { key: 'featured', title: 'Featured Products', subtitle: 'Director Picks', sortOrder: 8 },
    { key: 'recently_viewed', title: 'Recently Viewed', subtitle: 'Pick Up Where You Left Off', sortOrder: 9 },
    { key: 'recommended', title: 'Recommended For You', subtitle: 'Curated Streetwear', sortOrder: 10 },
  ];
  for (const s of sections) {
    await prisma.homeSection.upsert({
      where: { key: s.key },
      update: {},
      create: { ...s, isVisible: true },
    });
  }

  // 8. Seed Sample Order for immediate Admin & Order Tracking demo
  const existingOrder = await prisma.order.findUnique({
    where: { orderNumber: 'UNR-2026-1001' },
  });
  if (!existingOrder && seededProducts.length >= 2) {
    const firstProd = await prisma.product.findFirst({
      where: { slug: 'no-limits-280gsm-boxy-tee' },
      include: { variants: true },
    });
    const secondProd = await prisma.product.findFirst({
      where: { slug: 'apex-460gsm-heavyweight-hoodie' },
      include: { variants: true },
    });

    if (firstProd?.variants[0] && secondProd?.variants[0]) {
      const subtotal = firstProd.sellingPricePaise + secondProd.sellingPricePaise;
      await prisma.order.create({
        data: {
          orderNumber: 'UNR-2026-1001',
          userId: koushik.id,
          status: OrderStatus.SHIPPED,
          paymentMethod: PaymentMethod.RAZORPAY,
          paymentStatus: PaymentStatus.PAID,
          subtotalPaise: subtotal,
          discountPaise: 0,
          shippingPaise: 0,
          taxPaise: 0,
          totalPaise: subtotal,
          customerName: koushik.fullName,
          customerEmail: koushik.email!,
          customerPhone: koushik.phone!,
          shippingAddressJson: {
            fullName: 'Koushik Rao',
            phone: '+919876543210',
            line1: '42 Jubilee Hills Road No. 36',
            line2: 'Near Peddamma Temple',
            city: 'Hyderabad',
            state: 'Telangana',
            postalCode: '500033',
            country: 'India',
          },
          courierName: 'BlueDart Express',
          trackingNumber: 'BD-UNR-88492011',
          trackingUrl: 'https://www.bluedart.com/tracking?awb=BD-UNR-88492011',
          idempotencyKey: 'seed-order-unr-2026-1001',
          shippedAt: new Date(),
          items: {
            create: [
              {
                productId: firstProd.id,
                variantId: firstProd.variants[0].id,
                productName: firstProd.name,
                sku: firstProd.variants[0].sku,
                size: firstProd.variants[0].size,
                color: firstProd.variants[0].color,
                imageUrl: firstProd.images[0],
                unitPricePaise: firstProd.sellingPricePaise,
                quantity: 1,
                totalPaise: firstProd.sellingPricePaise,
              },
              {
                productId: secondProd.id,
                variantId: secondProd.variants[0].id,
                productName: secondProd.name,
                sku: secondProd.variants[0].sku,
                size: secondProd.variants[0].size,
                color: secondProd.variants[0].color,
                imageUrl: secondProd.images[0],
                unitPricePaise: secondProd.sellingPricePaise,
                quantity: 1,
                totalPaise: secondProd.sellingPricePaise,
              },
            ],
          },
          payments: {
            create: {
              provider: PaymentMethod.RAZORPAY,
              razorpayOrderId: 'order_seed_unr_1001',
              razorpayPaymentId: 'pay_seed_unr_1001',
              method: 'upi',
              amountPaise: subtotal,
              currency: 'INR',
              status: PaymentRecordStatus.CAPTURED,
              verifiedAt: new Date(),
            },
          },
        },
      });
    }
  }

  // 9. Seed Welcome Notification
  const notifCount = await prisma.notification.count();
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: koushik.id,
          title: 'Order UNR-2026-1001 Shipped',
          message: 'Your UNRULED Drop 01 order is on the way via BlueDart Express.',
          type: 'ORDER',
          linkUrl: '/track-order?orderNumber=UNR-2026-1001',
        },
        {
          userId: null,
          title: 'DROP 01 LIVE — NO RULES. NO LIMITS.',
          message: 'Use code UNRULED15 for 15% off orders above ₹2,499.',
          type: 'PROMO',
          linkUrl: '/shop',
        },
      ],
    });
  }

  // 10. Seed Default n8n Webhook Endpoint (inactive until user points to their n8n instance)
  const n8nCount = await prisma.n8nWebhookEndpoint.count();
  if (n8nCount === 0) {
    await prisma.n8nWebhookEndpoint.create({
      data: {
        name: 'Primary n8n Store Automation',
        targetUrl:
          process.env.N8N_DEFAULT_WEBHOOK_URL ||
          'http://localhost:5678/webhook/unruled-events',
        events: [
          'order.created',
          'order.paid',
          'order.shipped',
          'inventory.low_stock',
          'customer.registered',
          'contact.submitted',
        ],
        secretHeader: 'unruled-n8n-webhook',
        isActive: Boolean(process.env.N8N_DEFAULT_WEBHOOK_URL),
      },
    });
  }

  console.log('UNRULED database seeded successfully!');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
