export type ChannelPlatform = 'YouTube' | 'Reddit' | 'X' | 'Discord' | 'Google';
export type ChannelPlatformFilter = 'All' | ChannelPlatform | 'Saved';
export type ChannelTopic =
  | 'Indian Nutrition'
  | 'Fitness & Gym'
  | 'Healthy Recipes'
  | 'Fat Loss & Muscle'
  | 'Medical & Food Science';
export type ChannelTopicFilter = 'All Topics' | ChannelTopic;

export interface ExploreChannel {
  id: string;
  name: string;
  handle: string;
  platform: ChannelPlatform;
  topic: ChannelTopic;
  description: string;
  url: string;
  isCustom?: boolean;
  addedBy?: string;
}

export interface LiveSearchAction {
  platform: 'YouTube' | 'Reddit' | 'X' | 'Google';
  label: string;
  url: string;
  accentBg: string;
  accentText: string;
}

export interface CommunityPost {
  id: string;
  authorName: string;
  authorInitials: string;
  authorCity: string;
  createdAtLabel: string;
  text: string;
  mealTag?: string;
  likes: number;
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
}

export interface CommunityGroup {
  id: string;
  name: string;
  category: string;
  goal: string;
  privacy: 'Public' | 'Private';
  memberCount: number;
  description: string;
  accentBg: string;
  accentText: string;
  thumbnailUrl?: string;
  posts: CommunityPost[];
}

export const PLATFORM_FILTER_OPTIONS: Array<{ id: ChannelPlatformFilter; label: string }> = [
  { id: 'All', label: 'All' },
  { id: 'YouTube', label: 'YouTube' },
  { id: 'Reddit', label: 'Reddit' },
  { id: 'X', label: 'X (Twitter)' },
  { id: 'Discord', label: 'Discord' },
  { id: 'Google', label: 'Google' },
  { id: 'Saved', label: 'Saved' },
];

export const TOPIC_FILTER_OPTIONS: ChannelTopicFilter[] = [
  'All Topics',
  'Indian Nutrition',
  'Fitness & Gym',
  'Healthy Recipes',
  'Fat Loss & Muscle',
  'Medical & Food Science',
];

export const VERIFIED_EXPLORE_CHANNELS: ExploreChannel[] = [
  // Reddit (4)
  {
    id: 'ch_reddit_fitness_india',
    name: 'r/Fitness_India',
    handle: 'reddit.com/r/Fitness_India',
    platform: 'Reddit',
    topic: 'Indian Nutrition',
    description:
      'Indian workout routines, home diet protein tips, vegetarian macro swaps & transformation support.',
    url: 'https://www.reddit.com/r/Fitness_India/',
  },
  {
    id: 'ch_reddit_indianfood',
    name: 'r/IndianFood',
    handle: 'reddit.com/r/IndianFood',
    platform: 'Reddit',
    topic: 'Healthy Recipes',
    description:
      'Traditional & healthy home-cooked Indian recipes, regional dals, sabzis, and ingredient guides.',
    url: 'https://www.reddit.com/r/IndianFood/',
  },
  {
    id: 'ch_reddit_nutrition',
    name: 'r/nutrition',
    handle: 'reddit.com/r/nutrition',
    platform: 'Reddit',
    topic: 'Medical & Food Science',
    description:
      'Evidence-based discussions on macronutrients, micronutrients, gut health, and metabolic science.',
    url: 'https://www.reddit.com/r/nutrition/',
  },
  {
    id: 'ch_reddit_healthyfood',
    name: 'r/HealthyFood',
    handle: 'reddit.com/r/HealthyFood',
    platform: 'Reddit',
    topic: 'Healthy Recipes',
    description:
      'Balanced everyday meal plates, practical calorie-smart swaps, and sustainable nutrition habits.',
    url: 'https://www.reddit.com/r/HealthyFood/',
  },

  // YouTube (4)
  {
    id: 'ch_yt_fittuber',
    name: 'Fit Tuber',
    handle: '@FitTuber',
    platform: 'YouTube',
    topic: 'Indian Nutrition',
    description:
      'Practical Indian nutrition, packaged food label awareness, and everyday healthy lifestyle habits.',
    url: 'https://www.youtube.com/@FitTuber',
  },
  {
    id: 'ch_yt_jeffnippard',
    name: 'Jeff Nippard',
    handle: '@JeffNippard',
    platform: 'YouTube',
    topic: 'Fat Loss & Muscle',
    description:
      'Science-backed hypertrophy, biomechanics, strength training, and evidence-based protein nutrition.',
    url: 'https://www.youtube.com/@JeffNippard',
  },
  {
    id: 'ch_yt_krishashok',
    name: 'Krish Ashok (Masala Lab)',
    handle: '@krishashok',
    platform: 'YouTube',
    topic: 'Medical & Food Science',
    description:
      'Food science behind Indian cooking, spices, fermentation, cookware, and debunking nutrition myths.',
    url: 'https://www.youtube.com/@krishashok',
  },
  {
    id: 'ch_yt_fitnessblender',
    name: 'FitnessBlender',
    handle: '@FitnessBlender',
    platform: 'YouTube',
    topic: 'Fitness & Gym',
    description:
      'Full-length guided home workouts, HIIT, low-impact cardio, and daily mobility sessions.',
    url: 'https://www.youtube.com/@FitnessBlender',
  },

  // X (Twitter) (2)
  {
    id: 'ch_x_indian_nutrition',
    name: 'Indian Fitness & Nutrition Feed',
    handle: 'X Live Search',
    platform: 'X',
    topic: 'Indian Nutrition',
    description:
      'Live discussions from Indian strength coaches, doctors, and registered dietitians on daily protein.',
    url: 'https://x.com/search?q=Indian%20nutrition%20protein%20fitness&src=typed_query',
  },
  {
    id: 'ch_x_nutrition_science',
    name: 'Evidence-Based Nutrition Science',
    handle: 'X Research Feed',
    platform: 'X',
    topic: 'Medical & Food Science',
    description:
      'Latest peer-reviewed nutrition threads, glycemic research, and practical metabolic health insights.',
    url: 'https://x.com/search?q=nutrition%20science%20metabolic%20health&src=typed_query',
  },

  // Discord (2)
  {
    id: 'ch_discord_fitness',
    name: 'r/Fitness Official Discord Hub',
    handle: 'discord.com/invite/fitness',
    platform: 'Discord',
    topic: 'Fitness & Gym',
    description:
      'Real-time macro check-ins, workout form checks, and daily accountability voice/text channels.',
    url: 'https://discord.com/invite/fitness',
  },
  {
    id: 'ch_discord_nutrition',
    name: 'Nutrition & Healthy Living Community',
    handle: 'Discord Server',
    platform: 'Discord',
    topic: 'Fat Loss & Muscle',
    description:
      'Active community servers for weekly meal prep, calorie tracking support, and habit streaks.',
    url: 'https://discord.com/servers/nutrition-716395119388426240',
  },

  // Google & Official Health Databases (3)
  {
    id: 'ch_google_icmr_nin',
    name: 'ICMR - National Institute of Nutrition (NIN)',
    handle: 'nin.res.in',
    platform: 'Google',
    topic: 'Indian Nutrition',
    description:
      'Official Indian dietary guidelines, Recommended Dietary Allowances (RDA), and IFCT food composition standards.',
    url: 'https://www.nin.res.in/',
  },
  {
    id: 'ch_google_who_diet',
    name: 'WHO Healthy Diet Fact Sheet',
    handle: 'who.int',
    platform: 'Google',
    topic: 'Medical & Food Science',
    description:
      'Global evidence-based standards for balanced macronutrients, fiber, sodium limits, and sugar intake.',
    url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet',
  },
  {
    id: 'ch_google_scholar',
    name: 'Google Scholar Nutrition Research',
    handle: 'scholar.google.com',
    platform: 'Google',
    topic: 'Medical & Food Science',
    description:
      'Peer-reviewed clinical papers on Indian diets, glycemic response, legumes, and preventive wellness.',
    url: 'https://scholar.google.com/scholar?q=Indian+diet+macronutrients+health',
  },
];

export const DEFAULT_COMMUNITY_GROUPS: CommunityGroup[] = [
  {
    id: 'grp_indian_home_diet',
    name: 'Indian Home Diet & Calorie Tracking',
    category: 'Indian Nutrition',
    goal: 'Daily Home-Cooked Balance',
    privacy: 'Public',
    memberCount: 49210,
    description: 'Beginner questions, katori portion tips, and everyday Indian thali wins.',
    accentBg: '#ECFDF5',
    accentText: '#059669',
    thumbnailUrl: '/src/assets/images/indian_thali_hero_1797136124504.jpg',
    posts: [
      {
        id: 'post_home_1',
        authorName: 'Ananya Verma',
        authorInitials: 'AV',
        authorCity: 'Pune',
        createdAtLabel: '2h ago',
        text: 'Swapping 1 plain roti for 100g grilled paneer + cucumber kachumber boosted my lunch protein from 14g to 31g without extra oil.',
        mealTag: 'Lunch Swap · 31g P',
        likes: 28,
      },
      {
        id: 'post_home_2',
        authorName: 'Rohan Mehta',
        authorInitials: 'RM',
        authorCity: 'Jaipur',
        createdAtLabel: '5h ago',
        text: 'Measuring tadka oil with a 1-teaspoon spoon instead of free-pouring saved ~180 hidden calories across dinner dal and sabzi.',
        mealTag: 'Kitchen Tip',
        likes: 41,
      },
    ],
  },
  {
    id: 'grp_fitness_workouts',
    name: 'Fitness & Workouts',
    category: 'Fitness & Gym',
    goal: 'Strength & Daily Activity',
    privacy: 'Public',
    memberCount: 35854,
    description: 'Share workouts, walking streaks, and recovery meals that match your calorie goals.',
    accentBg: '#EFF6FF',
    accentText: '#2563EB',
    posts: [
      {
        id: 'post_fit_1',
        authorName: 'Kabir Sharma',
        authorInitials: 'KS',
        authorCity: 'Bengaluru',
        createdAtLabel: '3h ago',
        text: 'Hit 10,000 steps + 45 min push workout today. Post-workout moong dal chilla with curd kept me full until dinner.',
        mealTag: 'Post-Workout · 26g P',
        likes: 19,
      },
    ],
  },
  {
    id: 'grp_veg_high_protein',
    name: 'Vegetarian High-Protein India',
    category: 'Indian Nutrition',
    goal: '100g+ Veg Protein Daily',
    privacy: 'Public',
    memberCount: 31420,
    description: 'Soya chunks, paneer, dahi, sprouts, and dal combinations for effortless veg protein.',
    accentBg: '#FEF3C7',
    accentText: '#B45309',
    thumbnailUrl: '/src/assets/images/indian_superfoods_wellness_1797136117682.jpg',
    posts: [
      {
        id: 'post_veg_1',
        authorName: 'Priya Nair',
        authorInitials: 'PN',
        authorCity: 'Kochi',
        createdAtLabel: '1h ago',
        text: '50g dry soya chunks bhurji + 1 katori hung curd + 2 phulkas = 44g clean vegetarian protein under 560 kcal!',
        mealTag: '44g Veg Protein',
        likes: 64,
      },
    ],
  },
  {
    id: 'grp_new_year',
    name: "New Year's Resolutions",
    category: 'Habits & Consistency',
    goal: '30-Day Logging Streak',
    privacy: 'Public',
    memberCount: 2949,
    description: 'Share your resolutions, stay on track with daily scans, and celebrate consistency.',
    accentBg: '#F0FDF4',
    accentText: '#15803D',
    posts: [
      {
        id: 'post_ny_1',
        authorName: 'Siddharth Rao',
        authorInitials: 'SR',
        authorCity: 'Hyderabad',
        createdAtLabel: '6h ago',
        text: 'Day 12 of logging every single meal including evening chai. Awareness alone cut my evening biscuit snacking in half.',
        mealTag: '12-Day Streak',
        likes: 22,
      },
    ],
  },
  {
    id: 'grp_muscle_gain',
    name: 'Muscle Gain & Bulking',
    category: 'Fat Loss & Muscle',
    goal: 'Lean Calorie Surplus',
    privacy: 'Public',
    memberCount: 27910,
    description: 'Eat in a clean Indian surplus and build lean muscle together with strength progression.',
    accentBg: '#F5F3FF',
    accentText: '#6D28D9',
    posts: [
      {
        id: 'post_bulk_1',
        authorName: 'Arjun Patel',
        authorInitials: 'AP',
        authorCity: 'Ahmedabad',
        createdAtLabel: '4h ago',
        text: 'Clean +300 kcal surplus combo: banana + roasted peanut butter + soaked oats + toned milk shake after lifting.',
        mealTag: 'Lean Bulk · 620 kcal',
        likes: 17,
      },
    ],
  },
  {
    id: 'grp_weight_loss',
    name: 'Weight Loss Support',
    category: 'Fat Loss & Muscle',
    goal: 'Sustainable Fat Loss',
    privacy: 'Public',
    memberCount: 39201,
    description: 'Stay accountable, share weekly weigh-ins, and ask practical diet questions without judgment.',
    accentBg: '#FFF1F2',
    accentText: '#BE123C',
    posts: [
      {
        id: 'post_wl_1',
        authorName: 'Meera Joshi',
        authorInitials: 'MJ',
        authorCity: 'Indore',
        createdAtLabel: '8h ago',
        text: 'Down 3.2 kg in 7 weeks without giving up family dal-chawal — just started eating salad first and tracking ghee teaspoons.',
        mealTag: '-3.2 kg Milestone',
        likes: 53,
      },
    ],
  },
];

/**
 * Strictly validates user-submitted external channel URLs.
 * Allows only public HTTPS URLs (blocks javascript:, data:, http:, localhost, private IP ranges).
 */
export function validateExternalChannelUrl(rawUrl: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a valid https:// channel URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Please enter a complete URL starting with https://' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only secure https:// links are allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    host === '0.0.0.0' ||
    host === '[::1]' ||
    !host.includes('.')
  ) {
    return { valid: false, error: 'Private or local network URLs cannot be added.' };
  }

  return { valid: true, normalized: parsed.toString() };
}

/**
 * Builds the 4 live external search URLs whenever the user types any keyword in Explore Channels.
 */
export function buildLiveSearchLinks(query: string): LiveSearchAction[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const encoded = encodeURIComponent(trimmed);

  return [
    {
      platform: 'YouTube',
      label: 'Search on YouTube',
      url: `https://www.youtube.com/results?search_query=${encoded}+fitness+nutrition`,
      accentBg: '#FEF2F2',
      accentText: '#DC2626',
    },
    {
      platform: 'Reddit',
      label: 'Search on Reddit',
      url: `https://www.reddit.com/search/?q=${encoded}`,
      accentBg: '#FFF7ED',
      accentText: '#EA580C',
    },
    {
      platform: 'X',
      label: 'Search on X',
      url: `https://x.com/search?q=${encoded}&src=typed_query`,
      accentBg: '#F4F4F5',
      accentText: '#18181B',
    },
    {
      platform: 'Google',
      label: 'Search on Google',
      url: `https://www.google.com/search?q=${encoded}+nutrition+science`,
      accentBg: '#EFF6FF',
      accentText: '#2563EB',
    },
  ];
}

export function filterExploreChannels(
  channels: ExploreChannel[],
  options: {
    query: string;
    platform: ChannelPlatformFilter;
    topic: ChannelTopicFilter;
    savedIds: Set<string>;
  },
): ExploreChannel[] {
  const q = options.query.trim().toLowerCase();
  const tokens = q
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length >= 3);

  const scored: Array<{ ch: ExploreChannel; score: number }> = [];

  for (const ch of channels) {
    if (options.platform === 'Saved') {
      if (!options.savedIds.has(ch.id)) continue;
    } else if (options.platform !== 'All' && ch.platform !== options.platform) {
      continue;
    }

    if (options.topic !== 'All Topics' && ch.topic !== options.topic) {
      continue;
    }

    if (!q) {
      scored.push({ ch, score: 1 });
      continue;
    }

    const haystack =
      `${ch.name} ${ch.handle} ${ch.platform} ${ch.topic} ${ch.description}`.toLowerCase();
    if (haystack.includes(q)) {
      scored.push({ ch, score: 100 });
      continue;
    }

    if (tokens.length > 1) {
      let hits = 0;
      for (const tok of tokens) {
        if (haystack.includes(tok)) hits += 1;
      }
      if (hits > 0) {
        scored.push({ ch, score: hits });
      }
    }
  }

  return scored.sort((a, b) => b.score - a.score).map((entry) => entry.ch);
}
