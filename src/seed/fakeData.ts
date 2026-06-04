import { connectDatabase, disconnectDatabase } from '../config/database';
import { Category, type CategoryDocument } from '../models/Category';
import { Clinic, type IClinic } from '../models/Clinic';
import type { ICoordinates, IOpeningHours, ITeamMember } from '../models/Clinic';
import { Review, recomputeClinicRating } from '../models/Review';
import { logger } from '../utils/logger';

/**
 * Additive fake-data generator. Unlike `seed.ts`, this does NOT wipe any
 * collection — it ensures a base set of categories exists and then appends
 * a batch of realistic, varied clinics. Safe to run multiple times (clinics
 * with a name that already exists are skipped).
 *
 *   npx ts-node src/seed/fakeData.ts
 */

const WEEKDAYS: IOpeningHours['day'][] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

function hours(closeTime = '21:00'): IOpeningHours[] {
  return WEEKDAYS.map((day) => ({
    day,
    open: '09:00',
    close: day === 'sunday' ? '00:00' : closeTime,
    closed: day === 'sunday',
  }));
}

// Approximate city-centre coordinates for the embedded map.
const CITY_COORDS: Record<string, ICoordinates> = {
  Riyadh: { lat: 24.7136, lng: 46.6753 },
  Jeddah: { lat: 21.4858, lng: 39.1925 },
  Dammam: { lat: 26.4207, lng: 50.0888 },
  Mecca: { lat: 21.3891, lng: 39.8579 },
};

const AVATARS = [
  'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200',
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=200',
  'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=200',
  'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200',
  'https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=200',
];

function teamFor(titleEn: string, titleAr: string): ITeamMember[] {
  const members: Array<{
    name: string;
    rating: number;
    years: number;
    specialties: string[];
    bioEn: string;
    bioAr: string;
  }> = [
    {
      name: 'Dr. Khalid Al-Harbi',
      rating: 5,
      years: 14,
      specialties: ['Cosmetic care', 'Consultation', 'Advanced treatments'],
      bioEn:
        'Dr. Khalid is a senior consultant with over a decade of experience, known for a gentle approach and meticulous attention to detail.',
      bioAr:
        'الدكتور خالد استشاري أول يتمتع بخبرة تزيد عن عشر سنوات، معروف بأسلوبه اللطيف ودقته العالية.',
    },
    {
      name: 'Dr. Sara Al-Otaibi',
      rating: 4.9,
      years: 9,
      specialties: ['Preventive care', 'Patient education', 'Follow-up'],
      bioEn:
        'Dr. Sara focuses on preventive care and patient education, making every visit comfortable and informative.',
      bioAr:
        'تركز الدكتورة سارة على الرعاية الوقائية وتثقيف المرضى، لتجعل كل زيارة مريحة وغنية بالمعلومات.',
    },
    {
      name: 'Dr. Omar Nasser',
      rating: 4.8,
      years: 7,
      specialties: ['Modern techniques', 'Diagnostics', 'Aftercare'],
      bioEn:
        'Dr. Omar specializes in modern techniques and accurate diagnostics, with a friendly and reassuring manner.',
      bioAr:
        'يتخصص الدكتور عمر في التقنيات الحديثة والتشخيص الدقيق، بأسلوب ودود ومطمئن.',
    },
  ];
  return members.map((member, index) => ({
    name: member.name,
    title: { en: titleEn, ar: titleAr },
    avatar: AVATARS[index % AVATARS.length],
    rating: member.rating,
    bio: { en: member.bioEn, ar: member.bioAr },
    experienceYears: member.years,
    specialties: member.specialties,
  }));
}

const REVIEW_AUTHORS = [
  'Mohammed A.',
  'Noura S.',
  'Abdullah K.',
  'Lama H.',
  'Faisal R.',
  'Reem T.',
  'Yousef M.',
  'Huda N.',
  'Sami D.',
  'Aisha B.',
];

const REVIEW_COMMENTS = [
  'Excellent service and very professional staff. Highly recommend!',
  'Clean facility and the doctor explained everything clearly.',
  'Friendly team and short waiting time. Will come back.',
  'Great experience from booking to the appointment itself.',
  'The staff were welcoming and the results were great.',
  'Very professional and reasonably priced. Five stars.',
  'Booked through the website, smooth and easy process.',
  'Modern equipment and attentive doctors. Impressed!',
  'Good service overall, would visit again.',
  'Highly skilled team, felt very comfortable throughout.',
];

function buildReviews(clinicId: unknown, count: number): Array<Record<string, unknown>> {
  const reviews: Array<Record<string, unknown>> = [];
  for (let i = 0; i < count; i += 1) {
    // Weight ratings toward 5/4 stars for a realistic, positive distribution.
    const roll = Math.random();
    const rating = roll < 0.6 ? 5 : roll < 0.85 ? 4 : roll < 0.95 ? 3 : 2;
    const daysAgo = Math.floor(Math.random() * 180);
    reviews.push({
      clinic: clinicId,
      author: REVIEW_AUTHORS[(i + Math.floor(Math.random() * 3)) % REVIEW_AUTHORS.length],
      rating,
      comment: REVIEW_COMMENTS[i % REVIEW_COMMENTS.length],
      createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
    });
  }
  return reviews;
}

const COVERS = [
  'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=1200',
  'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200',
  'https://images.unsplash.com/photo-1551076805-e1869033e561?w=1200',
  'https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?w=1200',
  'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?w=1200',
  'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=1200',
  'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200',
  'https://images.unsplash.com/photo-1666214280557-f1b5022eb634?w=1200',
];

async function getCategoryMap(): Promise<Record<string, CategoryDocument>> {
  // Ensure the core specialties exist (idempotent upsert by slug).
  const base = [
    { slug: 'dental', name: { en: 'Dental', ar: 'الأسنان' }, icon: 'dentistry', order: 1 },
    { slug: 'dermatology', name: { en: 'Dermatology', ar: 'الجلدية' }, icon: 'spa', order: 2 },
    { slug: 'pediatrics', name: { en: 'Pediatrics', ar: 'الأطفال' }, icon: 'child_care', order: 3 },
    { slug: 'ophthalmology', name: { en: 'Ophthalmology', ar: 'العيون' }, icon: 'visibility', order: 4 },
    { slug: 'physiotherapy', name: { en: 'Physiotherapy', ar: 'العلاج الطبيعي' }, icon: 'healing', order: 5 },
  ];

  for (const entry of base) {
    await Category.updateOne(
      { slug: entry.slug },
      { $setOnInsert: entry },
      { upsert: true },
    );
  }

  const all = await Category.find();
  return Object.fromEntries(all.map((category) => [category.slug, category]));
}

function buildClinics(categories: Record<string, CategoryDocument>): Partial<IClinic>[] {
  const c = (slug: string) => categories[slug]._id;

  return [
    {
      name: { en: 'Royal Smile Dental Clinic', ar: 'عيادة الابتسامة الملكية للأسنان' },
      description: {
        en: 'Premium cosmetic and general dentistry with same-day crowns and digital scanning.',
        ar: 'طب أسنان تجميلي وعام متميز مع تركيبات في نفس اليوم ومسح رقمي.',
      },
      category: c('dental'),
      city: { en: 'Riyadh', ar: 'الرياض' },
      address: { en: 'Olaya St, Riyadh', ar: 'شارع العليا، الرياض' },
      coverImage: COVERS[5],
      gallery: [{ url: COVERS[0] }, { url: COVERS[2] }],
      services: [
        { name: { en: 'Scaling & Polishing', ar: 'تنظيف وتلميع' }, price: 280, durationMinutes: 45 },
        { name: { en: 'Porcelain Veneer', ar: 'فينير خزفي' }, price: 1500, durationMinutes: 90 },
        { name: { en: 'Root Canal', ar: 'علاج العصب' }, price: 900, durationMinutes: 75 },
      ],
      links: { website: 'https://example.com', whatsapp: '+966500110011', phone: '+966112345678' },
      openingHours: hours('22:00'),
      rating: 4.9,
      reviewsCount: 2143,
      currency: 'SAR',
      isPromoted: true,
      promotionLabel: { en: 'Free whitening', ar: 'تبييض مجاني' },
    },
    {
      name: { en: 'Lumiere Skin & Laser', ar: 'لوميير للجلدية والليزر' },
      description: {
        en: 'Medical dermatology and laser aesthetics led by certified consultants.',
        ar: 'جلدية طبية وتجميل بالليزر بإشراف استشاريين معتمدين.',
      },
      category: c('dermatology'),
      city: { en: 'Jeddah', ar: 'جدة' },
      address: { en: 'Al Rawdah, Jeddah', ar: 'الروضة، جدة' },
      coverImage: COVERS[4],
      gallery: [{ url: COVERS[3] }],
      services: [
        { name: { en: 'Acne Treatment', ar: 'علاج حب الشباب' }, price: 350, durationMinutes: 40 },
        { name: { en: 'Botox (per area)', ar: 'بوتوكس (لكل منطقة)' }, price: 700, durationMinutes: 30 },
        { name: { en: 'Full Face Laser', ar: 'ليزر كامل الوجه' }, price: 950, durationMinutes: 50 },
      ],
      links: { website: 'https://example.com', whatsapp: '+966500220022' },
      openingHours: hours(),
      rating: 4.7,
      reviewsCount: 1320,
      currency: 'SAR',
      isPromoted: true,
      promotionLabel: { en: '20% off first visit', ar: 'خصم 20٪ للزيارة الأولى' },
    },
    {
      name: { en: 'Little Stars Pediatrics', ar: 'عيادة النجوم الصغيرة للأطفال' },
      description: {
        en: 'Friendly pediatric care, vaccinations and growth monitoring for children.',
        ar: 'رعاية أطفال ودودة وتطعيمات ومتابعة النمو للأطفال.',
      },
      category: c('pediatrics'),
      city: { en: 'Riyadh', ar: 'الرياض' },
      address: { en: 'King Abdullah Rd, Riyadh', ar: 'طريق الملك عبدالله، الرياض' },
      coverImage: COVERS[6],
      gallery: [{ url: COVERS[2] }, { url: COVERS[0] }],
      services: [
        { name: { en: 'Consultation', ar: 'استشارة' }, price: 200, durationMinutes: 30 },
        { name: { en: 'Vaccination', ar: 'تطعيم' }, price: 150, durationMinutes: 20 },
      ],
      links: { whatsapp: '+966500330033', phone: '+966113334444' },
      openingHours: hours('20:00'),
      rating: 4.5,
      reviewsCount: 689,
      currency: 'SAR',
      isPromoted: false,
    },
    {
      name: { en: 'ClearVision Eye Center', ar: 'مركز كلير فيجن للعيون' },
      description: {
        en: 'Comprehensive eye exams, LASIK and cataract surgery with modern equipment.',
        ar: 'فحوصات شاملة للعين، الليزك وجراحة المياه البيضاء بأحدث الأجهزة.',
      },
      category: c('ophthalmology'),
      city: { en: 'Dammam', ar: 'الدمام' },
      address: { en: 'King Saud St, Dammam', ar: 'شارع الملك سعود، الدمام' },
      coverImage: COVERS[7],
      gallery: [{ url: COVERS[1] }],
      services: [
        { name: { en: 'Eye Examination', ar: 'فحص العين' }, price: 180, durationMinutes: 30 },
        { name: { en: 'LASIK (both eyes)', ar: 'ليزك (العينين)' }, price: 5500, durationMinutes: 60 },
      ],
      links: { website: 'https://example.com', whatsapp: '+966500440044' },
      openingHours: hours(),
      rating: 4.6,
      reviewsCount: 954,
      currency: 'SAR',
      isPromoted: true,
      promotionLabel: { en: 'Free LASIK screening', ar: 'فحص ليزك مجاني' },
    },
    {
      name: { en: 'MoveWell Physiotherapy', ar: 'موف ويل للعلاج الطبيعي' },
      description: {
        en: 'Sports injury rehab, manual therapy and posture correction programs.',
        ar: 'تأهيل إصابات الرياضة، العلاج اليدوي وبرامج تصحيح الوضعية.',
      },
      category: c('physiotherapy'),
      city: { en: 'Jeddah', ar: 'جدة' },
      address: { en: 'Prince Sultan St, Jeddah', ar: 'شارع الأمير سلطان، جدة' },
      coverImage: COVERS[2],
      gallery: [{ url: COVERS[5] }],
      services: [
        { name: { en: 'Assessment Session', ar: 'جلسة تقييم' }, price: 220, durationMinutes: 45 },
        { name: { en: 'Manual Therapy', ar: 'علاج يدوي' }, price: 300, durationMinutes: 60 },
      ],
      links: { whatsapp: '+966500550055', phone: '+966125556666' },
      openingHours: hours('20:00'),
      rating: 4.8,
      reviewsCount: 412,
      currency: 'SAR',
      isPromoted: false,
    },
    {
      name: { en: 'Pearl Dental Studio', ar: 'استوديو اللؤلؤة للأسنان' },
      description: {
        en: 'Modern family dentistry with gentle care and flexible appointments.',
        ar: 'طب أسنان عائلي حديث برعاية لطيفة ومواعيد مرنة.',
      },
      category: c('dental'),
      city: { en: 'Mecca', ar: 'مكة' },
      address: { en: 'Al Aziziyah, Mecca', ar: 'العزيزية، مكة' },
      coverImage: COVERS[0],
      gallery: [{ url: COVERS[5] }, { url: COVERS[3] }],
      services: [
        { name: { en: 'Checkup', ar: 'فحص' }, price: 120, durationMinutes: 30 },
        { name: { en: 'Whitening', ar: 'تبييض' }, price: 650, durationMinutes: 60 },
      ],
      links: { whatsapp: '+966500660066' },
      openingHours: hours(),
      rating: 4.3,
      reviewsCount: 233,
      currency: 'SAR',
      isPromoted: false,
    },
    {
      name: { en: 'GlowDerma Aesthetics', ar: 'جلو ديرما للتجميل' },
      description: {
        en: 'Skin rejuvenation, hydrafacials and tailored anti-aging plans.',
        ar: 'تجديد البشرة، هيدرافيشل وخطط مكافحة الشيخوخة المخصصة.',
      },
      category: c('dermatology'),
      city: { en: 'Riyadh', ar: 'الرياض' },
      address: { en: 'Al Malqa, Riyadh', ar: 'الملقا، الرياض' },
      coverImage: COVERS[3],
      gallery: [{ url: COVERS[4] }],
      services: [
        { name: { en: 'Hydrafacial', ar: 'هيدرافيشل' }, price: 480, durationMinutes: 60 },
        { name: { en: 'Chemical Peel', ar: 'تقشير كيميائي' }, price: 420, durationMinutes: 45 },
      ],
      links: { website: 'https://example.com', whatsapp: '+966500770077' },
      openingHours: hours('23:00'),
      rating: 4.6,
      reviewsCount: 778,
      currency: 'SAR',
      isPromoted: false,
    },
    {
      name: { en: 'Insight Eye Clinic', ar: 'عيادة إنسايت للعيون' },
      description: {
        en: 'Pediatric and adult ophthalmology with on-site optical shop.',
        ar: 'طب عيون للأطفال والكبار مع محل بصريات داخلي.',
      },
      category: c('ophthalmology'),
      city: { en: 'Jeddah', ar: 'جدة' },
      address: { en: 'Al Hamra, Jeddah', ar: 'الحمراء، جدة' },
      coverImage: COVERS[1],
      gallery: [{ url: COVERS[7] }, { url: COVERS[4] }],
      services: [
        { name: { en: 'Vision Test', ar: 'فحص النظر' }, price: 150, durationMinutes: 25 },
        { name: { en: 'Contact Lens Fitting', ar: 'تركيب عدسات لاصقة' }, price: 300, durationMinutes: 40 },
      ],
      links: { whatsapp: '+966500880088', phone: '+966127778888' },
      openingHours: hours('20:00'),
      rating: 4.4,
      reviewsCount: 341,
      currency: 'SAR',
      isPromoted: false,
    },
  ];
}

async function run(): Promise<void> {
  await connectDatabase();

  const categories = await getCategoryMap();
  const clinics = buildClinics(categories);

  let inserted = 0;
  let updated = 0;
  let reviewsCreated = 0;

  // Upsert by English name so re-runs refresh data rather than duplicating,
  // and enrich each clinic with team, coordinates and reviews.
  // Service grouping labels used to demonstrate the category tabs.
  const SERVICE_GROUPS = [
    { en: 'Featured', ar: 'مميزة' },
    { en: 'Treatments', ar: 'علاجات' },
    { en: 'Packages', ar: 'باقات' },
  ];

  for (const clinic of clinics) {
    const cityEn = clinic.city?.en ?? 'Riyadh';
    clinic.coordinates = CITY_COORDS[cityEn] ?? CITY_COORDS.Riyadh;
    clinic.team = teamFor('Specialist', 'أخصائي');
    // First service is "Featured", the rest are "Treatments" (3rd → "Packages").
    clinic.services = (clinic.services ?? []).map((service, i) => ({
      ...service,
      category: SERVICE_GROUPS[Math.min(i, SERVICE_GROUPS.length - 1)],
    }));

    let doc = await Clinic.findOne({ 'name.en': clinic.name?.en });
    if (doc) {
      doc.set(clinic);
      await doc.save();
      updated += 1;
    } else {
      doc = await Clinic.create(clinic);
      inserted += 1;
    }

    // Regenerate reviews for this clinic, then sync its aggregate rating.
    await Review.deleteMany({ clinic: doc._id });
    const count = 8 + Math.floor(Math.random() * 10); // 8–17 reviews
    await Review.insertMany(buildReviews(doc._id, count));
    await recomputeClinicRating(doc._id);
    reviewsCreated += count;
  }

  logger.info(`Fake data complete — clinics inserted: ${inserted}, updated: ${updated}`);
  logger.info(`Reviews created: ${reviewsCreated}`);
  logger.info(`Total clinics: ${await Clinic.countDocuments()} | Total reviews: ${await Review.countDocuments()}`);

  await disconnectDatabase();
  process.exit(0);
}

run().catch((error) => {
  logger.error('Fake data generation failed', error);
  process.exit(1);
});
