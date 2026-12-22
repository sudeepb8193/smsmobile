import type { ReactElement } from 'react';
import {
  Brush,
  Crown,
  Droplets,
  Eye,
  Feather,
  Flame,
  Flower2,
  Footprints,
  Gem,
  Hand,
  Heart,
  Leaf,
  Palette,
  Scissors,
  Smile,
  Sparkles,
  Sun,
  type LucideIcon,
} from 'lucide-react-native';

export interface SalonIconDefinition {
  key: string;
  label: string;
  icon: LucideIcon;
  category: string;
  keywords: readonly string[];
}

/**
 * Curated master catalog of salon category icons aligned with web `IconPicker.jsx`.
 */
export const SALON_ICON_CATALOG: readonly SalonIconDefinition[] = [
  {
    key: 'scissors',
    label: 'Scissors / Shears',
    icon: Scissors,
    category: 'Hair',
    keywords: ['cut', 'hair', 'trim', 'styling', 'barber'],
  },
  {
    key: 'brush',
    label: 'Color Brush',
    icon: Brush,
    category: 'Hair',
    keywords: ['color', 'dye', 'balayage', 'highlight', 'bleach'],
  },
  {
    key: 'droplets',
    label: 'Hydration / Wash',
    icon: Droplets,
    category: 'Hair',
    keywords: ['shampoo', 'wash', 'hydrate', 'moisture', 'rinse'],
  },
  {
    key: 'sparkles',
    label: 'Glow / Glamour',
    icon: Sparkles,
    category: 'Beauty',
    keywords: ['beauty', 'glamour', 'glow', 'highlight', 'special'],
  },
  {
    key: 'flower',
    label: 'Floral / Facial',
    icon: Flower2,
    category: 'Skin',
    keywords: ['facial', 'botanical', 'skin', 'cleanse', 'herbal'],
  },
  {
    key: 'leaf',
    label: 'Organic / Spa Leaf',
    icon: Leaf,
    category: 'Spa',
    keywords: ['spa', 'organic', 'natural', 'ayurveda', 'detox'],
  },
  {
    key: 'flame',
    label: 'Hot Therapy',
    icon: Flame,
    category: 'Spa',
    keywords: ['hot stone', 'sauna', 'steam', 'warm', 'therapy'],
  },
  {
    key: 'palette',
    label: 'Makeup Palette',
    icon: Palette,
    category: 'Makeup',
    keywords: ['makeup', 'artistry', 'foundation', 'eyeshadow', 'contour'],
  },
  {
    key: 'eye',
    label: 'Lashes & Brows',
    icon: Eye,
    category: 'Eyes',
    keywords: ['lashes', 'brows', 'tinting', 'microblading', 'eyes'],
  },
  {
    key: 'hand',
    label: 'Manicure / Nails',
    icon: Hand,
    category: 'Nails',
    keywords: ['manicure', 'nail art', 'gel', 'acrylic', 'hands'],
  },
  {
    key: 'footprints',
    label: 'Pedicure / Feet',
    icon: Footprints,
    category: 'Nails',
    keywords: ['pedicure', 'feet', 'reflexology', 'foot care', 'callus'],
  },
  {
    key: 'feather',
    label: 'Delicate / Waxing',
    icon: Feather,
    category: 'Body',
    keywords: ['waxing', 'threading', 'gentle', 'laser', 'epilation'],
  },
  {
    key: 'sun',
    label: 'Tan / Sunshine',
    icon: Sun,
    category: 'Skin',
    keywords: ['tanning', 'bronze', 'glow', 'sun', 'brightening'],
  },
  {
    key: 'heart',
    label: 'Bridal & Wellness',
    icon: Heart,
    category: 'Packages',
    keywords: ['bridal', 'groom', 'wellness', 'love', 'pamper'],
  },
  {
    key: 'crown',
    label: 'VIP / Luxury',
    icon: Crown,
    category: 'Luxury',
    keywords: ['vip', 'royal', 'luxury', 'premium', 'executive'],
  },
  {
    key: 'gem',
    label: 'Diamond / Peels',
    icon: Gem,
    category: 'Luxury',
    keywords: ['diamond', 'microdermabrasion', 'crystals', 'exquisite'],
  },
  {
    key: 'smile',
    label: 'Smile / Esthetics',
    icon: Smile,
    category: 'Face',
    keywords: ['smile', 'face', 'teeth', 'whitening', 'express'],
  },
];

export function renderCategoryIcon(
  iconKey: string | null | undefined,
  size = 18,
  color = '#7E22CE',
): ReactElement {
  const match = SALON_ICON_CATALOG.find((item) => item.key === iconKey);
  const IconComp = match?.icon ?? Scissors;
  return <IconComp size={size} color={color} />;
}
