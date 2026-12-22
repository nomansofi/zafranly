import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient, Role, Status } from '../src/generated/prisma-local/client';
import bcrypt from 'bcryptjs';
import path from 'node:path';

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} before running the sample-data seed.`);
  return value;
}

const connectionString = process.env.DATABASE_URL ?? 'file:./dev.db';
const adminEmail = requiredEnv('ADMIN_EMAIL');
const adminPassword = requiredEnv('ADMIN_PASSWORD');

if (process.env.NODE_ENV === 'production') {
  throw new Error('The sample-data seed is for local development only.');
}
if (process.env.ALLOW_DEMO_SEED !== 'true') {
  throw new Error('Set ALLOW_DEMO_SEED=true to explicitly create sample content.');
}
if (!connectionString.startsWith('file:')) {
  throw new Error('Set DATABASE_URL to a file: URL for local SQLite before seeding.');
}

const databaseFile = connectionString.slice('file:'.length);
const databasePath = path.isAbsolute(databaseFile)
  ? databaseFile
  : path.resolve(process.cwd(), 'prisma', databaseFile);
const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: `file:${databasePath}` }, { timestampFormat: 'unixepoch-ms' }),
});

async function main() {
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({ where: { email: adminEmail }, update: {}, create: { email: adminEmail, password: passwordHash, name: 'Zafranly Admin', role: Role.ADMIN } });

  const categoryNames = ['Clothing','Art & Craft','Home Décor','Food','Beauty & Products','Bags & Purses','Jewellery'];
  const categoryImages: Record<string, string> = {
    'Beauty & Products': '/images/categories/saffron-skincare-collection.jpg',
    'Bags & Purses': '/images/categories/kashmiri-embroidered-bags.jpg',
    Jewellery: '/images/categories/kashmiri-jewellery.jpg',
  };
  for (let i = 0; i < categoryNames.length; i++) {
    const name = categoryNames[i];
    const slug = name.toLowerCase().replaceAll(' ','-').replace('&','and');
    const image = categoryImages[name];
    await prisma.category.upsert({
      where: { slug },
      update: image ? { image } : {},
      create: { name, slug, description: `${name} from Jammu & Kashmir`, order: i, showOnHomepage: true, image },
    });
  }

  const categories = await prisma.category.findMany({
    where: { slug: { in: ['food', 'clothing', 'art-and-craft'] } },
    select: { id: true, slug: true },
  });
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category.id]));
  const products = [
    ['Kashmiri Mongra Saffron','kashmiri-mongra-saffron','ZAF-SAF-001',1249,100,'1 g','food'],
    ['Kashmir Walnut Kernels','kashmir-walnut-kernels','ZAF-WAL-001',649,80,'250 g','food'],
    ['Sozni Embroidered Stole','sozni-embroidered-stole','ZAF-PASH-001',2899,25,'Handmade','clothing'],
    ['Papier-Mâché Keepsake Box','papier-mache-keepsake-box','ZAF-CRA-001',1499,30,'Hand-painted','art-and-craft'],
  ] as const;
  for (let i = 0; i < products.length; i++) {
    const [name,slug,sku,price,stock,weight,categorySlug] = products[i];
    const categoryId = categoryBySlug.get(categorySlug);
    if (!categoryId) throw new Error(`Missing sample category: ${categorySlug}`);
    await prisma.product.upsert({
      where: { slug },
      update: { categoryId },
      create: { name,slug,sku,categoryId,price,stock,weight,status:Status.PUBLISHED,featured:i<2,bestseller:i<2 },
    });
  }

  const bannerData = [
    ['What Is Zafranly','The Soul of Kashmir, Delivered.','A marketplace for regional flavours, heritage crafts and products from Jammu & Kashmir.','Explore Zafranly','/shop','/images/brand/cf0dff52-d3d5-4c61-ba48-f56a303f2133.JPG'],
    ['Why Choose Zafranly','Choose With Confidence.','Discover thoughtfully selected products, clear product details and a marketplace built around Kashmir’s makers.','Why Zafranly','/about','/images/brand/b45eae4c-302d-411f-bf8c-b0adc75747ac.JPG'],
    ['Artisan Stories','Every Craft Has a Story.','Meet the people, skills and traditions behind the products.','Meet the Artisans','/artisans','/images/brand/92b5c7bf-e5c4-4bef-9104-975350b2b1d7.JPG'],
    ['Discover Kashmir','Treasures From Our Valley.','Explore saffron, dry fruits, clothing, crafts, home décor and more.','Shop Collections','/shop','/images/brand/e1926baf-4492-4dfb-bd11-c665c8ecdde5.JPG']
  ] as const;
  for(let i=0;i<bannerData.length;i++){const [title,headline,copy,ctaLabel,ctaLink,image]=bannerData[i];await prisma.banner.upsert({where:{id:`banner-${i+1}`},update:{},create:{id:`banner-${i+1}`,title,headline,copy,ctaLabel,ctaLink,desktopImage:image,mobileImage:image,order:i,active:true}})}

  const storyData=[['Our Story','our-story','Our Story','Zafranly brings Kashmir’s makers, growers and craft traditions closer to homes across India.'],['From Kashmir to Your Home','from-kashmir-to-your-home','From Kashmir to Your Home','Every product has a journey — from careful sourcing and making to thoughtful packaging.'],['Meet the Makers','meet-the-makers','Meet the Makers','Meet the artisans and growers preserving the skills of the valley.'],['Product Knowledge','product-knowledge','Product Knowledge','Helpful guides for choosing, using and caring for Kashmiri products.'],['Community Impact','community-impact','Community Impact','Verified initiatives that support local livelihoods and traditions.']] as const;
  for(const [title,slug,type,excerpt] of storyData){await prisma.story.upsert({where:{slug},update:{},create:{title,slug,type,excerpt,content:`<p>${excerpt}</p><p>This sample story will be replaced with approved, editorial content in the admin panel.</p>`,status:Status.PUBLISHED,publishedAt:new Date()}})}

  await prisma.artisan.upsert({where:{slug:'valley-artisan'},update:{},create:{name:'Valley Artisan',slug:'valley-artisan',craft:'Traditional Craft',region:'Jammu & Kashmir',story:'Sample artisan profile. Publish only with the maker’s consent and approved imagery.',consent:true,published:true}});
}
main()
  .catch((error) => {
    console.error('Sample-data seed failed.', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
