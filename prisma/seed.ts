import { PrismaClient } from '../src/generated/prisma';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL!;
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

// ─── SLUGIFY ────────────────────────────────────────────────

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

// ─── SEED DATA ──────────────────────────────────────────────

async function main() {
  console.log('🌱 Seeding database...\n');

  // --- 1. CATEGORIES ---
  const categoryData = [
    { name: 'Sunset Cruises', color: '#f59e0b' },
    { name: 'Dinner Shows', color: '#8b5cf6' },
    { name: 'Private Yachts', color: '#1e3a5f' },
    { name: 'City Tours', color: '#309cc7' },
  ];

  const categories: Record<string, string> = {};
  for (const { name, color } of categoryData) {
    const cat = await prisma.tourCategory.upsert({
      where: { slug: slugify(name) },
      update: { color },
      create: { name, slug: slugify(name), color },
    });
    categories[name] = cat.id;
  }
  console.log(`✅ ${Object.keys(categories).length} categories`);

  // --- 2. LOCATIONS ---
  const locationData = [
    { name: 'Istanbul', image: '/fotolar/10.jpg', country: 'Turkey' },
    { name: 'Bursa', image: '/fotolar/35.jpg', country: 'Turkey' },
    { name: 'Cappadocia', image: '/fotolar/28.jpg', country: 'Turkey' },
    { name: 'Izmir', image: '/fotolar/17.jpg', country: 'Turkey' },
    { name: 'Pamukkale', image: '/fotolar/26.jpg', country: 'Turkey' },
    { name: 'Sile', image: '/fotolar/13.jpg', country: 'Turkey' },
    { name: 'Sapanca', image: '/fotolar/20.jpg', country: 'Turkey' },
  ];

  const locations: Record<string, string> = {};
  for (const loc of locationData) {
    const created = await prisma.tourLocation.upsert({
      where: { slug: slugify(loc.name) },
      update: { image: loc.image },
      create: {
        name: loc.name,
        slug: slugify(loc.name),
        image: loc.image,
        country: loc.country,
      },
    });
    locations[loc.name] = created.id;
  }
  console.log(`✅ ${Object.keys(locations).length} locations`);

  // --- 3. DESTINATIONS ---
  const destinationData = [
    {
      name: 'Istanbul',
      image: '/fotolar/10.jpg',
      tourCount: '120+',
      langKey: 'istanbul',
      orderIndex: 0,
    },
    {
      name: 'Cappadocia',
      image: '/fotolar/28.jpg',
      tourCount: '45+',
      langKey: 'cappadocia',
      orderIndex: 1,
    },
    { name: 'Izmir', image: '/fotolar/17.jpg', tourCount: '30+', langKey: 'izmir', orderIndex: 2 },
    {
      name: 'Pamukkale',
      image: '/fotolar/26.jpg',
      tourCount: '25+',
      langKey: 'pamukkale',
      orderIndex: 3,
    },
    { name: 'Bursa', image: '/fotolar/35.jpg', tourCount: '15+', langKey: 'bursa', orderIndex: 4 },
  ];

  for (const dest of destinationData) {
    await prisma.destination.upsert({
      where: { name: dest.name },
      update: {
        image: dest.image,
        tourCount: dest.tourCount,
        langKey: dest.langKey,
        orderIndex: dest.orderIndex,
      },
      create: dest,
    });
  }
  console.log(`✅ ${destinationData.length} destinations`);

  // --- 4. TOURS ---
  const tourData = [
    {
      title: 'Bosphorus Sunset Cruise on Luxury Yacht',
      slug: 'bosphorus-sunset-cruise-on-luxury-yacht',
      price: 45,
      mainImage: '/fotolar/8.jpg',
      sideImages: ['/fotolar/1.jpg', '/fotolar/2.jpg'],
      images: ['/fotolar/8.jpg'],
      gallery: [
        '/fotolar/1.jpg',
        '/fotolar/2.jpg',
        '/fotolar/3.jpg',
        '/fotolar/4.jpg',
        '/fotolar/14.jpg',
      ],
      durationText: '2 Hours',
      durationHours: 2,
      rating: 4.9,
      reviewCount: 1240,
      category: 'Sunset Cruises',
      location: 'Istanbul',
      badge: 'Bestseller',
      highlights: [
        'Sail between two continents (Europe & Asia)',
        'Admire Dolmabahce Palace and Rumeli Fortress',
        'Professional live guide onboard',
        'Complimentary Turkish tea and Nescafe',
      ],
      itinerary: [
        {
          title: 'Meeting point',
          desc: 'Kabatas Iskelesi',
          icon: 'map-pin',
          type: 'pin-start',
          duration: '15 min before',
          coords: [41.0337, 28.9921],
        },
        {
          title: 'Boarding',
          desc: 'Luxury yacht departs',
          icon: 'ship',
          duration: '10 min',
          coords: [41.035, 28.994],
        },
        {
          title: 'Dolmabahce Palace',
          desc: 'Passing by magnificent palace',
          icon: 'camera',
          type: 'pin-location',
          duration: 'Passing by',
          coords: [41.0394, 29.0024],
        },
        {
          title: 'Return',
          desc: 'Back at Kabatas Pier',
          icon: 'anchor',
          type: 'pin-start',
          duration: 'End',
          coords: [41.0337, 28.9921],
        },
      ],
    },
    {
      title: 'Dinner Cruise With Turkish Night Shows',
      slug: 'dinner-cruise-with-turkish-night-shows',
      price: 65,
      mainImage: '/fotolar/14.jpg',
      sideImages: ['/fotolar/15.jpg', '/fotolar/16.jpg'],
      images: ['/fotolar/14.jpg'],
      gallery: [],
      durationText: '3.5 Hours',
      durationHours: 3.5,
      rating: 4.8,
      reviewCount: 3150,
      category: 'Dinner Shows',
      location: 'Istanbul',
      badge: 'Most Popular',
      highlights: [
        'Traditional Turkish folk dance shows',
        'International dinner menu',
        'Views of illuminated bridges',
        'Unlimited soft drinks',
      ],
      itinerary: [
        {
          title: 'Pick-up',
          desc: 'Shuttle from hotels',
          icon: 'bus',
          type: 'pin-start',
          duration: '30-45 min',
          coords: [41.0082, 28.9784],
        },
        {
          title: 'Welcome',
          desc: 'Embarkation and drinks',
          icon: 'glass-water',
          duration: '20 min',
          coords: [41.0337, 28.9921],
        },
        {
          title: 'Shows',
          desc: 'Belly dance and folk shows',
          icon: 'music',
          type: 'pin-location',
          duration: '120 min',
          coords: [41.041, 29.01],
        },
      ],
    },
    {
      title: 'SeaLand Ricos Private Private Yacht',
      slug: 'sealand-ricos-private-yacht',
      price: 250,
      mainImage: '/fotolar/2.jpg',
      sideImages: ['/fotolar/3.jpg', '/fotolar/4.jpg'],
      images: ['/fotolar/2.jpg'],
      gallery: [],
      durationText: '2-4 Hours',
      durationHours: 3,
      rating: 5.0,
      reviewCount: 420,
      category: 'Private Yachts',
      location: 'Istanbul',
      badge: 'Premium',
      highlights: [
        'Fully private for your group',
        'Customizable route',
        'Experienced VIP service',
        'Complimentary snacks',
      ],
      itinerary: [
        {
          title: 'VIP Meet',
          desc: 'Meet at central pier',
          icon: 'user-check',
          type: 'pin-start',
          duration: 'Flex',
          coords: [41.0337, 28.9921],
        },
        {
          title: 'Cruising',
          desc: 'Custom route along Bosphorus',
          icon: 'anchor',
          duration: '90 min',
          coords: [41.045, 29.015],
        },
      ],
    },
    {
      title: 'Morning Bosphorus Cruise Tour',
      slug: 'morning-bosphorus-cruise-tour',
      price: 35,
      mainImage: '/fotolar/3.jpg',
      sideImages: ['/fotolar/1.jpg', '/fotolar/2.jpg'],
      images: ['/fotolar/3.jpg'],
      gallery: [],
      durationText: '2 Hours',
      durationHours: 2,
      rating: 4.7,
      reviewCount: 840,
      category: 'City Tours',
      location: 'Istanbul',
      badge: 'Early Bird',
      highlights: ['Morning breeze', 'Live guided tour'],
      itinerary: [],
    },
    {
      title: 'Istanbul Full Day Old City & Bosphorus',
      slug: 'istanbul-full-day-old-city-bosphorus',
      price: 85,
      mainImage: '/fotolar/6.jpg',
      sideImages: ['/fotolar/7.jpg', '/fotolar/8.jpg'],
      images: ['/fotolar/6.jpg'],
      gallery: [],
      durationText: '8 Hours',
      durationHours: 8,
      rating: 4.9,
      reviewCount: 2100,
      category: 'City Tours',
      location: 'Istanbul',
      badge: 'All-Inclusive',
      highlights: ['Hagia Sophia & Blue Mosque'],
      itinerary: [],
    },
    {
      title: 'Afternoon Bosphorus Cruise Tour',
      slug: 'afternoon-bosphorus-cruise-tour',
      price: 40,
      mainImage: '/fotolar/1.jpg',
      sideImages: ['/fotolar/2.jpg', '/fotolar/3.jpg'],
      images: ['/fotolar/1.jpg'],
      gallery: [],
      durationText: '2 Hours',
      durationHours: 2,
      rating: 4.6,
      reviewCount: 620,
      category: 'City Tours',
      location: 'Istanbul',
      badge: 'Daily',
      highlights: ['Afternoon break', 'Historical monuments'],
      itinerary: [],
    },
    {
      title: 'Istanbul Princes Islands Tour + Lunch',
      slug: 'istanbul-princes-islands-tour-lunch',
      price: 55,
      mainImage: '/fotolar/5.png',
      sideImages: ['/fotolar/10.jpg', '/fotolar/17.jpg'],
      images: ['/fotolar/5.png'],
      gallery: [],
      durationText: '6 Hours',
      durationHours: 6,
      rating: 4.8,
      reviewCount: 950,
      category: 'City Tours',
      location: 'Istanbul',
      badge: 'Full Day',
      highlights: ['Buyukada escape', 'Seafood lunch'],
      itinerary: [],
    },
    {
      title: 'Green Bursa Tour from Istanbul',
      slug: 'green-bursa-tour-from-istanbul',
      price: 95,
      mainImage: '/fotolar/13.jpg',
      sideImages: ['/fotolar/14.jpg', '/fotolar/15.jpg'],
      images: ['/fotolar/13.jpg'],
      gallery: [],
      durationText: '10 Hours',
      durationHours: 10,
      rating: 4.7,
      reviewCount: 780,
      category: 'City Tours',
      location: 'Bursa',
      badge: 'Nature',
      highlights: ['First Ottoman capital', 'Uludag Mountain'],
      itinerary: [],
    },
  ];

  for (const tour of tourData) {
    const { category, location, itinerary, ...rest } = tour;
    await prisma.tour.upsert({
      where: { slug: tour.slug },
      update: {
        ...rest,
        itinerary: itinerary.length > 0 ? itinerary : undefined,
        categoryId: categories[category],
        locationId: locations[location],
      },
      create: {
        ...rest,
        itinerary: itinerary.length > 0 ? itinerary : undefined,
        categoryId: categories[category],
        locationId: locations[location],
      },
    });
  }
  console.log(`✅ ${tourData.length} tours`);

  // --- 5. ADMIN USER ---
  const adminPassword = await bcrypt.hash('sealandadmin123!', 12);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@sealandtrip.com' },
    update: { password: adminPassword, role: 'ADMIN' },
    create: {
      name: 'Master Admin',
      email: 'admin@sealandtrip.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin user (admin@sealandtrip.com)');

  const customerPassword = await bcrypt.hash('sealandcustomer123!', 12);
  const customerUser = await prisma.user.upsert({
    where: { email: 'customer@sealandtrip.com' },
    update: { password: customerPassword, role: 'CUSTOMER' },
    create: {
      name: 'E2E Customer',
      email: 'customer@sealandtrip.com',
      password: customerPassword,
      role: 'CUSTOMER',
    },
  });
  console.log('Seeded customer user (customer@sealandtrip.com)');

  const staffSeedUsers = [
    { name: 'Operations Lead', email: 'ops@sealandtrip.com', role: 'OPERATIONS_MANAGER' as const },
    { name: 'Support Agent', email: 'support@sealandtrip.com', role: 'SUPPORT_AGENT' as const },
    { name: 'Finance Viewer', email: 'finance@sealandtrip.com', role: 'FINANCE_VIEWER' as const },
    { name: 'Content Manager', email: 'content@sealandtrip.com', role: 'CONTENT_MANAGER' as const },
    { name: 'Field Guide', email: 'guide@sealandtrip.com', role: 'GUIDE' as const },
  ];

  for (const user of staffSeedUsers) {
    const password = await bcrypt.hash('sealandstaff123!', 12);

    await prisma.user.upsert({
      where: { email: user.email },
      update: { password, role: user.role, name: user.name },
      create: {
        name: user.name,
        email: user.email,
        password,
        role: user.role,
      },
    });
  }
  console.log(`âœ… ${staffSeedUsers.length} supporting staff users`);

  await prisma.notification.deleteMany({
    where: {
      OR: [
        {
          userId: adminUser.id,
          type: {
            in: ['SYSTEM', 'BOOKING_CONFIRMED', 'PROMO'],
          },
        },
        {
          userId: customerUser.id,
          type: 'SYSTEM',
        },
      ],
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: adminUser.id,
        type: 'SYSTEM',
        title: 'Homepage draft published',
        message: 'The latest homepage draft is live and ready for traffic monitoring.',
        actionUrl: '/admin/homepage',
        read: false,
      },
      {
        userId: adminUser.id,
        type: 'BOOKING_CONFIRMED',
        title: 'Pending bookings need review',
        message: 'A fresh batch of pending bookings is waiting in operations.',
        actionUrl: '/admin/bookings?status=PENDING',
        read: false,
      },
      {
        userId: adminUser.id,
        type: 'PROMO',
        title: 'Review sync completed',
        message: 'External reviews were synced successfully and are ready for moderation.',
        actionUrl: '/admin/reviews',
        read: true,
      },
      {
        userId: customerUser.id,
        type: 'SYSTEM',
        title: 'Thanks for booking with SeaLand',
        message: 'Your customer notification feed is active for checkout flows.',
        actionUrl: '/bookings',
        read: false,
      },
    ],
  });
  console.log('âœ… Notifications seeded');

  const featureFlagsData = [
    {
      key: 'homepage-hero-experiment',
      name: 'Homepage Hero Experiment',
      description: 'Controlled rollout for a refreshed homepage hero narrative.',
      variants: ['control', 'story-led'],
      allocation: { control: 50, 'story-led': 50 },
      isActive: true,
      targetAudience: { country: 'TR', channel: 'organic' },
    },
    {
      key: 'checkout-trust-badges',
      name: 'Checkout Trust Badges',
      description: 'Experiment for checkout trust messaging near the payment step.',
      variants: ['control', 'trust-badges'],
      allocation: { control: 70, 'trust-badges': 30 },
      isActive: false,
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      targetAudience: { locale: 'en', source: 'campaign' },
    },
  ];

  for (const flag of featureFlagsData) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: {
        name: flag.name,
        description: flag.description,
        variants: flag.variants,
        allocation: flag.allocation,
        isActive: flag.isActive,
        startDate: flag.startDate ?? null,
        targetAudience: flag.targetAudience,
      },
      create: {
        key: flag.key,
        name: flag.name,
        description: flag.description,
        variants: flag.variants,
        allocation: flag.allocation,
        isActive: flag.isActive,
        startDate: flag.startDate ?? null,
        targetAudience: flag.targetAudience,
      },
    });
  }
  console.log(`âœ… ${featureFlagsData.length} feature flags`);

  // --- 6. BLOG POSTS ---
  const postsData = [
    {
      title: 'Top 10 Things to Do in Istanbul',
      slug: 'top-10-istanbul',
      status: 'published',
      date: new Date('2024-03-01'),
      image: '/fotolar/8.jpg',
      views: 1240,
      categories: ['Travel Tips'],
      isCornerstone: true,
      metaDescription:
        'Discover the best attractions in Istanbul from the Bosphorus to the Grand Bazaar.',
      focusKeyphrase: 'things to do in Istanbul',
      seoScore: 'good',
      readability: 'good',
      outgoingLinks: 5,
      incomingLinks: 12,
      content: [
        { type: 'image', value: '/fotolar/8.jpg' },
        { type: 'heading', value: '1. Sail the Bosphorus' },
        {
          type: 'text',
          value:
            'The heart of Istanbul is the Bosphorus strait. A sunset cruise is the perfect way to see the city skyline and historical palaces.',
        },
        { type: 'heading', value: '2. Visit Hagia Sophia' },
        {
          type: 'text',
          value: 'A masterpiece of architecture, Hagia Sophia is a must-see for every traveler.',
        },
      ],
    },
    {
      title: 'Luxury Yacht Guide: Bosphorus Dreams',
      slug: 'yacht-guide',
      status: 'draft',
      date: new Date('2024-03-02'),
      image: null,
      views: 0,
      categories: ['Luxury'],
      isCornerstone: false,
      metaDescription: 'How to choose the perfect private yacht for your Bosphorus cruise.',
      focusKeyphrase: 'luxury yacht Bosphorus',
      seoScore: 'ok',
      readability: 'needs_improvement',
      outgoingLinks: 2,
      incomingLinks: 3,
      content: [
        { type: 'heading', value: 'Choosing Your Vessel' },
        {
          type: 'text',
          value:
            'From intimate 2-person yachts to large celebration vessels, here is what to look for.',
        },
      ],
    },
  ];

  for (const post of postsData) {
    await prisma.post.upsert({
      where: { slug: post.slug },
      update: {
        title: post.title,
        content: post.content,
        status: post.status,
        image: post.image,
        views: post.views,
        categories: post.categories,
        isCornerstone: post.isCornerstone,
        metaDescription: post.metaDescription,
        focusKeyphrase: post.focusKeyphrase,
        seoScore: post.seoScore,
        readability: post.readability,
        outgoingLinks: post.outgoingLinks,
        incomingLinks: post.incomingLinks,
      },
      create: post,
    });
  }
  console.log(`✅ ${postsData.length} blog posts`);

  // --- 7. GALLERY IMAGES ---
  const fotolarFiles = [
    '0ca57e95c2784fcb1ca9760204a9c5d9f0e52ca34d7913c4a86741d18c3631ce.webp',
    '28ac0564a52bebe5d2fde4336913c0686b28642c47f173a1d564cef570c75323.avif',
    '30456fc1820c8258ae05d5724f6bafe821a001fe6dd87b9ec853bd23dab59990.avif',
    '305860066b7404451cc92f9681189dfe981756be9af887311c42222972478451.avif',
    '3e29cfaae692dd0ffb9f6e37db3797f3cf5dbfc8a4fea0ebcda869d75e8331c4.avif',
    '5.png',
    '600aa026883d6996b7cde36c99e3dde42a3acc0393602c2005257252ddad8638.avif',
    '67e41598e438f9daec6177ee13bd032e2afd5da7e5b7aca336adbf7feefc0d99.avif',
    '69d648c474f480e41f0754eae0791f937b2e610dcaf4f18606f09b4cda1e2d9d.avif',
    '728640879c3910bff5ed88650c8821a155c2c615beff509e243ef630b9a7709e.avif',
    '7462d1c46f867e7377e8360953f794411f127afc71c99f818c9bd205b295bc6b.avif',
    '7817c32631c161c230a939d32acd538446226219f151edc6e7c95134232fa858.avif',
    '7af72e7a83a9e9e1c2d9adf337e10d45eff6c2375ee62ae40f0386c3896b406f.avif',
    '8f528560d49746cfc5ba3c49712ee654a0ddf2f5d02fb6bd7a8fcdfd814e77fb.avif',
    '93a79a9aa6ccb633e331c66cebf8abdabe01ed0700675d736cc0affc500e9387.avif',
    'b07e2919ae3766e0926d9bbd08f3475006f9f3c4c622cf7358730dc496799d39.avif',
    'b530ac98f6a65e24b00baa341d6c78b599d101604a98fbb108bd2c22d70df6b4.avif',
    'bbe3a860c3c31aaf5d0b6de373ac1c9ed64364e5f7a9e25a5e4e117166988535.avif',
    'c9dd0163e9567e25c3434bcc4368fabc2d82b767275238567330b7dae77c91b9.avif',
    'cea26d57dc6daa7addb4611a5387a3eaae1e69f1aae095a1aae2bb30500a636e.avif',
    'ced8bb231818be6a24c060b8d5b33df6f5adb85fac978f2bb3a239b2b65786ff.avif',
    'f3f69db0e2168e4bf3dc326ba4a5d2e199fc99c31ad9b5d20206c80fdd41f7ce.avif',
    ...Array.from({ length: 45 }, (_, i) => `${i + 1}.jpg`),
  ];

  const galleryEntries: { url: string; category: string; orderIndex: number }[] = [
    ...fotolarFiles.map((f, i) => ({ url: `/fotolar/${f}`, category: 'fotolar', orderIndex: i })),
    {
      url: '/uploads/5a831e446f566ee36833e6decf2c9305.webp',
      category: 'uploads',
      orderIndex: fotolarFiles.length,
    },
    {
      url: '/uploads/ea4a09d802ccd8818b704ace584775df.webp',
      category: 'uploads',
      orderIndex: fotolarFiles.length + 1,
    },
  ];

  let galleryCount = 0;
  for (const entry of galleryEntries) {
    await prisma.galleryImage.upsert({
      where: { url: entry.url },
      update: { orderIndex: entry.orderIndex, category: entry.category },
      create: {
        url: entry.url,
        alt: entry.url.split('/').pop() ?? '',
        category: entry.category,
        orderIndex: entry.orderIndex,
      },
    });
    galleryCount++;
  }
  console.log(`✅ ${galleryCount} gallery images`);

  // --- 8. SITE SETTINGS ---
  await prisma.siteSetting.createMany({
    skipDuplicates: true,
    data: [
      { key: 'hero_title', value: 'Find unforgettable experiences across Istanbul and Turkey' },
      {
        key: 'hero_subtitle',
        value:
          'Search, compare, and book curated tours, cruises, and cultural activities in minutes.',
      },
      { key: 'hero_gallery_category', value: 'fotolar' },
      { key: 'site_name', value: 'SeaLand Trip' },
      { key: 'contact_email', value: 'info@sealandtrip.com' },
      { key: 'whatsapp_number', value: '+905439366370' },
      { key: 'phone_number', value: '+905439366370' },
      {
        key: 'tripadvisor_url',
        value:
          'https://www.tripadvisor.com/Attraction_Review-g293974-d23335315-Reviews-SeaLand_Trip-Istanbul.html',
      },
      { key: 'tursab_license', value: '9362' },
      { key: 'default_currency', value: 'TRY' },
      { key: 'meta_description', value: '' },
      { key: 'gtm_id', value: '' },
      { key: 'ga_id', value: '' },
    ],
  });
  console.log('✅ Site settings seeded');

  console.log('\n🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
