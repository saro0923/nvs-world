// ─────────────────────────────────────────────────────────────
// SHOP SETTINGS: edit these to match your shop.
// ─────────────────────────────────────────────────────────────
export const shop = {
  name: 'NVS EXOTICS',

  // One line under the page title on the front page. Leave empty to hide.
  tagline: 'Food, toys and care for dogs, cats, birds, fish and small pets.',

  // Town or city, shown in the footer and the brands section. Leave empty to hide.
  city: '',

  // Shop logo shown in the top bar and footer (put the file in /public/brand).
  // Leave empty to show the shop name only.
  logo: '/brand/nvs-logo.webp',

  // WhatsApp Business number WITH country code, e.g. '+91 98765 43210'.
  // Leave empty to turn ordering off (the site shows a message instead).
  whatsappNumber: '+91 63748 06636',

  // Currency for prices: 'INR', 'USD', 'AED', ...
  currency: 'INR',

  // Full website address once it's live (used in WhatsApp product links).
  // Leave empty to use whatever address the site is opened from.
  siteUrl: 'https://nvs-world.sarosure2330.workers.dev',

  // Shown in the footer. Leave any of these empty to hide them.
  address: '',
  mapsUrl: '', // "Get directions" link
  phone: '+91 63748 06636',
  openingHours: '', // e.g. 'Mon–Sun: 9:00 AM – 9:00 PM'
  email: '',

  // Social links shown in the top bar and footer, e.g.
  // { label: 'Instagram', url: 'https://www.instagram.com/yourshop/' }
  socialLinks: [{ label: 'Instagram', url: 'https://www.instagram.com/nvs_exotics_tn_55/' }],

  // Brands you sell, shown in the "Brands available" section above the footer.
  // Logos go in /public/brand. Leave logo empty to show the name as text.
  // Leave the list empty to hide the section.
  brands: [
    { name: 'Pedigree', logo: '' },
    { name: 'Royal Canin', logo: '' },
    { name: 'Whiskas', logo: '' },
    { name: 'Drools', logo: '' },
    { name: 'Taiyo', logo: '' },
  ],
}
