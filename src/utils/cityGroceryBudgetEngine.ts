import type {
  DietPreference,
  EncyclopediaCategory,
  FoodEncyclopediaItem,
  IndianCityOption,
} from '../types/nutriscan';
import {
  AFFORDABLE_PROTEIN_CATALOG,
  type CityGroceryPriceOverride,
} from './affordableProteinEngine';

export type IndianSeason = 'Winter' | 'Summer' | 'Monsoon' | 'Autumn';

export type BudgetFamilySize = '1' | '2_3' | '4_plus';

export type BudgetDietMode = 'veg' | 'egg' | 'non_veg';

export interface RegionalDairyItem {
  id: string;
  name: string;
  brandHighlight: string;
  unitLabel: string;
  priceInr: number;
  proteinPer100: number;
  calciumMgPer100: number;
  note: string;
  photoUrl: string;
}

export interface SeasonalProduceItem {
  id: string;
  name: string;
  regionalName: string;
  priceInr: number;
  priceUnit: string;
  keyNutrients: string;
  benefit: string;
  fiberPer100: number;
  ironMgPer100: number;
  calciumMgPer100: number;
  proteinPer100: number;
  photoUrl: string;
}

export interface LocalGrainItem {
  id: string;
  name: string;
  regionalName: string;
  pricePerKgInr: number;
  proteinPer100: number;
  fiberPer100: number;
  ironMgPer100: number;
  calciumMgPer100: number;
  note: string;
  photoUrl: string;
}

export interface CityGroceryIntelligence {
  cityLabel: string;
  city: string;
  state: string;
  season: IndianSeason;
  dairyBrandsSummary: string;
  dairyItems: RegionalDairyItem[];
  seasonalVegetables: SeasonalProduceItem[];
  seasonalFruits: SeasonalProduceItem[];
  localGrains: LocalGrainItem[];
  grounded: boolean;
  note: string;
  updatedAtIso?: string;
}

export type BasketPillar = 'protein' | 'dairy' | 'grains' | 'vegetables' | 'fruits';

export interface BudgetBasketItem {
  id: string;
  name: string;
  regionalName: string;
  pillar: BasketPillar;
  category: EncyclopediaCategory;
  isVeg: boolean;
  quantityLabel: string;
  quantityUnits: number;
  unitKind: 'kg' | 'L' | 'dozen';
  unitPriceInr: number;
  unitPriceLabel: string;
  monthlyCostInr: number;
  dailyProteinPerPersonG: number;
  dailyFiberPerPersonG: number;
  dailyIronPerPersonMg: number;
  dailyCalciumPerPersonMg: number;
  photoUrl: string;
  brandName: string;
}

export interface MonthlyBudgetBasketPlan {
  cityLabel: string;
  budgetInr: number;
  familySize: BudgetFamilySize;
  familySizeLabel: string;
  memberCount: number;
  dietMode: BudgetDietMode;
  totalMonthlyCostInr: number;
  remainingBudgetInr: number;
  avgDailyProteinPerPersonG: number;
  avgDailyFiberPerPersonG: number;
  avgDailyIronPerPersonMg: number;
  avgDailyCalciumPerPersonMg: number;
  items: BudgetBasketItem[];
  optimizationNote: string;
}

export const QUICK_CITY_CHIPS = [
  'Bhopal, MP',
  'Indore, MP',
  'Gwalior, MP',
  'New Delhi, DL',
  'Mumbai, MH',
  'Jaipur, RJ',
  'Bengaluru, KA',
] as const;

export const FAMILY_SIZE_META: Record<
  BudgetFamilySize,
  { label: string; memberCount: number }
> = {
  '1': { label: '1 Person', memberCount: 1 },
  '2_3': { label: '2–3 Members', memberCount: 2.5 },
  '4_plus': { label: '4+ Family', memberCount: 4 },
};

const PHOTOS = {
  milk: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=360&h=360&fit=crop&auto=format&q=80',
  curd: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=360&h=360&fit=crop&auto=format&q=80',
  paneer: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=360&h=360&fit=crop&auto=format&q=80',
  greens: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=360&h=360&fit=crop&auto=format&q=80',
  veggies: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=360&h=360&fit=crop&auto=format&q=80',
  tomato: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=360&h=360&fit=crop&auto=format&q=80',
  carrot: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=360&h=360&fit=crop&auto=format&q=80',
  banana: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=360&h=360&fit=crop&auto=format&q=80',
  fruits: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=360&h=360&fit=crop&auto=format&q=80',
  orange: 'https://images.unsplash.com/photo-1547514701-42782101795e?w=360&h=360&fit=crop&auto=format&q=80',
  papaya: 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?w=360&h=360&fit=crop&auto=format&q=80',
  mango: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=360&h=360&fit=crop&auto=format&q=80',
  grains: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=360&h=360&fit=crop&auto=format&q=80',
  poha: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=360&h=360&fit=crop&auto=format&q=80',
  rice: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=360&h=360&fit=crop&auto=format&q=80',
  dal: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=360&h=360&fit=crop&auto=format&q=80',
  beans: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=360&h=360&fit=crop&auto=format&q=80',
  peanuts: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=360&h=360&fit=crop&auto=format&q=80',
  eggs: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?w=360&h=360&fit=crop&auto=format&q=80',
  chicken: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=360&h=360&fit=crop&auto=format&q=80',
};

export function getCurrentIndianSeason(date: Date = new Date()): IndianSeason {
  const month = date.getMonth() + 1; // 1..12
  if (month === 12 || month === 1 || month === 2) return 'Winter';
  if (month >= 3 && month <= 6) return 'Summer';
  if (month >= 7 && month <= 9) return 'Monsoon';
  return 'Autumn';
}

export function mapDietPreferenceToBudgetDiet(pref?: DietPreference): BudgetDietMode {
  if (pref === 'non_vegetarian' || pref === 'pescatarian') return 'non_veg';
  if (pref === 'eggetarian') return 'egg';
  return 'veg';
}

function getCityPriceMultiplier(city: IndianCityOption): number {
  const metroCities = new Set(['Mumbai', 'New Delhi', 'Bengaluru', 'Gurugram', 'Chennai', 'Hyderabad', 'Pune']);
  if (metroCities.has(city.city)) return 1.07;
  const affordableHubs = new Set(['Bhopal', 'Indore', 'Gwalior', 'Ujjain', 'Jabalpur', 'Jaipur', 'Patna', 'Lucknow', 'Kanpur']);
  if (affordableHubs.has(city.city)) return 0.96;
  return 1.0;
}

function scalePrice(base: number, multiplier: number, step = 1): number {
  const raw = base * multiplier;
  return Math.max(step, Math.round(raw / step) * step);
}

interface StateDairyProfile {
  summary: string;
  primaryBrand: string;
  secondaryBrand: string;
  milkBasePricePerL: number;
  paneerBasePer100g: number;
}

function resolveStateDairyProfile(city: IndianCityOption): StateDairyProfile {
  const st = city.state.toLowerCase();
  if (st.includes('madhya pradesh') || st.includes('chhattisgarh')) {
    return {
      summary: 'Sanchi (MPCDF Cooperative) & Amul',
      primaryBrand: 'Sanchi',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 56,
      paneerBasePer100g: 39,
    };
  }
  if (st.includes('delhi')) {
    return {
      summary: 'Mother Dairy & Amul',
      primaryBrand: 'Mother Dairy',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 58,
      paneerBasePer100g: 44,
    };
  }
  if (st.includes('maharashtra') || st.includes('goa')) {
    return {
      summary: 'Gokul, Mahanand & Amul',
      primaryBrand: 'Gokul',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 58,
      paneerBasePer100g: 44,
    };
  }
  if (st.includes('karnataka')) {
    return {
      summary: 'Nandini (KMF Cooperative) & Amul',
      primaryBrand: 'Nandini',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 48,
      paneerBasePer100g: 42,
    };
  }
  if (st.includes('rajasthan')) {
    return {
      summary: 'Saras (RCDF Cooperative) & Amul',
      primaryBrand: 'Saras',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 54,
      paneerBasePer100g: 40,
    };
  }
  if (st.includes('gujarat')) {
    return {
      summary: 'Amul (GCMMF) & Sumul Dairy',
      primaryBrand: 'Amul',
      secondaryBrand: 'Sumul',
      milkBasePricePerL: 54,
      paneerBasePer100g: 40,
    };
  }
  if (st.includes('punjab') || st.includes('chandigarh') || st.includes('haryana')) {
    return {
      summary: 'Verka, Vita & Amul',
      primaryBrand: 'Verka',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 56,
      paneerBasePer100g: 40,
    };
  }
  if (st.includes('tamil nadu') || st.includes('puducherry')) {
    return {
      summary: 'Aavin (TN Cooperative) & Hatsun',
      primaryBrand: 'Aavin',
      secondaryBrand: 'Hatsun',
      milkBasePricePerL: 48,
      paneerBasePer100g: 42,
    };
  }
  if (st.includes('kerala')) {
    return {
      summary: 'Milma Cooperative & Amul',
      primaryBrand: 'Milma',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 52,
      paneerBasePer100g: 43,
    };
  }
  if (st.includes('bihar') || st.includes('jharkhand')) {
    return {
      summary: 'Sudha (COMFED) & Amul',
      primaryBrand: 'Sudha',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 54,
      paneerBasePer100g: 38,
    };
  }
  if (st.includes('uttar pradesh') || st.includes('uttarakhand')) {
    return {
      summary: 'Parag, Mother Dairy & Amul',
      primaryBrand: 'Parag',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 56,
      paneerBasePer100g: 40,
    };
  }
  if (st.includes('telangana') || st.includes('andhra')) {
    return {
      summary: 'Vijaya, Heritage & Amul',
      primaryBrand: 'Vijaya',
      secondaryBrand: 'Heritage',
      milkBasePricePerL: 54,
      paneerBasePer100g: 42,
    };
  }
  if (st.includes('west bengal') || st.includes('odisha')) {
    return {
      summary: 'Mother Dairy, Metro & Omfed',
      primaryBrand: 'Mother Dairy',
      secondaryBrand: 'Amul',
      milkBasePricePerL: 54,
      paneerBasePer100g: 40,
    };
  }
  return {
    summary: 'Local Cooperative Dairy & Amul',
    primaryBrand: 'Amul',
    secondaryBrand: 'Local Dairy',
    milkBasePricePerL: 56,
    paneerBasePer100g: 42,
  };
}

function getSeasonalVegetablesForSeason(
  season: IndianSeason,
  multiplier: number,
): SeasonalProduceItem[] {
  if (season === 'Winter') {
    return [
      {
        id: 'veg_palak',
        name: 'Spinach (Palak)',
        regionalName: 'ताज़ा पालक',
        priceInr: scalePrice(32, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Iron, Folate, Vitamin K & A',
        benefit: 'Cheapest winter iron & chlorophyll booster for hemoglobin',
        fiberPer100: 2.2,
        ironMgPer100: 2.7,
        calciumMgPer100: 99,
        proteinPer100: 2.9,
        photoUrl: PHOTOS.greens,
      },
      {
        id: 'veg_bathua',
        name: 'Bathua Saag',
        regionalName: 'बथुआ साग',
        priceInr: scalePrice(36, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Calcium, Iron, Vitamin C & Fiber',
        benefit: 'Winter digestive green ideal for raita, dal & paratha',
        fiberPer100: 4.0,
        ironMgPer100: 4.2,
        calciumMgPer100: 150,
        proteinPer100: 3.7,
        photoUrl: PHOTOS.greens,
      },
      {
        id: 'veg_methi',
        name: 'Fresh Fenugreek (Methi)',
        regionalName: 'हरी मेथी',
        priceInr: scalePrice(40, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Soluble Fiber, Iron & Magnesium',
        benefit: 'Supports steady blood sugar & gut health in winter',
        fiberPer100: 4.7,
        ironMgPer100: 1.9,
        calciumMgPer100: 160,
        proteinPer100: 4.4,
        photoUrl: PHOTOS.greens,
      },
      {
        id: 'veg_gajar',
        name: 'Red Winter Carrot (Gajar)',
        regionalName: 'लाल गाजर',
        priceInr: scalePrice(34, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Beta-Carotene (Vit A), Potassium & Fiber',
        benefit: 'Budget-friendly vision, skin glow & immunity root veggie',
        fiberPer100: 2.8,
        ironMgPer100: 0.4,
        calciumMgPer100: 33,
        proteinPer100: 0.9,
        photoUrl: PHOTOS.carrot,
      },
      {
        id: 'veg_tamatar',
        name: 'Local Tomatoes (Tamatar)',
        regionalName: 'देसी टमाटर',
        priceInr: scalePrice(30, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Lycopene, Vitamin C & Potassium',
        benefit: 'Enhances plant-iron absorption when cooked with dal',
        fiberPer100: 1.2,
        ironMgPer100: 0.3,
        calciumMgPer100: 10,
        proteinPer100: 0.9,
        photoUrl: PHOTOS.tomato,
      },
    ];
  }

  if (season === 'Summer') {
    return [
      {
        id: 'veg_lauki',
        name: 'Bottle Gourd (Lauki)',
        regionalName: 'ताज़ी लौकी',
        priceInr: scalePrice(32, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: '92% Hydration, Potassium & Gentle Fiber',
        benefit: 'Cooling summer sabzi that supports liver & light digestion',
        fiberPer100: 2.1,
        ironMgPer100: 0.4,
        calciumMgPer100: 20,
        proteinPer100: 0.6,
        photoUrl: PHOTOS.veggies,
      },
      {
        id: 'veg_bhindi',
        name: 'Okra (Bhindi)',
        regionalName: 'हरी भिंडी',
        priceInr: scalePrice(48, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Soluble Fiber, Folate & Vitamin C',
        benefit: 'Gut-soothing mucilage fiber & low glycemic everyday sabzi',
        fiberPer100: 3.2,
        ironMgPer100: 0.6,
        calciumMgPer100: 82,
        proteinPer100: 1.9,
        photoUrl: PHOTOS.veggies,
      },
      {
        id: 'veg_tori',
        name: 'Ridge Gourd (Tori / Turai)',
        regionalName: 'हरी तोरी',
        priceInr: scalePrice(40, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Hydration, Vitamin C & Manganese',
        benefit: 'Ultra-light calorie sabzi ideal for summer weight management',
        fiberPer100: 2.0,
        ironMgPer100: 0.5,
        calciumMgPer100: 18,
        proteinPer100: 1.2,
        photoUrl: PHOTOS.veggies,
      },
      {
        id: 'veg_tamatar',
        name: 'Local Tomatoes (Tamatar)',
        regionalName: 'देसी टमाटर',
        priceInr: scalePrice(34, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Lycopene, Vitamin C & Potassium',
        benefit: 'Everyday antioxidant & iron-absorption booster',
        fiberPer100: 1.2,
        ironMgPer100: 0.3,
        calciumMgPer100: 10,
        proteinPer100: 0.9,
        photoUrl: PHOTOS.tomato,
      },
    ];
  }

  // Monsoon & Autumn
  return [
    {
      id: 'veg_lauki',
      name: 'Bottle Gourd (Lauki)',
      regionalName: 'ताज़ी लौकी',
      priceInr: scalePrice(34, multiplier, 2),
      priceUnit: '₹/kg',
      keyNutrients: 'Hydration, Fiber & Potassium',
      benefit: 'Clean, easy-to-digest sabzi ideal during humid months',
      fiberPer100: 2.1,
      ironMgPer100: 0.4,
      calciumMgPer100: 20,
      proteinPer100: 0.6,
      photoUrl: PHOTOS.veggies,
    },
    {
      id: 'veg_bhindi',
      name: 'Okra (Bhindi)',
      regionalName: 'हरी भिंडी',
      priceInr: scalePrice(46, multiplier, 2),
      priceUnit: '₹/kg',
      keyNutrients: 'Dietary Fiber, Vitamin K & Folate',
      benefit: 'Budget-friendly fiber & blood-sugar friendly stir-fry',
      fiberPer100: 3.2,
      ironMgPer100: 0.6,
      calciumMgPer100: 82,
      proteinPer100: 1.9,
      photoUrl: PHOTOS.veggies,
    },
    {
      id: 'veg_palak',
      name: 'Spinach (Palak)',
      regionalName: 'पालक',
      priceInr: scalePrice(38, multiplier, 2),
      priceUnit: '₹/kg',
      keyNutrients: 'Iron, Folate & Calcium',
      benefit: 'Nutrient-dense leafy iron source when washed & cooked well',
      fiberPer100: 2.2,
      ironMgPer100: 2.7,
      calciumMgPer100: 99,
      proteinPer100: 2.9,
      photoUrl: PHOTOS.greens,
    },
    {
      id: 'veg_tamatar',
      name: 'Local Tomatoes (Tamatar)',
      regionalName: 'देसी टमाटर',
      priceInr: scalePrice(38, multiplier, 2),
      priceUnit: '₹/kg',
      keyNutrients: 'Vitamin C & Lycopene',
      benefit: 'Essential daily vitamin C & dal iron-absorption partner',
      fiberPer100: 1.2,
      ironMgPer100: 0.3,
      calciumMgPer100: 10,
      proteinPer100: 0.9,
      photoUrl: PHOTOS.tomato,
    },
  ];
}

function getSeasonalFruitsForSeason(
  season: IndianSeason,
  multiplier: number,
): SeasonalProduceItem[] {
  if (season === 'Winter') {
    return [
      {
        id: 'fruit_guava',
        name: 'Fresh Guava (Amrood)',
        regionalName: 'ताज़ा अमरूद',
        priceInr: scalePrice(60, multiplier, 5),
        priceUnit: '₹/kg',
        keyNutrients: '4x Vitamin C vs Orange + 5.4g Fiber',
        benefit: 'Cheapest immunity, skin collagen & gut-health winter fruit',
        fiberPer100: 5.4,
        ironMgPer100: 0.3,
        calciumMgPer100: 18,
        proteinPer100: 2.5,
        photoUrl: PHOTOS.fruits,
      },
      {
        id: 'fruit_banana',
        name: 'Banana (Kela)',
        regionalName: 'केला (1 दर्जन)',
        priceInr: scalePrice(55, multiplier, 5),
        priceUnit: '₹/dozen',
        keyNutrients: 'Potassium, Vitamin B6 & Quick Energy',
        benefit: 'Best pre-workout, running stamina & budget daily fruit',
        fiberPer100: 2.6,
        ironMgPer100: 0.3,
        calciumMgPer100: 5,
        proteinPer100: 1.1,
        photoUrl: PHOTOS.banana,
      },
      {
        id: 'fruit_orange',
        name: 'Nagpur Orange (Santra)',
        regionalName: 'नागपुर संतरा',
        priceInr: scalePrice(70, multiplier, 5),
        priceUnit: '₹/kg',
        keyNutrients: 'Vitamin C, Flavonoids & Hydration',
        benefit: 'Boosts iron absorption & natural skin brightness',
        fiberPer100: 2.4,
        ironMgPer100: 0.1,
        calciumMgPer100: 40,
        proteinPer100: 0.9,
        photoUrl: PHOTOS.orange,
      },
      {
        id: 'fruit_papaya',
        name: 'Ripe Papaya (Papita)',
        regionalName: 'पका पपीता',
        priceInr: scalePrice(48, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Papain Enzyme, Vitamin A & Vitamin C',
        benefit: 'Soothes bloating & supports daily liver/gut regularity',
        fiberPer100: 1.7,
        ironMgPer100: 0.3,
        calciumMgPer100: 20,
        proteinPer100: 0.5,
        photoUrl: PHOTOS.papaya,
      },
      {
        id: 'fruit_amla',
        name: 'Indian Gooseberry (Amla)',
        regionalName: 'ताज़ा आंवला',
        priceInr: scalePrice(65, multiplier, 5),
        priceUnit: '₹/kg',
        keyNutrients: '600mg+ Vitamin C & Polyphenols',
        benefit: 'Unmatched hair, skin & immunity superfood at ₹6–7 per 100g',
        fiberPer100: 3.4,
        ironMgPer100: 1.2,
        calciumMgPer100: 50,
        proteinPer100: 0.5,
        photoUrl: PHOTOS.fruits,
      },
    ];
  }

  if (season === 'Summer') {
    return [
      {
        id: 'fruit_mango',
        name: 'Seasonal Mango (Aam)',
        regionalName: 'दशहरी / केसर आम',
        priceInr: scalePrice(95, multiplier, 5),
        priceUnit: '₹/kg',
        keyNutrients: 'Vitamin A, Vitamin C & Prebiotic Fiber',
        benefit: 'Seasonal summer antioxidant favorite (enjoy 1 bowl portioned)',
        fiberPer100: 1.6,
        ironMgPer100: 0.2,
        calciumMgPer100: 11,
        proteinPer100: 0.8,
        photoUrl: PHOTOS.mango,
      },
      {
        id: 'fruit_papaya',
        name: 'Ripe Papaya (Papita)',
        regionalName: 'पका पपीता',
        priceInr: scalePrice(46, multiplier, 2),
        priceUnit: '₹/kg',
        keyNutrients: 'Papain Enzyme, Vitamin A & C',
        benefit: 'Affordable everyday digestive & gut-healing fruit',
        fiberPer100: 1.7,
        ironMgPer100: 0.3,
        calciumMgPer100: 20,
        proteinPer100: 0.5,
        photoUrl: PHOTOS.papaya,
      },
      {
        id: 'fruit_banana',
        name: 'Banana (Kela)',
        regionalName: 'केला (1 दर्जन)',
        priceInr: scalePrice(55, multiplier, 5),
        priceUnit: '₹/dozen',
        keyNutrients: 'Potassium & Electrolytes',
        benefit: 'Prevents summer cramps & powers morning walks/workouts',
        fiberPer100: 2.6,
        ironMgPer100: 0.3,
        calciumMgPer100: 5,
        proteinPer100: 1.1,
        photoUrl: PHOTOS.banana,
      },
    ];
  }

  // Monsoon & Autumn
  return [
    {
      id: 'fruit_guava',
      name: 'Fresh Guava (Amrood)',
      regionalName: 'ताज़ा अमरूद',
      priceInr: scalePrice(65, multiplier, 5),
      priceUnit: '₹/kg',
      keyNutrients: 'Vitamin C & 5.4g Fiber',
      benefit: 'High-fiber seasonal immunity fruit',
      fiberPer100: 5.4,
      ironMgPer100: 0.3,
      calciumMgPer100: 18,
      proteinPer100: 2.5,
      photoUrl: PHOTOS.fruits,
    },
    {
      id: 'fruit_banana',
      name: 'Banana (Kela)',
      regionalName: 'केला (1 दर्जन)',
      priceInr: scalePrice(56, multiplier, 5),
      priceUnit: '₹/dozen',
      keyNutrients: 'Potassium & Vitamin B6',
      benefit: 'Hygienic peel-and-eat daily energy fruit',
      fiberPer100: 2.6,
      ironMgPer100: 0.3,
      calciumMgPer100: 5,
      proteinPer100: 1.1,
      photoUrl: PHOTOS.banana,
    },
    {
      id: 'fruit_papaya',
      name: 'Ripe Papaya (Papita)',
      regionalName: 'पका पपीता',
      priceInr: scalePrice(50, multiplier, 2),
      priceUnit: '₹/kg',
      keyNutrients: 'Vitamin A, C & Papain',
      benefit: 'Gentle gut digestion & immunity support',
      fiberPer100: 1.7,
      ironMgPer100: 0.3,
      calciumMgPer100: 20,
      proteinPer100: 0.5,
      photoUrl: PHOTOS.papaya,
    },
    {
      id: 'fruit_pomegranate',
      name: 'Pomegranate (Anar)',
      regionalName: 'लाल अनार',
      priceInr: scalePrice(135, multiplier, 5),
      priceUnit: '₹/kg',
      keyNutrients: 'Polyphenols, Folate & Potassium',
      benefit: 'Heart circulation & antioxidant blood-flow support',
      fiberPer100: 4.0,
      ironMgPer100: 0.3,
      calciumMgPer100: 10,
      proteinPer100: 1.7,
      photoUrl: PHOTOS.fruits,
    },
  ];
}

function getLocalGrainsForCity(
  city: IndianCityOption,
  multiplier: number,
): LocalGrainItem[] {
  const st = city.state.toLowerCase();
  const isMP = st.includes('madhya pradesh');
  const isSouth = city.region === 'South';
  const isWest = st.includes('rajasthan') || st.includes('gujarat') || st.includes('maharashtra');

  const wheatAtta: LocalGrainItem = {
    id: 'grain_wheat_atta',
    name: isMP ? 'MP Sharbati Wheat Atta' : 'Chakki Fresh Whole Wheat Atta',
    regionalName: isMP ? 'एमपी शरबती गेहूँ आटा' : 'चक्की गेहूँ आटा',
    pricePerKgInr: scalePrice(isMP ? 40 : 44, multiplier, 1),
    proteinPer100: 11.8,
    fiberPer100: 11.2,
    ironMgPer100: 4.1,
    calciumMgPer100: 34,
    note: isMP
      ? 'Famous golden MP Sharbati grain — soft rotis with high protein & fiber'
      : 'Unrefined chakki atta for daily sustained energy & gut fiber',
    photoUrl: PHOTOS.grains,
  };

  const milletPrimary: LocalGrainItem = isSouth
    ? {
        id: 'grain_ragi',
        name: 'Finger Millet (Ragi / Nachni)',
        regionalName: 'रागी आटा',
        pricePerKgInr: scalePrice(64, multiplier, 2),
        proteinPer100: 7.3,
        fiberPer100: 11.5,
        ironMgPer100: 4.6,
        calciumMgPer100: 344,
        note: 'South India bone-strength superstar — 344mg Calcium per 100g',
        photoUrl: PHOTOS.grains,
      }
    : isWest
      ? {
          id: 'grain_bajra',
          name: 'Pearl Millet (Bajra Atta)',
          regionalName: 'बाजरा आटा',
          pricePerKgInr: scalePrice(46, multiplier, 2),
          proteinPer100: 11.0,
          fiberPer100: 11.5,
          ironMgPer100: 6.4,
          calciumMgPer100: 27,
          note: 'Rich iron & warming low-GI millet roti staple',
          photoUrl: PHOTOS.grains,
        }
      : {
          id: 'grain_jowar',
          name: 'Sorghum Millet (Jowar Atta)',
          regionalName: 'ज्वार आटा',
          pricePerKgInr: scalePrice(52, multiplier, 2),
          proteinPer100: 10.4,
          fiberPer100: 10.2,
          ironMgPer100: 3.9,
          calciumMgPer100: 27,
          note: 'Gluten-free heart-friendly millet for rotis & multigrain blends',
          photoUrl: PHOTOS.grains,
        };

  const pohaOrRice: LocalGrainItem = isSouth
    ? {
        id: 'grain_brown_rice',
        name: 'Hand-Pounded / Brown Rice',
        regionalName: 'ब्राउन राइस',
        pricePerKgInr: scalePrice(78, multiplier, 2),
        proteinPer100: 7.9,
        fiberPer100: 3.5,
        ironMgPer100: 1.5,
        calciumMgPer100: 23,
        note: 'Whole-grain bran intact for steadier post-meal blood sugar',
        photoUrl: PHOTOS.rice,
      }
    : {
        id: 'grain_poha',
        name: isMP ? 'Indori Thick Poha (Flattened Rice)' : 'Thick Poha (Chiwda)',
        regionalName: isMP ? 'इंदौरी मोटा पोहा' : 'मोटा पोहा',
        pricePerKgInr: scalePrice(isMP ? 50 : 56, multiplier, 2),
        proteinPer100: 6.6,
        fiberPer100: 2.2,
        ironMgPer100: 6.5,
        calciumMgPer100: 20,
        note: 'Quick iron-rich Indian breakfast — pair with peanuts & lemon',
        photoUrl: PHOTOS.poha,
      };

  const secondaryMillet: LocalGrainItem =
    milletPrimary.id === 'grain_ragi'
      ? {
          id: 'grain_jowar',
          name: 'Sorghum Millet (Jowar)',
          regionalName: 'ज्वार',
          pricePerKgInr: scalePrice(56, multiplier, 2),
          proteinPer100: 10.4,
          fiberPer100: 10.2,
          ironMgPer100: 3.9,
          calciumMgPer100: 27,
          note: 'High-fiber millet for bhakri & upma',
          photoUrl: PHOTOS.grains,
        }
      : {
          id: 'grain_ragi',
          name: 'Finger Millet (Ragi)',
          regionalName: 'रागी आटा',
          pricePerKgInr: scalePrice(72, multiplier, 2),
          proteinPer100: 7.3,
          fiberPer100: 11.5,
          ironMgPer100: 4.6,
          calciumMgPer100: 344,
          note: '344mg Calcium per 100g — ideal for malt, cheela & rotis',
          photoUrl: PHOTOS.grains,
        };

  return [wheatAtta, milletPrimary, pohaOrRice, secondaryMillet];
}

/**
 * Generates instant, city- and season-accurate grocery intelligence for any Indian city/state.
 */
export function getBaselineCityGroceryIntelligence(
  city: IndianCityOption,
  date: Date = new Date(),
): CityGroceryIntelligence {
  const season = getCurrentIndianSeason(date);
  const mult = getCityPriceMultiplier(city);
  const dairy = resolveStateDairyProfile(city);

  const dairyItems: RegionalDairyItem[] = [
    {
      id: 'dairy_local_toned_milk',
      name: `${dairy.primaryBrand} Toned Milk`,
      brandHighlight: dairy.primaryBrand,
      unitLabel: 'per 100ml (~1L pack)',
      priceInr: Math.round((dairy.milkBasePricePerL / 10) * 10) / 10,
      proteinPer100: 3.2,
      calciumMgPer100: 120,
      note: `~₹${dairy.milkBasePricePerL}/Litre at local ${dairy.primaryBrand} booths in ${city.city}`,
      photoUrl: PHOTOS.milk,
    },
    {
      id: 'dairy_local_curd',
      name: `${dairy.primaryBrand} / ${dairy.secondaryBrand} Fresh Dahi`,
      brandHighlight: `${dairy.primaryBrand} · ${dairy.secondaryBrand}`,
      unitLabel: 'per 100g',
      priceInr: scalePrice(9, mult, 1),
      proteinPer100: 3.5,
      calciumMgPer100: 149,
      note: 'Natural gut probiotics + calcium for lunch & buttermilk',
      photoUrl: PHOTOS.curd,
    },
    {
      id: 'dairy_local_paneer',
      name: `${dairy.primaryBrand} / ${dairy.secondaryBrand} Fresh Paneer`,
      brandHighlight: `${dairy.primaryBrand} · ${dairy.secondaryBrand}`,
      unitLabel: 'per 100g',
      priceInr: dairy.paneerBasePer100g,
      proteinPer100: 18.0,
      calciumMgPer100: 208,
      note: `~₹${dairy.paneerBasePer100g * 10}/kg fresh dairy paneer in ${city.city}`,
      photoUrl: PHOTOS.paneer,
    },
  ];

  return {
    cityLabel: `${city.city}, ${city.state}`,
    city: city.city,
    state: city.state,
    season,
    dairyBrandsSummary: dairy.summary,
    dairyItems,
    seasonalVegetables: getSeasonalVegetablesForSeason(season, mult),
    seasonalFruits: getSeasonalFruitsForSeason(season, mult),
    localGrains: getLocalGrainsForCity(city, mult),
    grounded: false,
    note: `${season} mandi & cooperative dairy baseline for ${city.city}, ${city.state}.`,
  };
}

/**
 * Safely merges live Gemini + Google Search JSON into the baseline city grocery dashboard.
 */
export function sanitizeLiveCityGroceryIntelligence(
  raw: unknown,
  fallback: CityGroceryIntelligence,
  grounded: boolean,
): CityGroceryIntelligence {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fallback;
  }
  const obj = raw as Record<string, unknown>;

  const dairyBrandsSummary =
    typeof obj.dairyBrandsSummary === 'string' && obj.dairyBrandsSummary.trim().length >= 3
      ? obj.dairyBrandsSummary.trim().slice(0, 90)
      : fallback.dairyBrandsSummary;

  const parseDairy = (): RegionalDairyItem[] => {
    if (!Array.isArray(obj.dairyItems) || obj.dairyItems.length === 0) return fallback.dairyItems;
    const list: RegionalDairyItem[] = [];
    for (let i = 0; i < Math.min(4, obj.dairyItems.length); i += 1) {
      const row = obj.dairyItems[i] as Record<string, unknown>;
      const name = typeof row?.name === 'string' ? row.name.trim().slice(0, 60) : '';
      const price = Number(row?.priceInr);
      const protein = Number(row?.proteinPer100);
      if (!name || !Number.isFinite(price) || price < 1 || price > 250) continue;
      list.push({
        id: `live_dairy_${i}`,
        name,
        brandHighlight:
          typeof row?.brandHighlight === 'string' && row.brandHighlight.trim()
            ? row.brandHighlight.trim().slice(0, 40)
            : dairyBrandsSummary.split('&')[0]?.trim() || 'Local Dairy',
        unitLabel:
          typeof row?.unitLabel === 'string' && row.unitLabel.trim()
            ? row.unitLabel.trim().slice(0, 30)
            : 'per 100g/ml',
        priceInr: Math.round(price * 10) / 10,
        proteinPer100:
          Number.isFinite(protein) && protein > 0 && protein <= 40
            ? Math.round(protein * 10) / 10
            : 3.5,
        calciumMgPer100: 130,
        note:
          typeof row?.note === 'string' && row.note.trim()
            ? row.note.trim().slice(0, 110)
            : `Local retail price in ${fallback.city}`,
        photoUrl: name.toLowerCase().includes('paneer')
          ? PHOTOS.paneer
          : name.toLowerCase().includes('dahi') || name.toLowerCase().includes('curd')
            ? PHOTOS.curd
            : PHOTOS.milk,
      });
    }
    return list.length >= 2 ? list : fallback.dairyItems;
  };

  const parseProduce = (
    rawList: unknown,
    fallbackList: SeasonalProduceItem[],
    kind: 'veg' | 'fruit',
  ): SeasonalProduceItem[] => {
    if (!Array.isArray(rawList) || rawList.length === 0) return fallbackList;
    const list: SeasonalProduceItem[] = [];
    for (let i = 0; i < Math.min(5, rawList.length); i += 1) {
      const row = rawList[i] as Record<string, unknown>;
      const name = typeof row?.name === 'string' ? row.name.trim().slice(0, 50) : '';
      const price = Number(row?.priceInr);
      if (!name || !Number.isFinite(price) || price < 5 || price > 600) continue;
      list.push({
        id: `live_${kind}_${i}`,
        name,
        regionalName:
          typeof row?.regionalName === 'string' && row.regionalName.trim()
            ? row.regionalName.trim().slice(0, 45)
            : name,
        priceInr: Math.round(price),
        priceUnit:
          typeof row?.priceUnit === 'string' && row.priceUnit.trim()
            ? row.priceUnit.trim().slice(0, 16)
            : '₹/kg',
        keyNutrients:
          typeof row?.keyNutrients === 'string' && row.keyNutrients.trim()
            ? row.keyNutrients.trim().slice(0, 80)
            : kind === 'veg'
              ? 'Iron, Fiber & Vitamins'
              : 'Vitamin C, Potassium & Fiber',
        benefit:
          typeof row?.benefit === 'string' && row.benefit.trim()
            ? row.benefit.trim().slice(0, 110)
            : `Fresh seasonal produce in ${fallback.city}`,
        fiberPer100: kind === 'veg' ? 2.8 : 2.6,
        ironMgPer100: kind === 'veg' ? 1.8 : 0.4,
        calciumMgPer100: kind === 'veg' ? 65 : 22,
        proteinPer100: kind === 'veg' ? 2.1 : 1.0,
        photoUrl: kind === 'veg' ? PHOTOS.veggies : PHOTOS.fruits,
      });
    }
    return list.length >= 2 ? list : fallbackList;
  };

  const parseGrains = (): LocalGrainItem[] => {
    if (!Array.isArray(obj.localGrains) || obj.localGrains.length === 0) {
      return fallback.localGrains;
    }
    const list: LocalGrainItem[] = [];
    for (let i = 0; i < Math.min(4, obj.localGrains.length); i += 1) {
      const row = obj.localGrains[i] as Record<string, unknown>;
      const name = typeof row?.name === 'string' ? row.name.trim().slice(0, 55) : '';
      const price = Number(row?.pricePerKgInr);
      if (!name || !Number.isFinite(price) || price < 15 || price > 350) continue;
      const protein = Number(row?.proteinPer100);
      const fiber = Number(row?.fiberPer100);
      list.push({
        id: `live_grain_${i}`,
        name,
        regionalName:
          typeof row?.regionalName === 'string' && row.regionalName.trim()
            ? row.regionalName.trim().slice(0, 45)
            : name,
        pricePerKgInr: Math.round(price),
        proteinPer100:
          Number.isFinite(protein) && protein > 0 && protein <= 25
            ? Math.round(protein * 10) / 10
            : 10.0,
        fiberPer100:
          Number.isFinite(fiber) && fiber > 0 && fiber <= 25
            ? Math.round(fiber * 10) / 10
            : 9.5,
        ironMgPer100: 4.0,
        calciumMgPer100: 45,
        note:
          typeof row?.note === 'string' && row.note.trim()
            ? row.note.trim().slice(0, 110)
            : `Local staple grain in ${fallback.city}`,
        photoUrl: name.toLowerCase().includes('poha')
          ? PHOTOS.poha
          : name.toLowerCase().includes('rice')
            ? PHOTOS.rice
            : PHOTOS.grains,
      });
    }
    return list.length >= 2 ? list : fallback.localGrains;
  };

  return {
    ...fallback,
    dairyBrandsSummary,
    dairyItems: parseDairy(),
    seasonalVegetables: parseProduce(obj.seasonalVegetables, fallback.seasonalVegetables, 'veg'),
    seasonalFruits: parseProduce(obj.seasonalFruits, fallback.seasonalFruits, 'fruit'),
    localGrains: parseGrains(),
    grounded,
    note:
      typeof obj.note === 'string' && obj.note.trim().length > 0
        ? obj.note.trim().slice(0, 150)
        : `Refreshed ${fallback.season} mandi & local dairy intel for ${fallback.city}.`,
    updatedAtIso: new Date().toISOString(),
  };
}

interface BasketCandidate {
  id: string;
  name: string;
  regionalName: string;
  pillar: BasketPillar;
  category: EncyclopediaCategory;
  isVeg: boolean;
  unitKind: 'kg' | 'L' | 'dozen';
  unitPriceInr: number; // per kg, per L, or per dozen
  minUnitsPerPerson: number;
  baseUnitsPerPerson: number;
  maxUnitsPerPerson: number;
  step: number;
  // Nutrients per 1 unit (per 1kg = 10x100g, per 1L = 10x100ml, per 1 dozen eggs = 6x100g)
  proteinPerUnitG: number;
  fiberPerUnitG: number;
  ironPerUnitMg: number;
  calciumPerUnitMg: number;
  priority: number; // higher = protect first during trim & boost first on surplus
  photoUrl: string;
  brandName: string;
}

function formatQty(units: number, unitKind: 'kg' | 'L' | 'dozen'): string {
  const clean = Math.round(units * 2) / 2;
  const numStr = Number.isInteger(clean) ? String(clean) : clean.toFixed(1);
  if (unitKind === 'dozen') {
    const eggCount = Math.round(clean * 12);
    return `${eggCount} eggs (${numStr} doz)`;
  }
  return `${numStr} ${unitKind}`;
}

/**
 * Deterministic Monthly Grocery Budget Optimizer:
 * Maximizes daily Protein, Fiber, Iron & Calcium strictly within `budgetInr`
 * using the selected city's active local prices.
 */
export function generateMonthlyBudgetBasket(params: {
  city: IndianCityOption;
  budgetInr: number;
  familySize: BudgetFamilySize;
  dietMode: BudgetDietMode;
  cityPriceOverrides?: Record<string, CityGroceryPriceOverride>;
  groceryIntel?: CityGroceryIntelligence;
}): MonthlyBudgetBasketPlan {
  const safeBudget = Math.max(1200, Math.min(50000, Math.round(params.budgetInr)));
  const familyMeta = FAMILY_SIZE_META[params.familySize];
  const members = familyMeta.memberCount;
  const overrides = params.cityPriceOverrides ?? {};
  const intel = params.groceryIntel ?? getBaselineCityGroceryIntelligence(params.city);

  const getProteinPerKgPrice = (itemId: string, fallbackPer100: number): number => {
    const ov = overrides[itemId];
    const per100 =
      ov && Number.isFinite(ov.pricePer100Inr) && ov.pricePer100Inr > 0
        ? ov.pricePer100Inr
        : fallbackPer100;
    return Math.round(per100 * 10);
  };

  const milkPricePerL = (() => {
    const ov = overrides['toned_cow_milk'];
    if (ov && Number.isFinite(ov.pricePer100Inr) && ov.pricePer100Inr > 0) {
      return Math.round(ov.pricePer100Inr * 10);
    }
    const dairyMilk = intel.dairyItems[0];
    return dairyMilk ? Math.round(dairyMilk.priceInr * 10) : 56;
  })();

  const paneerPricePerKg = getProteinPerKgPrice(
    'fresh_paneer',
    intel.dairyItems[2]?.priceInr ?? 42,
  );
  const soyaPricePerKg = getProteinPerKgPrice('soya_chunks', 14);
  const moongPricePerKg = getProteinPerKgPrice('yellow_moong_dal', 14);
  const chanaPricePerKg = getProteinPerKgPrice('kala_kabuli_chana', 12);
  const peanutsPricePerKg = getProteinPerKgPrice('raw_peanuts', 16);
  const sattuPricePerKg = getProteinPerKgPrice('sattu_flour', 15);
  const eggDozenPrice = Math.round(
    (overrides['whole_eggs']?.pricePer100Inr ?? 14) * 6,
  );

  const primaryWheat = intel.localGrains[0];
  const primaryMillet = intel.localGrains[1];
  const veg1 = intel.seasonalVegetables[0];
  const veg2 = intel.seasonalVegetables[1] ?? intel.seasonalVegetables[0];
  const fruit1 = intel.seasonalFruits[0];
  const fruit2 = intel.seasonalFruits[1] ?? intel.seasonalFruits[0];

  const primaryDairyBrand = intel.dairyItems[0]?.brandHighlight || 'Local Dairy';

  const candidates: BasketCandidate[] = [
    {
      id: 'basket_soya_chunks',
      name: 'Soya Chunks (Dry)',
      regionalName: 'सोया बड़ी',
      pillar: 'protein',
      category: 'Dal & Pulses',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: soyaPricePerKg,
      minUnitsPerPerson: 0.5,
      baseUnitsPerPerson: 1.0,
      maxUnitsPerPerson: 2.0,
      step: 0.5,
      proteinPerUnitG: 520,
      fiberPerUnitG: 130,
      ironPerUnitMg: 104,
      calciumPerUnitMg: 3500,
      priority: 100,
      photoUrl: PHOTOS.beans,
      brandName: 'ICMR-NIN Verified',
    },
    {
      id: 'basket_moong_dal',
      name: 'Yellow Moong Dal',
      regionalName: 'पीली मूंग दाल',
      pillar: 'protein',
      category: 'Dal & Pulses',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: moongPricePerKg,
      minUnitsPerPerson: 0.5,
      baseUnitsPerPerson: 1.5,
      maxUnitsPerPerson: 3.0,
      step: 0.5,
      proteinPerUnitG: 240,
      fiberPerUnitG: 82,
      ironPerUnitMg: 39,
      calciumPerUnitMg: 750,
      priority: 92,
      photoUrl: PHOTOS.dal,
      brandName: 'ICMR-NIN Verified',
    },
    {
      id: 'basket_kala_chana',
      name: 'Kala / Kabuli Chana',
      regionalName: 'काला चना',
      pillar: 'protein',
      category: 'Dal & Pulses',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: chanaPricePerKg,
      minUnitsPerPerson: 0.5,
      baseUnitsPerPerson: 1.0,
      maxUnitsPerPerson: 2.5,
      step: 0.5,
      proteinPerUnitG: 205,
      fiberPerUnitG: 171,
      ironPerUnitMg: 62,
      calciumPerUnitMg: 1500,
      priority: 90,
      photoUrl: PHOTOS.beans,
      brandName: 'ICMR-NIN Verified',
    },
    {
      id: 'basket_peanuts',
      name: 'Raw Peanuts (Moongphali)',
      regionalName: 'मूंगफली',
      pillar: 'protein',
      category: 'Dry Fruits & Seeds',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: peanutsPricePerKg,
      minUnitsPerPerson: 0.5,
      baseUnitsPerPerson: 0.5,
      maxUnitsPerPerson: 1.5,
      step: 0.5,
      proteinPerUnitG: 258,
      fiberPerUnitG: 85,
      ironPerUnitMg: 34,
      calciumPerUnitMg: 540,
      priority: 82,
      photoUrl: PHOTOS.peanuts,
      brandName: 'ICMR-NIN Verified',
    },
    {
      id: 'basket_sattu',
      name: 'Roasted Chana / Sattu',
      regionalName: 'चना सत्तू',
      pillar: 'protein',
      category: 'Grains & Roti',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: sattuPricePerKg,
      minUnitsPerPerson: 0,
      baseUnitsPerPerson: 0.5,
      maxUnitsPerPerson: 1.5,
      step: 0.5,
      proteinPerUnitG: 206,
      fiberPerUnitG: 150,
      ironPerUnitMg: 52,
      calciumPerUnitMg: 580,
      priority: 76,
      photoUrl: PHOTOS.grains,
      brandName: 'ICMR-NIN Verified',
    },
    {
      id: 'basket_wheat_atta',
      name: primaryWheat?.name || 'Whole Wheat Atta',
      regionalName: primaryWheat?.regionalName || 'गेहूँ आटा',
      pillar: 'grains',
      category: 'Grains & Roti',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: primaryWheat?.pricePerKgInr || 42,
      minUnitsPerPerson: 3.0,
      baseUnitsPerPerson: 5.0,
      maxUnitsPerPerson: 7.0,
      step: 1.0,
      proteinPerUnitG: (primaryWheat?.proteinPer100 ?? 11.8) * 10,
      fiberPerUnitG: (primaryWheat?.fiberPer100 ?? 11.2) * 10,
      ironPerUnitMg: (primaryWheat?.ironMgPer100 ?? 4.1) * 10,
      calciumPerUnitMg: (primaryWheat?.calciumMgPer100 ?? 34) * 10,
      priority: 95,
      photoUrl: PHOTOS.grains,
      brandName: `${params.city.city} Chakki`,
    },
    {
      id: 'basket_millet',
      name: primaryMillet?.name || 'Jowar / Ragi Millet',
      regionalName: primaryMillet?.regionalName || 'मिलेट आटा',
      pillar: 'grains',
      category: 'Grains & Roti',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: primaryMillet?.pricePerKgInr || 54,
      minUnitsPerPerson: 0,
      baseUnitsPerPerson: 1.0,
      maxUnitsPerPerson: 2.0,
      step: 0.5,
      proteinPerUnitG: (primaryMillet?.proteinPer100 ?? 9.5) * 10,
      fiberPerUnitG: (primaryMillet?.fiberPer100 ?? 11.0) * 10,
      ironPerUnitMg: (primaryMillet?.ironMgPer100 ?? 4.5) * 10,
      calciumPerUnitMg: (primaryMillet?.calciumMgPer100 ?? 140) * 10,
      priority: 72,
      photoUrl: PHOTOS.grains,
      brandName: 'Local Mandi',
    },
    {
      id: 'basket_milk',
      name: `${primaryDairyBrand} Toned / Cow Milk`,
      regionalName: 'टोन्ड / गाय का दूध',
      pillar: 'dairy',
      category: 'Dairy',
      isVeg: true,
      unitKind: 'L',
      unitPriceInr: milkPricePerL,
      minUnitsPerPerson: 4,
      baseUnitsPerPerson: 10,
      maxUnitsPerPerson: 18,
      step: 1,
      proteinPerUnitG: 32,
      fiberPerUnitG: 0,
      ironPerUnitMg: 1,
      calciumPerUnitMg: 1200,
      priority: 88,
      photoUrl: PHOTOS.milk,
      brandName: primaryDairyBrand,
    },
    {
      id: 'basket_paneer',
      name: `${primaryDairyBrand} Fresh Paneer`,
      regionalName: 'ताज़ा पनीर',
      pillar: 'dairy',
      category: 'Dairy',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: paneerPricePerKg,
      minUnitsPerPerson: 0,
      baseUnitsPerPerson: params.dietMode === 'veg' ? 0.5 : 0.5,
      maxUnitsPerPerson: 1.5,
      step: 0.5,
      proteinPerUnitG: 180,
      fiberPerUnitG: 0,
      ironPerUnitMg: 2,
      calciumPerUnitMg: 2080,
      priority: 52,
      photoUrl: PHOTOS.paneer,
      brandName: primaryDairyBrand,
    },
    {
      id: 'basket_seasonal_veg',
      name: `Seasonal Sabzi (${veg1?.name.split('(')[0].trim() || 'Palak'} & ${
        veg2?.name.split('(')[0].trim() || 'Lauki'
      })`,
      regionalName: 'मौसमी हरी सब्ज़ियाँ',
      pillar: 'vegetables',
      category: 'Vegetables (Sabzi)',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: Math.round(((veg1?.priceInr ?? 36) + (veg2?.priceInr ?? 38)) / 2),
      minUnitsPerPerson: 3,
      baseUnitsPerPerson: 5,
      maxUnitsPerPerson: 9,
      step: 1,
      proteinPerUnitG: 24,
      fiberPerUnitG: 30,
      ironPerUnitMg: 24,
      calciumPerUnitMg: 850,
      priority: 86,
      photoUrl: PHOTOS.greens,
      brandName: `${params.city.city} Sabzi Mandi`,
    },
    {
      id: 'basket_seasonal_fruit',
      name: `Seasonal Fruits (${fruit1?.name.split('(')[0].trim() || 'Guava'} & ${
        fruit2?.name.split('(')[0].trim() || 'Banana'
      })`,
      regionalName: 'मौसमी ताज़े फल',
      pillar: 'fruits',
      category: 'Fruits (Phal)',
      isVeg: true,
      unitKind: 'kg',
      unitPriceInr: Math.round(((fruit1?.priceInr ?? 58) + (fruit2?.priceInr ?? 55)) / 2),
      minUnitsPerPerson: 1,
      baseUnitsPerPerson: 3,
      maxUnitsPerPerson: 6,
      step: 1,
      proteinPerUnitG: 14,
      fiberPerUnitG: 36,
      ironPerUnitMg: 3,
      calciumPerUnitMg: 180,
      priority: 68,
      photoUrl: PHOTOS.fruits,
      brandName: `${params.city.city} Fruit Mandi`,
    },
  ];

  if (params.dietMode === 'egg' || params.dietMode === 'non_veg') {
    candidates.push({
      id: 'basket_whole_eggs',
      name: 'Farm Whole Eggs',
      regionalName: 'अंडे',
      pillar: 'protein',
      category: 'Packaged & Grocery',
      isVeg: false,
      unitKind: 'dozen',
      unitPriceInr: eggDozenPrice,
      minUnitsPerPerson: 1,
      baseUnitsPerPerson: 3,
      maxUnitsPerPerson: 6,
      step: 1,
      proteinPerUnitG: 78, // 12 eggs * 6.5g
      fiberPerUnitG: 0,
      ironPerUnitMg: 10.8,
      calciumPerUnitMg: 336,
      priority: 84,
      photoUrl: PHOTOS.eggs,
      brandName: 'Local Poultry',
    });
  }

  if (params.dietMode === 'non_veg') {
    candidates.push({
      id: 'basket_chicken_breast',
      name: 'Fresh Chicken Breast (Lean)',
      regionalName: 'चिकन ब्रेस्ट',
      pillar: 'protein',
      category: 'Packaged & Grocery',
      isVeg: false,
      unitKind: 'kg',
      unitPriceInr: Math.round(270 * getCityPriceMultiplier(params.city)),
      minUnitsPerPerson: 0,
      baseUnitsPerPerson: 1.0,
      maxUnitsPerPerson: 2.5,
      step: 0.5,
      proteinPerUnitG: 260,
      fiberPerUnitG: 0,
      ironPerUnitMg: 10,
      calciumPerUnitMg: 110,
      priority: 60,
      photoUrl: PHOTOS.chicken,
      brandName: 'Local Fresh Cut',
    });
  }

  // Initialize working quantities scaled by family size
  const state = candidates.map((c) => {
    const raw = c.baseUnitsPerPerson * members;
    const snapped = Math.round(raw / c.step) * c.step;
    const minQ = Math.round((c.minUnitsPerPerson * members) / c.step) * c.step;
    const maxQ = Math.round((c.maxUnitsPerPerson * members) / c.step) * c.step;
    return {
      c,
      qty: Math.max(minQ, Math.min(maxQ, snapped)),
      minQ,
      maxQ,
    };
  });

  const calcTotal = () =>
    state.reduce((acc, s) => acc + Math.round(s.qty * s.c.unitPriceInr), 0);

  // Step A: Trim down lower-priority items first if base exceeds budget
  let guard = 0;
  while (calcTotal() > safeBudget && guard < 300) {
    guard += 1;
    // Try trimming above minQ first (lowest priority first)
    const trimmable = state
      .filter((s) => s.qty - s.c.step >= s.minQ && s.qty > 0)
      .sort((a, b) => a.c.priority - b.c.priority);
    if (trimmable.length > 0) {
      trimmable[0].qty = Math.round((trimmable[0].qty - trimmable[0].c.step) * 10) / 10;
      continue;
    }
    // Tight budget mode: trim even below minQ (lowest priority first, keeping core protein & atta)
    const hardTrimmable = state
      .filter((s) => s.qty - s.c.step >= 0 && s.qty > 0)
      .sort((a, b) => a.c.priority - b.c.priority);
    if (hardTrimmable.length === 0) break;
    hardTrimmable[0].qty = Math.round((hardTrimmable[0].qty - hardTrimmable[0].c.step) * 10) / 10;
  }

  // Step B: If budget has surplus, boost protein/calcium/fiber-rich staples without exceeding budget
  let boostGuard = 0;
  while (boostGuard < 120) {
    boostGuard += 1;
    const remaining = safeBudget - calcTotal();
    if (remaining < 40) break;

    const boostable = state
      .filter((s) => {
        const stepCost = Math.round(s.c.step * s.c.unitPriceInr);
        return s.qty + s.c.step <= s.maxQ && stepCost <= remaining;
      })
      .sort((a, b) => {
        // Favor high protein/nutrition value & balanced boost
        const aRatio = a.qty / Math.max(0.5, a.maxQ);
        const bRatio = b.qty / Math.max(0.5, b.maxQ);
        if (Math.abs(aRatio - bRatio) > 0.15) return aRatio - bRatio;
        return b.c.priority - a.c.priority;
      });

    if (boostable.length === 0) break;
    boostable[0].qty = Math.round((boostable[0].qty + boostable[0].c.step) * 10) / 10;
  }

  const activeRows = state.filter((s) => s.qty > 0);
  const items: BudgetBasketItem[] = activeRows.map((s) => {
    const monthlyCostInr = Math.round(s.qty * s.c.unitPriceInr);
    const denom = 30 * members;
    return {
      id: s.c.id,
      name: s.c.name,
      regionalName: s.c.regionalName,
      pillar: s.c.pillar,
      category: s.c.category,
      isVeg: s.c.isVeg,
      quantityLabel: formatQty(s.qty, s.c.unitKind),
      quantityUnits: s.qty,
      unitKind: s.c.unitKind,
      unitPriceInr: s.c.unitPriceInr,
      unitPriceLabel: `₹${s.c.unitPriceInr}/${s.c.unitKind}`,
      monthlyCostInr,
      dailyProteinPerPersonG: Math.round(((s.qty * s.c.proteinPerUnitG) / denom) * 10) / 10,
      dailyFiberPerPersonG: Math.round(((s.qty * s.c.fiberPerUnitG) / denom) * 10) / 10,
      dailyIronPerPersonMg: Math.round(((s.qty * s.c.ironPerUnitMg) / denom) * 10) / 10,
      dailyCalciumPerPersonMg: Math.round((s.qty * s.c.calciumPerUnitMg) / denom),
      photoUrl: s.c.photoUrl,
      brandName: s.c.brandName,
    };
  });

  const totalMonthlyCostInr = items.reduce((acc, i) => acc + i.monthlyCostInr, 0);
  const avgDailyProteinPerPersonG =
    Math.round(items.reduce((acc, i) => acc + i.dailyProteinPerPersonG, 0) * 10) / 10;
  const avgDailyFiberPerPersonG =
    Math.round(items.reduce((acc, i) => acc + i.dailyFiberPerPersonG, 0) * 10) / 10;
  const avgDailyIronPerPersonMg =
    Math.round(items.reduce((acc, i) => acc + i.dailyIronPerPersonMg, 0) * 10) / 10;
  const avgDailyCalciumPerPersonMg = items.reduce(
    (acc, i) => acc + i.dailyCalciumPerPersonMg,
    0,
  );

  return {
    cityLabel: `${params.city.city}, ${params.city.state}`,
    budgetInr: safeBudget,
    familySize: params.familySize,
    familySizeLabel: familyMeta.label,
    memberCount: members,
    dietMode: params.dietMode,
    totalMonthlyCostInr,
    remainingBudgetInr: Math.max(0, safeBudget - totalMonthlyCostInr),
    avgDailyProteinPerPersonG,
    avgDailyFiberPerPersonG,
    avgDailyIronPerPersonMg,
    avgDailyCalciumPerPersonMg,
    items,
    optimizationNote: `Optimized for ${familyMeta.label} (${params.dietMode === 'veg' ? '100% Veg' : params.dietMode === 'egg' ? 'Eggetarian' : 'Non-Veg'}) using ${params.city.city} local rates — maximizing daily protein, fiber, iron & calcium within ₹${safeBudget.toLocaleString('en-IN')}.`,
  };
}

/**
 * Converts a monthly budget basket item into a FoodEncyclopediaItem for 1-tap Smart Buy List import.
 */
export function budgetItemToBuyListEntry(item: BudgetBasketItem): {
  food: FoodEncyclopediaItem;
  unitNote: string;
} {
  const baseFood = AFFORDABLE_PROTEIN_CATALOG.find(
    (p) => item.id.includes(p.id) || p.name.toLowerCase() === item.name.toLowerCase(),
  );

  return {
    unitNote: `${item.quantityLabel} (~₹${item.monthlyCostInr}/mo)`,
    food: {
      id: item.id,
      foodName: item.name,
      regionalName: item.regionalName,
      category: item.category,
      region: 'All India',
      isVeg: item.isVeg,
      isRareRegional: false,
      brandName: item.brandName,
      photoUrl: item.photoUrl,
      servingSizes: ['100g', '1 Bowl', '1 Piece'],
      cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
      bowlGrams: 100,
      pieceGrams: 100,
      pieceLabel: item.quantityLabel,
      defaultCookingMethod: 'Cooked',
      calories: baseFood?.caloriesPer100 ?? 180,
      protein: baseFood?.proteinPer100 ?? 12,
      carbs: baseFood?.carbsPer100 ?? 25,
      totalFat: baseFood?.fatPer100 ?? 4,
      saturatedFat: 1,
      fiber: baseFood?.fiberPer100 ?? 4,
      totalSugar: 2,
      addedSugar: 0,
      calcium: 80,
      iron: 3,
      magnesium: 45,
      potassium: 280,
      sodium: 20,
      vitamins: ['B', 'C'],
      foodBenefits: [`Monthly budget staple (${item.quantityLabel})`],
      considerations: ['Buy fresh weekly for vegetables, fruits, and dairy.'],
      allergens: item.category === 'Dairy' ? ['Milk / Lactose'] : ['None'],
      source: 'ICMR-NIN Food Composition Tables',
    },
  };
}

/**
 * Converts a single City Grocery Dashboard item (Dairy, Vegetable, Fruit, or Grain) into a FoodEncyclopediaItem for "+ Buy".
 */
export function cityGroceryCardItemToBuyFood(params: {
  id: string;
  name: string;
  regionalName: string;
  category: EncyclopediaCategory;
  brandName: string;
  photoUrl: string;
  proteinPer100: number;
  fiberPer100?: number;
  note: string;
}): FoodEncyclopediaItem {
  return {
    id: `city_${params.id}`,
    foodName: params.name,
    regionalName: params.regionalName,
    category: params.category,
    region: 'All India',
    isVeg: true,
    isRareRegional: false,
    brandName: params.brandName,
    photoUrl: params.photoUrl,
    servingSizes: ['100g', '1 Bowl', '1 Piece'],
    cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'],
    bowlGrams: 100,
    pieceGrams: 100,
    pieceLabel: '100g',
    defaultCookingMethod: 'Cooked',
    calories: 140,
    protein: params.proteinPer100,
    carbs: 20,
    totalFat: 2,
    saturatedFat: 0.5,
    fiber: params.fiberPer100 ?? 3,
    totalSugar: 3,
    addedSugar: 0,
    calcium: 60,
    iron: 2,
    magnesium: 35,
    potassium: 260,
    sodium: 18,
    vitamins: ['A', 'C'],
    foodBenefits: [params.note],
    considerations: ['Rates reflect local city mandi / dairy booth estimates.'],
    allergens: params.category === 'Dairy' ? ['Milk / Lactose'] : ['None'],
    source: 'ICMR-NIN Food Composition Tables',
  };
}
