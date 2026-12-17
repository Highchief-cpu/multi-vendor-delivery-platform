import { MEDIA_ASSETS } from '@/src/assets/media';
import { CategoryInfo, DeliveryLocation } from '@/src/types/marketplace';

export const MARKETPLACE_CONFIG = {
  brandName: 'MarketHub',
  tagline: 'Neighbourhood food, fresh groceries, and daily essentials—ordered direct.',
  currencySymbol: '₦',
  currencyLocale: 'en-NG',
  supportEmail: 'hello@markethub.ng',
  heroImage: MEDIA_ASSETS.heroMarketplaceLagos,
};

export const MARKETPLACE_CATEGORIES: CategoryInfo[] = [
  {
    id: 'restaurants',
    name: 'Restaurants',
    shortDescription: 'Local kitchens, smoky rice dishes & grills',
  },
  {
    id: 'fast-food',
    name: 'Fast Food',
    shortDescription: 'Smash burgers, wraps & crispy chicken',
  },
  {
    id: 'supermarkets',
    name: 'Supermarkets',
    shortDescription: 'Household staples, dairy & pantry goods',
  },
  {
    id: 'bakeries',
    name: 'Bakeries',
    shortDescription: 'Fresh sourdough, pastries & warm loaves',
  },
  {
    id: 'drinks',
    name: 'Drinks & Beverages',
    shortDescription: 'Chilled zobo, juices & specialty coffee',
  },
  {
    id: 'groceries',
    name: 'Grocery Stores',
    shortDescription: 'Farm-fresh produce, yams & spices',
  },
];

export const DELIVERY_LOCATIONS: DeliveryLocation[] = [
  {
    id: 'lekki-1',
    area: 'Lekki Phase 1',
    city: 'Lagos',
    label: 'Lekki Phase 1, Lagos',
  },
  {
    id: 'victoria-island',
    area: 'Victoria Island',
    city: 'Lagos',
    label: 'Victoria Island, Lagos',
  },
  {
    id: 'ikoyi',
    area: 'Ikoyi',
    city: 'Lagos',
    label: 'Ikoyi, Lagos',
  },
  {
    id: 'ikeja-gra',
    area: 'Ikeja GRA',
    city: 'Lagos',
    label: 'Ikeja GRA, Lagos',
  },
  {
    id: 'yaba',
    area: 'Yaba',
    city: 'Lagos',
    label: 'Yaba, Lagos',
  },
  {
    id: 'surulere',
    area: 'Surulere',
    city: 'Lagos',
    label: 'Surulere, Lagos',
  },
  {
    id: 'wuse-2',
    area: 'Wuse II',
    city: 'Abuja',
    label: 'Wuse II, Abuja',
  },
  {
    id: 'maitama',
    area: 'Maitama',
    city: 'Abuja',
    label: 'Maitama, Abuja',
  },
];
