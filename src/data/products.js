// ─────────────────────────────────────────────────────────────
// SAMPLE PET PRODUCTS: shown only when the site is built with VITE_CATALOG_MODE=sample.
// Otherwise the shop shows the products added in the admin page (/admin),
// which are stored in Cloudflare D1 with their photos in Cloudflare R2.
//
// Notes for editing this file by hand:
// - Put photos in /public/images and reference them as '/images/<file>'.
//   The first photo is the main one. Every photo needs alt text.
// - slug: the product page address, /products/<slug>. Unique, lowercase, dashes.
// - code: your own unique product code.
// - price: number only, in the currency set in shop.js.
// - originalPrice: (optional) old price, shown struck out with the % off.
// - petType: 'dog' | 'cat' | 'bird' | 'fish' | 'small-pet' | null (suits all pets).
// - variants: choices the customer picks before ordering (size, flavour, colour).
// - soldOut: true turns the WhatsApp button off.
//
// The products below are SAMPLES with drawn illustrations, not real inventory.
// ─────────────────────────────────────────────────────────────

export const categories = [
  { slug: 'food', name: 'Food' },
  { slug: 'toys', name: 'Toys' },
  { slug: 'accessories', name: 'Accessories' },
  { slug: 'aquarium', name: 'Aquarium' },
]

export const products = [
  {
    id: 'sample-1',
    slug: 'adult-dog-food-chicken',
    name: 'Adult Dog Food, Chicken & Rice',
    code: 'NVS-DF01',
    price: 1450,
    originalPrice: 1699,
    category: 'food',
    petType: 'dog',
    brand: 'Sample Brand',
    packSize: '3 kg',
    ageGroup: 'Adult',
    images: [
      { src: '/images/dog-food-chicken.svg', alt: 'Dog food bag, chicken (sample illustration)' },
      { src: '/images/dog-food-lamb.svg', alt: 'Dog food bag, lamb (sample illustration)' },
    ],
    variants: [{ name: 'Chicken & Rice' }, { name: 'Lamb & Rice' }],
    description: 'Sample product. Complete dry food for adult dogs of all breeds.',
    soldOut: false,
  },
  {
    id: 'sample-2',
    slug: 'kitten-food-tuna',
    name: 'Kitten Food, Ocean Tuna',
    code: 'NVS-CF02',
    price: 520,
    category: 'food',
    petType: 'cat',
    brand: 'Sample Brand',
    packSize: '1.2 kg',
    ageGroup: 'Kitten',
    images: [{ src: '/images/cat-food-tuna.svg', alt: 'Cat food bag, tuna (sample illustration)' }],
    variants: [],
    description: 'Sample product. Crunchy kibble sized for kittens up to 12 months.',
    soldOut: false,
  },
  {
    id: 'sample-3',
    slug: 'nylon-chew-bone',
    name: 'Nylon Chew Bone',
    code: 'NVS-T03',
    price: 299,
    category: 'toys',
    petType: 'dog',
    images: [{ src: '/images/chew-bone.svg', alt: 'Chew bone toy (sample illustration)' }],
    variants: [{ name: 'Small' }, { name: 'Medium' }, { name: 'Large' }],
    description: 'Sample product. A tough chew toy that helps keep teeth clean.',
    soldOut: false,
  },
  {
    id: 'sample-4',
    slug: 'adjustable-collar-with-tag',
    name: 'Adjustable Collar with Name Tag',
    code: 'NVS-A04',
    price: 349,
    category: 'accessories',
    petType: 'dog',
    images: [
      { src: '/images/collar-red.svg', alt: 'Red dog collar with tag (sample illustration)' },
      { src: '/images/collar-blue.svg', alt: 'Blue dog collar with tag (sample illustration)' },
    ],
    variants: [
      { name: 'Red', hex: '#C23B3B' },
      { name: 'Blue', hex: '#2E5FA8' },
    ],
    description: 'Sample product. Soft padded collar with a quick-release buckle.',
    soldOut: false,
  },
  {
    id: 'sample-5',
    slug: 'cat-scratching-post',
    name: 'Cat Scratching Post',
    code: 'NVS-A05',
    price: 899,
    category: 'accessories',
    petType: 'cat',
    images: [{ src: '/images/cat-scratcher.svg', alt: 'Cat scratching post (sample illustration)' }],
    variants: [],
    description: 'Sample product. Sisal-wrapped post with a hanging toy.',
    soldOut: false,
  },
  {
    id: 'sample-6',
    slug: 'tropical-fish-flakes',
    name: 'Tropical Fish Flakes',
    code: 'NVS-AQ06',
    price: 180,
    category: 'aquarium',
    petType: 'fish',
    packSize: '100 g',
    images: [{ src: '/images/fish-food.svg', alt: 'Fish food tub (sample illustration)' }],
    variants: [],
    description: 'Sample product. Daily flake food for tropical aquarium fish.',
    soldOut: false,
  },
  {
    id: 'sample-7',
    slug: 'budgie-seed-mix',
    name: 'Budgie Seed Mix',
    code: 'NVS-BF07',
    price: 240,
    category: 'food',
    petType: 'bird',
    packSize: '1 kg',
    images: [{ src: '/images/bird-seed.svg', alt: 'Bird seed bag (sample illustration)' }],
    variants: [],
    description: 'Sample product. Millet and seed blend for budgies and small birds.',
    soldOut: false,
  },
  {
    id: 'sample-8',
    slug: 'squeaky-rubber-ball',
    name: 'Squeaky Rubber Ball',
    code: 'NVS-T08',
    price: 199,
    category: 'toys',
    petType: null,
    images: [{ src: '/images/rubber-ball.svg', alt: 'Rubber ball toy (sample illustration)' }],
    variants: [],
    description: 'Sample product. Bouncy squeaky ball for fetch.',
    soldOut: true,
  },
]
