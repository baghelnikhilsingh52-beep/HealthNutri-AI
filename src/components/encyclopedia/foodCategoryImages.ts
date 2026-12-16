import catVegImg from '../../assets/images/cat_indian_vegetables_1797260452799.jpg';
import catFruitsImg from '../../assets/images/cat_indian_fruits_1797260455539.jpg';
import catDryFruitsImg from '../../assets/images/cat_dry_fruits_seeds_1797260456033.jpg';
import catGrainsImg from '../../assets/images/cat_indian_grains_roti_1797260457191.jpg';
import catDalImg from '../../assets/images/cat_indian_dal_pulses_1797260457009.jpg';
import catDairyImg from '../../assets/images/cat_indian_dairy_grocery_1797260456900.jpg';
import catGroceryImg from '../../assets/images/indian_superfoods_wellness_1797136117682.jpg';
import catStateImg from '../../assets/images/indian_thali_hero_1797136124504.jpg';
import type { EncyclopediaCategory } from '../../types/nutriscan';

export const CATEGORY_FALLBACK_PHOTO: Record<EncyclopediaCategory, string> = {
  'Vegetables (Sabzi)': catVegImg,
  'Fruits (Phal)': catFruitsImg,
  'Dry Fruits & Seeds': catDryFruitsImg,
  'Grains & Roti': catGrainsImg,
  'Dal & Pulses': catDalImg,
  Dairy: catDairyImg,
  'Packaged & Grocery': catGroceryImg,
  'State Foods': catStateImg,
};
