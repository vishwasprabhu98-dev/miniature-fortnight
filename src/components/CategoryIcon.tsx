import React from 'react';
import {
  ShoppingCart,
  Repeat,
  Fuel,
  Utensils,
  Home,
  Zap,
  HeartPulse,
  ShoppingBag,
  Car,
  Film,
  Wifi,
  Smartphone,
  GraduationCap,
  Gift,
  Plane,
  Dumbbell,
  Coffee,
  Wallet,
  Tag,
} from 'lucide-react';

interface CategoryIconProps {
  name: string;
  size?: number;
  className?: string;
}

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  'shopping-cart': ShoppingCart,
  repeat: Repeat,
  fuel: Fuel,
  utensils: Utensils,
  home: Home,
  zap: Zap,
  'heart-pulse': HeartPulse,
  'shopping-bag': ShoppingBag,
  car: Car,
  film: Film,
  wifi: Wifi,
  smartphone: Smartphone,
  'graduation-cap': GraduationCap,
  gift: Gift,
  plane: Plane,
  dumbbell: Dumbbell,
  coffee: Coffee,
  wallet: Wallet,
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  size = 18,
  className = '',
}) => {
  const IconComp = ICON_MAP[name] || Tag;
  return <IconComp size={size} className={className} />;
};
