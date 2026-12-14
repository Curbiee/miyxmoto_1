import dotenv from 'dotenv';
dotenv.config();

import bcrypt from 'bcryptjs';
import { prisma } from './lib/prisma';

async function main() {
  console.log('Seeding MiyxMoto Shop database...');

  const ownerEmail = 'admin@miyxmoto.shop';
  const passwordHash = await bcrypt.hash('MiyxMoto2026!', 12);

  const admin = await prisma.admin.upsert({
    where: { email: ownerEmail },
    update: { passwordHash, isActive: true },
    create: {
      email: ownerEmail,
      name: 'MiyxMoto Owner',
      passwordHash,
      role: 'OWNER',
      isActive: true,
    },
  });

  await prisma.storeSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      storeName: 'MiyxMoto Shop',
      tagline: 'Digital Essentials, Game Top-Ups & Subscriptions',
      logoUrl: '/logo.png',
      description:
        'Your trusted Philippine digital storefront for instant game top-ups, subscriptions, and digital essentials — fast, secure, and verified in PHP.',
      contactEmail: 'support@miyxmoto.shop',
      contactPhone: '+63 917 888 0199',
      socialLinksJson: JSON.stringify({
        facebook: 'https://facebook.com/miyxmotoshop',
        discord: 'https://discord.gg/miyxmoto',
        tiktok: 'https://tiktok.com/@miyxmotoshop',
      }),
      announcementText:
        'Welcome to MiyxMoto Shop! Fast PHP checkout via GCash & QR Ph (MariBank compatible).',
      bannersJson: JSON.stringify([
        {
          id: 'banner-1',
          title: 'Instant Game Top-Ups in PHP',
          subtitle: 'Mobile Legends, Genshin Impact, Roblox & more with verified GCash & QR Ph.',
          ctaLabel: 'Browse Catalog',
          ctaHref: '/products',
        },
        {
          id: 'banner-2',
          title: 'Digital Essentials & Subscriptions',
          subtitle: 'Curated creative, streaming, and productivity passes delivered directly.',
          ctaLabel: 'Explore Subscriptions',
          ctaHref: '/products?category=subscriptions',
        },
      ]),
      enabledPaymentMethods: JSON.stringify(['GCASH', 'QRPH', 'MANUAL']),
      manualPaymentInstructions:
        'Send exact PHP amount via GCash (0917-888-0199, MiyxMoto Shop) or scan our MariBank QR Ph code, then submit your reference number below for admin verification.',
      currency: 'PHP',
      timezone: 'Asia/Manila',
      maintenanceMode: false,
    },
  });

  const categoriesData = [
    {
      name: 'Mobile Legends',
      slug: 'mobile-legends',
      description: 'Diamonds, Twilight Pass, and Starlight memberships.',
      displayOrder: 1,
    },
    {
      name: 'Genshin Impact',
      slug: 'genshin-impact',
      description: 'Genesis Crystals and Blessing of the Welkin Moon.',
      displayOrder: 2,
    },
    {
      name: 'Roblox',
      slug: 'roblox',
      description: 'Robux packages and digital gift codes.',
      displayOrder: 3,
    },
    {
      name: 'Other Game Top-Ups',
      slug: 'other-game-top-ups',
      description: 'Valorant Points, Honkai: Star Rail, and Wuthering Waves.',
      displayOrder: 4,
    },
    {
      name: 'Subscriptions',
      slug: 'subscriptions',
      description: 'Music, streaming, and AI/creative digital passes.',
      displayOrder: 5,
    },
    {
      name: 'Digital Essentials',
      slug: 'digital-essentials',
      description: 'Gift cards, software keys, and digital vouchers.',
      displayOrder: 6,
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, displayOrder: cat.displayOrder },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // Seed products only if empty
  const existingProducts = await prisma.product.count();
  if (existingProducts === 0) {
    // 1. Mobile Legends Diamonds
    await prisma.product.create({
      data: {
        categoryId: categoryMap.get('mobile-legends')!,
        name: 'Mobile Legends: Bang Bang Diamonds',
        slug: 'mlbb-diamonds',
        description:
          'Fast and safe MLBB Diamond top-up using only your Player ID and Server ID. No account password required.',
        basePriceCentavos: 4900,
        isAvailable: true,
        isActive: true,
        isFeatured: true,
        salesCount: 142,
        variations: {
          create: [
            { name: '50 + 5 Diamonds', sku: 'MLBB-55', priceCentavos: 4900, displayOrder: 1 },
            { name: '150 + 15 Diamonds', sku: 'MLBB-165', priceCentavos: 14500, displayOrder: 2 },
            { name: '250 + 25 Diamonds', sku: 'MLBB-275', priceCentavos: 24000, displayOrder: 3 },
            { name: '500 + 65 Diamonds', sku: 'MLBB-565', priceCentavos: 47500, displayOrder: 4 },
            { name: 'Weekly Diamond Pass', sku: 'MLBB-WDP', priceCentavos: 9900, displayOrder: 5 },
          ],
        },
        customFields: {
          create: [
            {
              fieldKey: 'player_id',
              label: 'Player ID',
              fieldType: 'number',
              placeholder: 'e.g. 123456789',
              instructions: 'Tap your avatar in-game to find your numeric User ID.',
              isRequired: true,
              validationRules: JSON.stringify({ minLength: 5, maxLength: 12 }),
              displayOrder: 1,
            },
            {
              fieldKey: 'server_id',
              label: 'Server / Zone ID',
              fieldType: 'number',
              placeholder: 'e.g. 3021',
              instructions: '4 to 5 digit number inside parentheses next to your Player ID.',
              isRequired: true,
              validationRules: JSON.stringify({ minLength: 4, maxLength: 5 }),
              displayOrder: 2,
            },
            {
              fieldKey: 'ign_note',
              label: 'In-Game Name (Optional)',
              fieldType: 'text',
              placeholder: 'Your IGN for double-checking',
              isRequired: false,
              displayOrder: 3,
            },
          ],
        },
      },
    });

    // 2. Genshin Impact
    await prisma.product.create({
      data: {
        categoryId: categoryMap.get('genshin-impact')!,
        name: 'Genshin Impact Genesis Crystals & Welkin',
        slug: 'genshin-genesis-crystals',
        description:
          'Official UID top-up for Genshin Impact. Select your server region and enter your 9-digit UID.',
        basePriceCentavos: 24900,
        isAvailable: true,
        isActive: true,
        isFeatured: true,
        salesCount: 98,
        variations: {
          create: [
            { name: 'Blessing of the Welkin Moon', sku: 'GI-WELKIN', priceCentavos: 24900, displayOrder: 1 },
            { name: '300 + 30 Genesis Crystals', sku: 'GI-330', priceCentavos: 24900, displayOrder: 2 },
            { name: '980 + 110 Genesis Crystals', sku: 'GI-1090', priceCentavos: 74900, displayOrder: 3 },
            { name: '1980 + 260 Genesis Crystals', sku: 'GI-2240', priceCentavos: 149000, displayOrder: 4 },
          ],
        },
        customFields: {
          create: [
            {
              fieldKey: 'genshin_uid',
              label: 'Genshin UID',
              fieldType: 'number',
              placeholder: 'e.g. 800123456',
              instructions: '9-digit UID shown at the bottom-right of your game screen.',
              isRequired: true,
              validationRules: JSON.stringify({ minLength: 9, maxLength: 10 }),
              displayOrder: 1,
            },
            {
              fieldKey: 'server_region',
              label: 'Server Region',
              fieldType: 'dropdown',
              isRequired: true,
              validationRules: JSON.stringify({
                options: ['Asia', 'America', 'Europe', 'TW/HK/MO'],
              }),
              displayOrder: 2,
            },
          ],
        },
      },
    });

    // 3. Roblox
    await prisma.product.create({
      data: {
        categoryId: categoryMap.get('roblox')!,
        name: 'Roblox Digital Robux Voucher',
        slug: 'roblox-robux-voucher',
        description:
          'Redeemable Robux digital code delivered to your email once fulfilled by our team.',
        basePriceCentavos: 27500,
        isAvailable: true,
        isActive: true,
        isFeatured: true,
        salesCount: 84,
        variations: {
          create: [
            { name: '400 Robux', sku: 'RBX-400', priceCentavos: 27500, displayOrder: 1 },
            { name: '800 Robux', sku: 'RBX-800', priceCentavos: 54900, displayOrder: 2 },
            { name: '1,700 Robux', sku: 'RBX-1700', priceCentavos: 109900, displayOrder: 3 },
          ],
        },
        customFields: {
          create: [
            {
              fieldKey: 'roblox_username',
              label: 'Roblox Username',
              fieldType: 'text',
              placeholder: 'e.g. MiyxPlayer01',
              instructions: 'Used for order verification only. Never share your password.',
              isRequired: true,
              displayOrder: 1,
            },
            {
              fieldKey: 'delivery_preference',
              label: 'Delivery Preference',
              fieldType: 'multiple_choice',
              isRequired: true,
              validationRules: JSON.stringify({
                options: ['Email Digital Code', 'Order Tracking Page'],
              }),
              displayOrder: 2,
            },
          ],
        },
      },
    });

    // 4. Valorant Points
    await prisma.product.create({
      data: {
        categoryId: categoryMap.get('other-game-top-ups')!,
        name: 'Valorant Points (PH Server)',
        slug: 'valorant-points-ph',
        description: 'Instant Riot ID top-up for Valorant Philippines accounts.',
        basePriceCentavos: 19900,
        isAvailable: true,
        isActive: true,
        isFeatured: false,
        salesCount: 65,
        variations: {
          create: [
            { name: '475 VP', sku: 'VP-475', priceCentavos: 19900, displayOrder: 1 },
            { name: '1,000 VP', sku: 'VP-1000', priceCentavos: 39900, displayOrder: 2 },
            { name: '2,050 VP', sku: 'VP-2050', priceCentavos: 79900, displayOrder: 3 },
          ],
        },
        customFields: {
          create: [
            {
              fieldKey: 'riot_id',
              label: 'Riot ID & Tagline',
              fieldType: 'text',
              placeholder: 'e.g. TetoChan#0401',
              isRequired: true,
              displayOrder: 1,
            },
          ],
        },
      },
    });

    // 5. Subscriptions
    await prisma.product.create({
      data: {
        categoryId: categoryMap.get('subscriptions')!,
        name: 'Canva Pro Team Invite (1 Month / 1 Year)',
        slug: 'canva-pro-invite',
        description:
          'Legal Canva Pro team seat invitation sent directly to your personal email address.',
        basePriceCentavos: 8900,
        isAvailable: true,
        isActive: true,
        isFeatured: true,
        salesCount: 115,
        variations: {
          create: [
            { name: '1 Month Access', sku: 'CANVA-1M', priceCentavos: 8900, displayOrder: 1 },
            { name: '3 Months Access', sku: 'CANVA-3M', priceCentavos: 22900, displayOrder: 2 },
            { name: '12 Months Access', sku: 'CANVA-12M', priceCentavos: 69900, displayOrder: 3 },
          ],
        },
        customFields: {
          create: [
            {
              fieldKey: 'invite_email',
              label: 'Canva Account Email',
              fieldType: 'email',
              placeholder: 'you@example.com',
              instructions: 'We will send the official team invite link to this email.',
              isRequired: true,
              displayOrder: 1,
            },
            {
              fieldKey: 'special_notes',
              label: 'Additional Notes (Optional)',
              fieldType: 'textarea',
              placeholder: 'Any delivery timing preference',
              isRequired: false,
              displayOrder: 2,
            },
          ],
        },
      },
    });

    // 6. Digital Essentials
    await prisma.product.create({
      data: {
        categoryId: categoryMap.get('digital-essentials')!,
        name: 'Steam Wallet Code (PHP)',
        slug: 'steam-wallet-php',
        description: 'Philippine Peso Steam Wallet digital gift code.',
        basePriceCentavos: 10000,
        isAvailable: true,
        isActive: true,
        isFeatured: false,
        salesCount: 54,
        variations: {
          create: [
            { name: 'PHP 100 Code', sku: 'STM-100', priceCentavos: 10500, displayOrder: 1 },
            { name: 'PHP 250 Code', sku: 'STM-250', priceCentavos: 25500, displayOrder: 2 },
            { name: 'PHP 500 Code', sku: 'STM-500', priceCentavos: 50500, displayOrder: 3 },
          ],
        },
        customFields: {
          create: [
            {
              fieldKey: 'recipient_email',
              label: 'Recipient Email for Code',
              fieldType: 'email',
              placeholder: 'recipient@example.com',
              isRequired: true,
              displayOrder: 1,
            },
          ],
        },
      },
    });
  }

  // Seed a sample completed order & approved review for storefront demonstration
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    const mlbb = await prisma.product.findUnique({
      where: { slug: 'mlbb-diamonds' },
      include: { variations: true },
    });
    if (mlbb && mlbb.variations[1]) {
      const sampleOrder = await prisma.order.create({
        data: {
          orderRef: 'MXM-DEMO-0001',
          customerName: 'Aria Santos',
          customerEmail: 'aria@example.com',
          customerPhone: '09171234567',
          totalCentavos: mlbb.variations[1].priceCentavos,
          currency: 'PHP',
          status: 'COMPLETED',
          paymentStatus: 'PAID',
          paymentMethod: 'GCASH',
          customerNote: 'Diamonds credited to 123456789 (3021). Enjoy your games!',
          completedAt: new Date(),
          items: {
            create: {
              productId: mlbb.id,
              variationId: mlbb.variations[1].id,
              productNameSnapshot: mlbb.name,
              variationNameSnapshot: mlbb.variations[1].name,
              unitPriceCentavos: mlbb.variations[1].priceCentavos,
              quantity: 1,
              subtotalCentavos: mlbb.variations[1].priceCentavos,
            },
          },
          fieldValues: {
            create: [
              { fieldKey: 'player_id', label: 'Player ID', value: '123456789' },
              { fieldKey: 'server_id', label: 'Server / Zone ID', value: '3021' },
            ],
          },
          payments: {
            create: {
              provider: 'PAYMONGO',
              method: 'GCASH',
              gatewayRef: 'pm_demo_verified_0001',
              amountCentavos: mlbb.variations[1].priceCentavos,
              status: 'PAID',
              paidAt: new Date(),
            },
          },
          statusHistory: {
            create: [
              { toStatus: 'PENDING_PAYMENT', customerMessage: 'Order submitted.' },
              { toStatus: 'PAID', customerMessage: 'GCash payment verified.' },
              {
                toStatus: 'PROCESSING',
                changedByAdminId: admin.id,
                customerMessage: 'Processing top-up.',
              },
              {
                toStatus: 'COMPLETED',
                changedByAdminId: admin.id,
                customerMessage: 'Diamonds credited! Thank you for shopping with MiyxMoto.',
              },
            ],
          },
        },
      });

      await prisma.review.create({
        data: {
          orderId: sampleOrder.id,
          productId: mlbb.id,
          customerName: 'Aria Santos',
          rating: 5,
          comment: 'Super fast delivery! Received my diamonds in under 3 minutes via GCash.',
          status: 'APPROVED',
        },
      });
    }
  }

  console.log('Seed complete! Admin login: admin@miyxmoto.shop / MiyxMoto2026!');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
