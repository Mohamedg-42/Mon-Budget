import {
  Car,
  Film,
  GraduationCap,
  HeartPulse,
  Home,
  ShoppingBag,
  Smartphone,
  Tag,
  Users,
  Utensils,
  Zap,
} from 'lucide-react';

interface CategoryIconProps {
  category: string;
  size?: number;
}

export function CategoryIcon({ category, size = 17 }: CategoryIconProps) {
  const props = { size, strokeWidth: 1.75 };
  switch (category) {
    case 'Alimentation':
      return <Utensils {...props} />;
    case 'Transport':
      return <Car {...props} />;
    case 'Logement':
      return <Home {...props} />;
    case 'Santé':
      return <HeartPulse {...props} />;
    case 'Communication':
      return <Smartphone {...props} />;
    case 'Loisirs':
      return <Film {...props} />;
    case 'Famille':
      return <Users {...props} />;
    case 'Shopping':
      return <ShoppingBag {...props} />;
    case 'Études':
      return <GraduationCap {...props} />;
    case 'Factures':
      return <Zap {...props} />;
    default:
      return <Tag {...props} />;
  }
}
