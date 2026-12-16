export type BiologicalSex = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active';

export type DiscoverySource =
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'google'
  | 'friend_family'
  | 'play_store'
  | 'other';

export type WeightPace = 'gentle' | 'steady' | 'ambitious';

export type NutritionSupport = 'dietitian' | 'trainer' | 'not_currently';

export type DietPreference =
  | 'standard'
  | 'vegetarian'
  | 'eggetarian'
  | 'non_vegetarian'
  | 'vegan'
  | 'jain'
  | 'pescatarian'
  | 'other';

export type FoodAllergy =
  | 'none'
  | 'dairy'
  | 'peanuts'
  | 'tree_nuts'
  | 'egg'
  | 'gluten'
  | 'soy'
  | 'fish'
  | 'shellfish';

export type NutritionGoal =
  | 'maintain_wellness'
  | 'improve_nutrition'
  | 'lose_weight'
  | 'gain_muscle'
  | 'gut_health'
  | 'healthy_habits'
  | 'learn_indian_foods';

export type ExerciseActivity =
  | 'yoga'
  | 'walking'
  | 'running'
  | 'gym'
  | 'cycling'
  | 'swimming'
  | 'sports'
  | 'none';

export type DailyFoodHabit =
  | 'tea_coffee'
  | 'home_cooked'
  | 'fruits_vegetables'
  | 'packaged_snacks'
  | 'sweets_sugary_drinks';

export type MealsPerDay = '2' | '3' | '4_plus';
export type CookAtHome = 'yes' | 'no' | 'sometimes';

export interface DateOfBirth {
  month: string;
  day: number;
  year: number;
}

export interface OnboardingData {
  language: 'EN' | 'HI';
  sex: BiologicalSex;
  activityLevel: ActivityLevel;
  discoverySource: DiscoverySource;
  targetWeightKg: number;
  targetWeightUnit: 'kg' | 'lbs';
  weeklyPace: WeightPace;
  heightCm: number;
  heightUnit: 'cm' | 'ft';
  currentWeightKg: number;
  currentWeightUnit: 'kg' | 'lbs';
  dob: DateOfBirth;
  nutritionSupport: NutritionSupport;
  dietPreference: DietPreference;
  allergies: FoodAllergy[];
  mainGoal: NutritionGoal;
  exercises: ExerciseActivity[];
  foodHabits: DailyFoodHabit[];
  mealsPerDay: MealsPerDay;
  cookAtHome: CookAtHome;
  city: string;
  state: string;
}

export interface NutritionTargets {
  age: number;
  bmr: number;
  tdee: number;
  dailyCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatsGrams: number;
  fiberGrams: number;
  bmi: number;
  bmiStatus: 'Underweight' | 'Healthy' | 'Overweight' | 'Obese';
}

export type PaidPlanId = 'starter' | 'plus' | 'pro' | 'elite';

export type PlanTier =
  | PaidPlanId
  | 'trial_active'
  | 'trial_expired'
  | 'basic';

export type BillingCycle = 'trial' | 'monthly' | 'yearly';

export interface SubscriptionState {
  tier: PlanTier;
  billingCycle: BillingCycle;
  planLabel: string;
  pricePaidInr: number;
  trialStartedAt: string;
  trialEndsAt: string;
  planActivatedAt: string;
  planExpiresAt: string;
  paymentMethod?: string;
  trialUsed?: boolean;
}

export type UsageCounterKey =
  | 'scansUsed'
  | 'aiQuestionsUsed'
  | 'encyclopediaItemsOpened'
  | 'localShopsUsed'
  | 'onlineShopsUsed'
  | 'bodyChecksUsed'
  | 'mealSlotsUsed'
  | 'reportsUsed'
  | 'fitnessChecksUsed'
  | 'aiKitchenUsed'
  | 'habitsSelectedCount'
  | 'groupsJoinedCount'
  | 'progressPhotosCount';

export interface UserUsageRecord {
  uid: string;
  dateKey: string; // YYYY-MM-DD
  scansUsed: number;
  aiQuestionsUsed: number;
  encyclopediaItemsOpened: number;
  localShopsUsed: number;
  onlineShopsUsed: number;
  bodyChecksUsed: number;
  mealSlotsUsed: number;
  reportsUsed: number;
  fitnessChecksUsed: number;
  aiKitchenUsed: number;
  habitsSelectedCount: number;
  groupsJoinedCount: number;
  progressPhotosCount: number;
  micronutrientsFirstOpenedAt: string | null;
  analyticsFirstOpenedAt: string | null;
  updatedAtIso: string;
}

export interface MealMicronutrients {
  fiber: number; // g
  calciumMg: number; // mg
  ironMg: number; // mg
  potassiumMg: number; // mg
  sodiumMg: number; // mg
  addedSugarG: number; // g
}

export interface MealDishItem {
  name: string;
  portion: string;
  calories: number;
  protein: number;
}

export type BodyGoalTag =
  | 'Skin'
  | 'Hair'
  | 'Liver'
  | 'Heart'
  | 'Bones'
  | 'Digestion'
  | 'Brain'
  | 'Muscle';

export interface BodySystemSupportPill {
  system: string;
  goalTag?: BodyGoalTag;
  reason: string;
  tone: 'emerald' | 'amber' | 'rose' | 'blue' | 'violet';
}

export interface BodyHarmAlert {
  flag: 'Added Sugar' | 'High Sodium' | 'Saturated / Deep-Fried Fat' | 'Low Fiber';
  severity: 'amber' | 'coral';
  headline: string;
  guidance: string;
}

export interface LoggedMeal {
  id: string;
  name: string;
  dishNames: string[];
  mealType: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  micronutrients: MealMicronutrients;
  healthScore: number; // 1.0 - 10.0
  healthLabel: string;
  thumbnailUrl?: string;
  thumbnailVariant?: 'thali' | 'poha' | 'paneer' | 'salad';
  time: string;
  items: MealDishItem[];
  bodyBenefits: string[];
  smartTip: string;
  strengths?: string[];
  gaps?: string[];
  suitability?: string[];
  wellnessNote?: string;
  bodySystemsSupported?: BodySystemSupportPill[];
  potentialHarmAlerts?: BodyHarmAlert[];
}

export interface DailyIntake {
  dateKey: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  calciumMg: number;
  ironMg: number;
  potassiumMg: number;
  sodiumMg: number;
  addedSugarG: number;
  manualSugarG: number;
  waterGlasses: number;
  burnedCalories?: number;
  scansUsed: number;
  mealsLogged: LoggedMeal[];
}

export interface WeightLogEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  weightKg: number;
  createdAt: string;
}

export type ProgressPhotoCategory = 'full_body' | 'upper_body' | 'face_skin';

export type ProgressPhotoSubject =
  | 'full_body_physique'
  | 'partial_body_fitness'
  | 'face_or_skin_closeup'
  | 'rejected_non_body';

export interface ProgressPhotoEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  dataUrl: string;
  weightKg?: number;
  category?: ProgressPhotoCategory;
  photoSubject?: ProgressPhotoSubject;
  note?: string;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  firebaseUid?: string;
  fullName: string;
  email: string;
  mobileNumber: string; // Stored normalized as +91XXXXXXXXXX
  authProvider: 'password' | 'google' | 'microsoft' | 'phone';
  passwordHash?: string;
  passwordSalt?: string;
  onboarding: OnboardingData;
  targets: NutritionTargets;
  subscription: SubscriptionState;
  hasChosenPlan: boolean;
  streakDays: number;
  createdAt: string;
  updatedAt: string;
}

export interface RegisteredLeadRecord {
  id: string;
  uid: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  cityLocation: string;
  dietPreference: string;
  primaryGoal: string;
  selectedPlan: string;
  planTier: PlanTier;
  registeredAtIso: string;
  registeredAtIst: string;
  webhookStatus: 'sent' | 'queued' | 'manual';
  lastDispatchedAt?: string;
}

export type AppScreen =
  | 'welcome_showcase'
  | 'onboarding'
  | 'calculating'
  | 'auth'
  | 'pricing'
  | 'dashboard';

export type DashboardTab = 'home' | 'progress' | 'groups' | 'profile';

export type FeedbackRating = 'Good' | 'Better' | 'Best' | 'Amazing';

export type FeedbackTopic =
  | 'AI Food Scanner'
  | 'Nutrition Accuracy'
  | 'App Design'
  | 'Speed & Experience'
  | 'New Feature Idea';

export interface UserFeedbackRecord {
  id: string;
  uid: string;
  rating: FeedbackRating;
  topics: FeedbackTopic[];
  message: string;
  userName: string;
  userEmail: string;
  userMobile: string;
  activePlan: string;
  submittedAtIso: string;
  submittedAtIst: string;
  deliveryStatus: 'sent' | 'queued';
}

export type DayOfWeekKey = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';

export type MealSlotId =
  | 'early_morning'
  | 'breakfast'
  | 'mid_morning'
  | 'lunch'
  | 'evening_snack'
  | 'dinner';

export interface PlannedMealSlot {
  slotId: MealSlotId;
  slotLabel: string;
  time24: string; // HH:MM (24-hour, e.g. "08:30", "13:30", "20:30")
  dishName: string;
  portionNote: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  alarmEnabled: boolean;
}

export interface DayMealSchedule {
  dayKey: DayOfWeekKey;
  slots: PlannedMealSlot[];
}

export interface WeeklyMealPlanState {
  days: Record<DayOfWeekKey, DayMealSchedule>;
  dateOverrides: Record<string, PlannedMealSlot[]>; // Optional custom YYYY-MM-DD overrides
  updatedAt: string;
}

export interface TriggeredMealAlarm {
  alarmKey: string; // e.g. "2026-12-13_lunch_13:30"
  dateKey: string;
  dayKey: DayOfWeekKey;
  slot: PlannedMealSlot;
  triggeredAtLabel: string;
  isTest?: boolean;
}

export type AppComplaintCategory =
  | 'Scanner Issue'
  | 'Payment / Plan Issue'
  | 'Alarm / Planner Bug'
  | 'Account / Login'
  | 'Other';

export interface AppComplaintRecord {
  id: string;
  uid: string;
  category: AppComplaintCategory;
  description: string;
  attachmentNote?: string;
  screenshotName?: string;
  screenshotDataUrl?: string;
  userName: string;
  userEmail: string;
  userMobile: string;
  activePlan: string;
  submittedAtIso: string;
  submittedAtIst: string;
  deliveryStatus: 'sent' | 'queued';
}

export interface AiCoachGroundingSource {
  title: string;
  uri: string;
}

export interface AiCoachMessage {
  id: string;
  role: 'user' | 'coach';
  text: string;
  sources?: AiCoachGroundingSource[];
  grounded?: boolean;
  model?: string;
  timestampLabel: string;
  isError?: boolean;
}

export type EncyclopediaCategory =
  | 'Vegetables (Sabzi)'
  | 'Fruits (Phal)'
  | 'Dry Fruits & Seeds'
  | 'Grains & Roti'
  | 'Dal & Pulses'
  | 'Dairy'
  | 'Packaged & Grocery'
  | 'State Foods';

export type EncyclopediaRegion =
  | 'All India'
  | 'MP'
  | 'Punjab'
  | 'Rajasthan'
  | 'Gujarat'
  | 'Maharashtra'
  | 'South'
  | 'Bengal'
  | 'Bihar'
  | 'UP'
  | 'Kashmir'
  | 'Northeast';

export type ServingSizeOption = '100g' | '1 Bowl' | '1 Piece';

export type CookingMethodOption = 'Raw' | 'Boiled' | 'Cooked' | 'With Ghee' | 'Fried';

export type VitaminCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'K';

export interface FoodEncyclopediaItem {
  id: string;
  foodName: string;
  regionalName: string;
  searchAliases?: string[];
  category: EncyclopediaCategory;
  region: EncyclopediaRegion;
  isVeg: boolean;
  isRareRegional?: boolean;
  brandName: string | null;
  photoUrl: string;
  servingSizes: ['100g', '1 Bowl', '1 Piece'];
  bowlGrams: number;
  pieceGrams: number;
  pieceLabel: string;
  cookingMethods: ['Raw', 'Boiled', 'Cooked', 'With Ghee', 'Fried'];
  defaultCookingMethod: CookingMethodOption;
  // Nutritional values per 100g baseline (ICMR-NIN / Verified FSSAI Label)
  calories: number;
  protein: number;
  carbs: number;
  totalFat: number;
  saturatedFat: number;
  fiber: number;
  totalSugar: number;
  addedSugar: number;
  calcium: number; // mg
  iron: number; // mg
  magnesium: number; // mg
  potassium: number; // mg
  sodium: number; // mg
  vitamins: VitaminCode[];
  foodBenefits: string[];
  considerations: string[];
  allergens: string[];
  source: string;
  isLiveFetched?: boolean;
}

export interface BuyListItem {
  foodId: string;
  foodName: string;
  regionalName: string;
  category: EncyclopediaCategory;
  brandName: string | null;
  isVeg: boolean;
  photoUrl: string;
  quantity: number;
  unitNote: string;
  addedAt: string;
}

export interface IndianCityOption {
  label: string; // e.g. "Gwalior, MP"
  city: string;
  state: string;
  region: EncyclopediaRegion;
}
