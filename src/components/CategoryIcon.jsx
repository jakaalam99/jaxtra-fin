import React from 'react';
import { 
  Utensils, Car, Home, ShoppingBag, Film, 
  HeartPulse, Briefcase, GraduationCap, Gift, 
  Coffee, ShoppingCart, DollarSign, TrendingUp,
  CreditCard, Wallet, Banknote, RefreshCw,
  HelpCircle, Landmark, Smartphone, Building2, Target
} from 'lucide-react';

const iconMap = {
  'Gaji': DollarSign,
  'Bonus': TrendingUp,
  'Makanan': Utensils,
  'Food': Utensils,
  'Transportasi': Car,
  'Transport': Car,
  'Sewa / Kontrak': Home,
  'Housing': Home,
  'Belanja': ShoppingBag,
  'Shopping': ShoppingBag,
  'Hiburan': Film,
  'Entertainment': Film,
  'Kesehatan': HeartPulse,
  'Health': HeartPulse,
  'Pendidikan': GraduationCap,
  'Education': GraduationCap,
  'Hadiah': Gift,
  'Kopi': Coffee,
  'Groceries': ShoppingCart,
  'Transfer': RefreshCw,
  'Hutang': Wallet,
  'Piutang': Banknote,
  'Tabungan': CreditCard,
  'Landmark': Landmark,
  'Smartphone': Smartphone,
  'Building': Building2,
  'Target': Target,
};

export const CategoryIcon = ({ name, size = 20, className = "" }) => {
  const IconComponent = iconMap[name] || HelpCircle;
  return <IconComponent size={size} className={className} />;
};
