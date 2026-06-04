import { connectDatabase, disconnectDatabase } from '../config/database';
import { config } from '../config/env';
import { Category } from '../models/Category';
import { Clinic } from '../models/Clinic';
import { User, hashPassword } from '../models/User';
import { logger } from '../utils/logger';

/**
 * Idempotent development seed: an admin user, the core categories,
 * and a handful of promoted + standard clinics in both languages.
 */
async function seed(): Promise<void> {
  await connectDatabase();

  logger.info('Clearing existing collections...');
  await Promise.all([Clinic.deleteMany({}), Category.deleteMany({}), User.deleteMany({})]);

  logger.info('Seeding admin user...');
  await User.create({
    email: config.adminEmail,
    name: 'Platform Administrator',
    role: 'admin',
    passwordHash: await hashPassword(config.adminPassword),
  });

  logger.info('Seeding categories...');
  const categories = await Category.create([
    { slug: 'dental', name: { en: 'Dental', ar: 'الأسنان' }, icon: 'dentistry', order: 1 },
    { slug: 'dermatology', name: { en: 'Dermatology', ar: 'الجلدية' }, icon: 'spa', order: 2 },
    { slug: 'pediatrics', name: { en: 'Pediatrics', ar: 'الأطفال' }, icon: 'child_care', order: 3 },
    { slug: 'ophthalmology', name: { en: 'Ophthalmology', ar: 'العيون' }, icon: 'visibility', order: 4 },
  ]);

  const dental = categories[0];
  const derma = categories[1];

  // Mon–Sat 09:00–21:00, Sunday closed — a sensible clinic default.
  const standardHours = (
    [
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
      'sunday',
    ] as const
  ).map((day) => ({
    day,
    open: '09:00',
    close: day === 'sunday' ? '00:00' : '21:00',
    closed: day === 'sunday',
  }));

  logger.info('Seeding clinics...');
  await Clinic.create([
    {
      name: { en: 'Bright Smile Dental Center', ar: 'مركز الابتسامة المشرقة للأسنان' },
      description: {
        en: 'Comprehensive dental care with state-of-the-art equipment and gentle specialists who make every visit comfortable.',
        ar: 'رعاية أسنان شاملة بأحدث المعدات وأطباء متخصصين بلطف يجعلون كل زيارة مريحة.',
      },
      category: dental._id,
      city: { en: 'Riyadh', ar: 'الرياض' },
      address: { en: 'King Fahd Rd, Al Olaya, Riyadh', ar: 'طريق الملك فهد، العليا، الرياض' },
      coverImage: 'https://images.unsplash.com/photo-1606811841689-23dfddce3f63?w=1200',
      gallery: [
        { url: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=1200' },
        { url: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=1200' },
        { url: 'https://images.unsplash.com/photo-1609840114035-3c981b782dfe?w=1200' },
      ],
      services: [
        { name: { en: 'Dental Cleaning', ar: 'تنظيف الأسنان' }, price: 250, durationMinutes: 45 },
        { name: { en: 'Teeth Whitening', ar: 'تبييض الأسنان' }, price: 600, durationMinutes: 60 },
        { name: { en: 'Dental Implant', ar: 'زراعة الأسنان' }, price: 3500, durationMinutes: 90 },
      ],
      links: { website: 'https://example.com', whatsapp: '+966500000001', phone: '+966112223333' },
      openingHours: standardHours,
      rating: 4.8,
      reviewsCount: 1284,
      currency: 'SAR',
      isPromoted: true,
      promotionLabel: { en: '30% off cleaning', ar: 'خصم 30٪ على التنظيف' },
    },
    {
      name: { en: 'Derma Glow Clinic', ar: 'عيادة ديرما جلو' },
      description: {
        en: 'Advanced dermatology and aesthetic treatments tailored to your skin by board-certified specialists.',
        ar: 'علاجات الجلدية والتجميل المتقدمة المصممة خصيصًا لبشرتك على يد أخصائيين معتمدين.',
      },
      category: derma._id,
      city: { en: 'Jeddah', ar: 'جدة' },
      address: { en: 'Tahlia St, Al Andalus, Jeddah', ar: 'شارع التحلية، الأندلس، جدة' },
      coverImage: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1200',
      gallery: [
        { url: 'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?w=1200' },
        { url: 'https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?w=1200' },
      ],
      services: [
        { name: { en: 'Skin Consultation', ar: 'استشارة جلدية' }, price: 150, durationMinutes: 30 },
        { name: { en: 'Hydrafacial', ar: 'هيدرافيشل' }, price: 450, durationMinutes: 60 },
        { name: { en: 'Laser Hair Removal', ar: 'إزالة الشعر بالليزر' }, price: 800, durationMinutes: 45 },
      ],
      links: { website: 'https://example.com', whatsapp: '+966500000002' },
      openingHours: standardHours,
      rating: 4.6,
      reviewsCount: 932,
      currency: 'SAR',
      isPromoted: true,
      promotionLabel: { en: 'Free consultation', ar: 'استشارة مجانية' },
    },
    {
      name: { en: 'City Dental Studio', ar: 'استوديو المدينة للأسنان' },
      description: {
        en: 'Family-friendly dentistry in the heart of the city with flexible evening appointments.',
        ar: 'طب أسنان مناسب للعائلة في قلب المدينة مع مواعيد مسائية مرنة.',
      },
      category: dental._id,
      city: { en: 'Dammam', ar: 'الدمام' },
      address: { en: 'Prince Mohammed St, Dammam', ar: 'شارع الأمير محمد، الدمام' },
      coverImage: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=1200',
      gallery: [
        { url: 'https://images.unsplash.com/photo-1606811841689-23dfddce3f63?w=1200' },
      ],
      services: [
        { name: { en: 'Checkup & Consultation', ar: 'فحص واستشارة' }, price: 120, durationMinutes: 30 },
        { name: { en: 'Filling', ar: 'حشوة' }, price: 280, durationMinutes: 40 },
      ],
      links: { whatsapp: '+966500000003', phone: '+966138889999' },
      openingHours: standardHours,
      rating: 4.2,
      reviewsCount: 417,
      currency: 'SAR',
      isPromoted: false,
    },
  ]);

  logger.info('Seed complete.');
  await disconnectDatabase();
  process.exit(0);
}

seed().catch((error) => {
  logger.error('Seed failed', error);
  process.exit(1);
});
