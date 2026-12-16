import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  Check,
  Compass,
  Crown,
  ExternalLink,
  Heart,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import type { PlanTier, UserAccount, UserUsageRecord } from '../../types/nutriscan';
import { getCounterRemaining } from '../../utils/usageLimitsEngine';
import {
  buildLiveSearchLinks,
  DEFAULT_COMMUNITY_GROUPS,
  filterExploreChannels,
  PLATFORM_FILTER_OPTIONS,
  TOPIC_FILTER_OPTIONS,
  validateExternalChannelUrl,
  VERIFIED_EXPLORE_CHANNELS,
  type ChannelPlatform,
  type ChannelPlatformFilter,
  type ChannelTopic,
  type ChannelTopicFilter,
  type CommunityGroup,
  type CommunityPost,
  type ExploreChannel,
} from '../../utils/communityChannels';
import { sanitizePlainText } from '../../utils/securityGuards';
import { useUsageQuota } from '../../contexts/UsageQuotaContext';

interface GroupsViewProps {
  account: UserAccount;
  dailyUsage: UserUsageRecord;
  effectiveTier: PlanTier;
  onOpenPricing: () => void;
  onGroupsCountChanged: (count: number) => void;
}

const GROUPS_STORAGE_KEY = 'nutriscan_community_groups_v1';
const JOINED_GROUPS_KEY = 'nutriscan_joined_groups_v1';
const CUSTOM_CHANNELS_KEY = 'nutriscan_custom_channels_v1';
const SAVED_CHANNELS_KEY = 'nutriscan_saved_channels_v1';

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const PLATFORM_STYLES: Record<
  ChannelPlatform,
  { badgeBg: string; badgeText: string; label: string }
> = {
  YouTube: { badgeBg: '#FEF2F2', badgeText: '#DC2626', label: 'YouTube' },
  Reddit: { badgeBg: '#FFF7ED', badgeText: '#EA580C', label: 'Reddit' },
  X: { badgeBg: '#18181B', badgeText: '#FFFFFF', label: 'X (Twitter)' },
  Discord: { badgeBg: '#EEF2FF', badgeText: '#4F46E5', label: 'Discord' },
  Google: { badgeBg: '#EFF6FF', badgeText: '#2563EB', label: 'Google' },
};

export function GroupsView({
  account,
  dailyUsage,
  effectiveTier,
  onOpenPricing,
  onGroupsCountChanged,
}: GroupsViewProps) {
  const { showUpgradePrompt } = useUsageQuota();
  const [section, setSection] = useState<'communities' | 'explore'>('communities');

  // In-App Communities state
  const [groups, setGroups] = useState<CommunityGroup[]>(() =>
    readStorage<CommunityGroup[]>(GROUPS_STORAGE_KEY, DEFAULT_COMMUNITY_GROUPS),
  );
  const [joinedIds, setJoinedIds] = useState<string[]>(() =>
    readStorage<string[]>(`${JOINED_GROUPS_KEY}_${account.id}`, ['grp_indian_home_diet']),
  );
  const [groupLimitNotice, setGroupLimitNotice] = useState<string | null>(null);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [newPostText, setNewPostText] = useState('');
  const [newPostTag, setNewPostTag] = useState('');
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Create Group form
  const [grpName, setGrpName] = useState('');
  const [grpCategory, setGrpCategory] = useState('Indian Nutrition');
  const [grpGoal, setGrpGoal] = useState('');
  const [grpPrivacy, setGrpPrivacy] = useState<'Public' | 'Private'>('Public');

  // Explore Channels state
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<ChannelPlatformFilter>('All');
  const [topicFilter, setTopicFilter] = useState<ChannelTopicFilter>('All Topics');
  const [customChannels, setCustomChannels] = useState<ExploreChannel[]>(() =>
    readStorage<ExploreChannel[]>(CUSTOM_CHANNELS_KEY, []),
  );
  const [savedChannelIds, setSavedChannelIds] = useState<string[]>(() =>
    readStorage<string[]>(`${SAVED_CHANNELS_KEY}_${account.id}`, ['ch_reddit_fitness_india', 'ch_google_icmr_nin']),
  );
  const [addChannelOpen, setAddChannelOpen] = useState(false);

  // Suggest/Add Channel form
  const [chTitle, setChTitle] = useState('');
  const [chHandle, setChHandle] = useState('');
  const [chPlatform, setChPlatform] = useState<ChannelPlatform>('YouTube');
  const [chTopic, setChTopic] = useState<ChannelTopic>('Indian Nutrition');
  const [chUrl, setChUrl] = useState('');
  const [chDesc, setChDesc] = useState('');
  const [chError, setChError] = useState('');

  const groupQuota = useMemo(
    () =>
      getCounterRemaining(
        { ...dailyUsage, groupsJoinedCount: joinedIds.length },
        effectiveTier,
        'groupsJoinedCount',
      ),
    [dailyUsage, effectiveTier, joinedIds.length],
  );

  useEffect(() => {
    if (dailyUsage.groupsJoinedCount !== joinedIds.length) {
      onGroupsCountChanged(joinedIds.length);
    }
  }, [dailyUsage.groupsJoinedCount, joinedIds.length, onGroupsCountChanged]);

  const joinedSet = useMemo(() => new Set(joinedIds), [joinedIds]);
  const savedSet = useMemo(() => new Set(savedChannelIds), [savedChannelIds]);
  const allChannels = useMemo(
    () => [...customChannels, ...VERIFIED_EXPLORE_CHANNELS],
    [customChannels],
  );
  const filteredChannels = useMemo(
    () =>
      filterExploreChannels(allChannels, {
        query: searchQuery,
        platform: platformFilter,
        topic: topicFilter,
        savedIds: savedSet,
      }),
    [allChannels, searchQuery, platformFilter, topicFilter, savedSet],
  );
  const liveSearchLinks = useMemo(() => buildLiveSearchLinks(searchQuery), [searchQuery]);
  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) ?? null,
    [groups, activeGroupId],
  );

  const initials =
    account.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('') || 'NS';

  const persistGroups = (next: CommunityGroup[]) => {
    setGroups(next);
    writeStorage(GROUPS_STORAGE_KEY, next);
  };

  const toggleJoinGroup = (groupId: string) => {
    const isJoined = joinedSet.has(groupId);
    if (!isJoined && !groupQuota.isUnlimited && joinedIds.length >= groupQuota.limit) {
      const reason = `Group limit (${groupQuota.limit}) reached on your current plan. Upgrade to Plus, Pro, or Elite to join more communities.`;
      setGroupLimitNotice(reason);
      showUpgradePrompt('Groups Limit Reached', reason);
      return;
    }
    setGroupLimitNotice(null);
    const nextJoined = isJoined
      ? joinedIds.filter((id) => id !== groupId)
      : [...joinedIds, groupId];
    setJoinedIds(nextJoined);
    writeStorage(`${JOINED_GROUPS_KEY}_${account.id}`, nextJoined);
    onGroupsCountChanged(nextJoined.length);

    persistGroups(
      groups.map((g) =>
        g.id === groupId
          ? { ...g, memberCount: Math.max(1, g.memberCount + (isJoined ? -1 : 1)) }
          : g,
      ),
    );
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupQuota.isUnlimited && joinedIds.length >= groupQuota.limit) {
      const reason = `Group limit (${groupQuota.limit}) reached on your current plan. Upgrade to Plus, Pro, or Elite to create & join more groups.`;
      setCreateGroupOpen(false);
      setGroupLimitNotice(reason);
      showUpgradePrompt('Groups Limit Reached', reason);
      return;
    }
    const cleanName = sanitizePlainText(grpName, 60);
    if (cleanName.length < 3) return;
    const cleanGoal = sanitizePlainText(grpGoal, 60) || 'Consistent Indian Nutrition';

    const newGroup: CommunityGroup = {
      id: `grp_custom_${Date.now()}`,
      name: cleanName,
      category: grpCategory,
      goal: cleanGoal,
      privacy: grpPrivacy,
      memberCount: 1,
      description: `${cleanGoal} · Created by ${sanitizePlainText(account.fullName, 60)}.`,
      accentBg: '#ECFDF5',
      accentText: '#059669',
      posts: [
        {
          id: `post_init_${Date.now()}`,
          authorName: sanitizePlainText(account.fullName, 60),
          authorInitials: initials,
          authorCity: sanitizePlainText(account.onboarding.city, 60),
          createdAtLabel: 'Just now',
          text: `Welcome to ${cleanName}! Share your daily home-cooked meals, protein tips, and progress wins here.`,
          mealTag: grpCategory,
          likes: 1,
          likedByMe: true,
        },
      ],
    };

    persistGroups([newGroup, ...groups]);
    const nextJoined = [newGroup.id, ...joinedIds];
    setJoinedIds(nextJoined);
    writeStorage(`${JOINED_GROUPS_KEY}_${account.id}`, nextJoined);
    onGroupsCountChanged(nextJoined.length);
    setGroupLimitNotice(null);

    setGrpName('');
    setGrpGoal('');
    setCreateGroupOpen(false);
    setActiveGroupId(newGroup.id);
  };

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPost = sanitizePlainText(newPostText, 420);
    if (!activeGroup || !cleanPost) return;

    const post: CommunityPost = {
      id: `post_${Date.now()}`,
      authorName: sanitizePlainText(account.fullName, 60),
      authorInitials: initials,
      authorCity: sanitizePlainText(account.onboarding.city, 60),
      createdAtLabel: 'Just now',
      text: cleanPost,
      mealTag: sanitizePlainText(newPostTag, 28) || undefined,
      likes: 1,
      likedByMe: true,
    };

    persistGroups(
      groups.map((g) => (g.id === activeGroup.id ? { ...g, posts: [post, ...g.posts] } : g)),
    );
    setNewPostText('');
    setNewPostTag('');
  };

  const togglePostLike = (groupId: string, postId: string) => {
    persistGroups(
      groups.map((g) =>
        g.id !== groupId
          ? g
          : {
              ...g,
              posts: g.posts.map((p) =>
                p.id !== postId
                  ? p
                  : {
                      ...p,
                      likedByMe: !p.likedByMe,
                      likes: Math.max(0, p.likes + (p.likedByMe ? -1 : 1)),
                    },
              ),
            },
      ),
    );
  };

  const togglePostBookmark = (groupId: string, postId: string) => {
    persistGroups(
      groups.map((g) =>
        g.id !== groupId
          ? g
          : {
              ...g,
              posts: g.posts.map((p) =>
                p.id !== postId ? p : { ...p, bookmarkedByMe: !p.bookmarkedByMe },
              ),
            },
      ),
    );
  };

  const toggleBookmarkChannel = (channelId: string) => {
    const next = savedSet.has(channelId)
      ? savedChannelIds.filter((id) => id !== channelId)
      : [...savedChannelIds, channelId];
    setSavedChannelIds(next);
    writeStorage(`${SAVED_CHANNELS_KEY}_${account.id}`, next);
  };

  const handleAddChannel = (e: React.FormEvent) => {
    e.preventDefault();
    setChError('');
    if (chTitle.trim().length < 2) {
      setChError('Please enter a channel or community title.');
      return;
    }
    const validation = validateExternalChannelUrl(chUrl);
    if (!validation.valid || !validation.normalized) {
      setChError(validation.error ?? 'Please enter a valid https:// URL.');
      return;
    }

    const created: ExploreChannel = {
      id: `ch_custom_${Date.now()}`,
      name: chTitle.trim().slice(0, 64),
      handle: chHandle.trim().slice(0, 48) || new URL(validation.normalized).hostname.replace(/^www\./, ''),
      platform: chPlatform,
      topic: chTopic,
      description:
        chDesc.trim().slice(0, 180) ||
        `Community-verified ${chTopic.toLowerCase()} resource on ${chPlatform}.`,
      url: validation.normalized,
      isCustom: true,
      addedBy: account.email,
    };

    const next = [created, ...customChannels];
    setCustomChannels(next);
    writeStorage(CUSTOM_CHANNELS_KEY, next);

    setChTitle('');
    setChHandle('');
    setChUrl('');
    setChDesc('');
    setAddChannelOpen(false);
  };

  // Interactive Group Discussion Feed View
  if (activeGroup) {
    const isJoined = joinedSet.has(activeGroup.id);
    return (
      <div className="space-y-4 pb-32 pt-1">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveGroupId(null)}
            className="h-10 px-3.5 rounded-full bg-white shadow-xs border border-black/[0.06] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#111111]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Groups</span>
          </button>

          <button
            type="button"
            onClick={() => toggleJoinGroup(activeGroup.id)}
            className={`h-9 px-4 rounded-full text-[13px] font-semibold transition-all ${
              isJoined
                ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                : 'bg-[#18181B] text-white'
            }`}
          >
            {isJoined ? 'Joined ✓' : '+ Join'}
          </button>
        </div>

        <section className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-5 space-y-2">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[#059669]">
            <span>{activeGroup.category}</span>
            <span>·</span>
            <span>{activeGroup.memberCount.toLocaleString('en-IN')} members</span>
            {activeGroup.privacy === 'Private' && (
              <span className="inline-flex items-center gap-0.5 text-[#52525B]">
                <Lock className="w-3 h-3" /> Private
              </span>
            )}
          </div>
          <h1 className="font-display text-[22px] font-bold text-[#111111] leading-snug">
            {activeGroup.name}
          </h1>
          <p className="text-[13.5px] text-[#52525B] leading-relaxed">
            {activeGroup.description}
          </p>
        </section>

        {/* Publish New Meal Tip / Question */}
        <form
          onSubmit={handlePublishPost}
          className="rounded-[24px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] border border-black/[0.04] p-4 space-y-3"
        >
          <textarea
            rows={2}
            value={newPostText}
            onChange={(e) => setNewPostText(e.target.value)}
            placeholder="Share a healthy Indian meal tip, macro win, or nutrition question..."
            className="w-full rounded-2xl bg-[#F7F8FA] border border-black/[0.06] px-3.5 py-2.5 text-[13.5px] text-[#111111] placeholder:text-[#71717A] focus:outline-none focus:border-[#18181B] resize-none"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newPostTag}
              onChange={(e) => setNewPostTag(e.target.value)}
              placeholder="Optional tag (e.g. 28g Veg Protein)"
              className="flex-1 h-9 rounded-full bg-[#F7F8FA] border border-black/[0.06] px-3.5 text-[12px] text-[#111111] focus:outline-none focus:border-[#18181B]"
            />
            <button
              type="submit"
              disabled={!newPostText.trim()}
              className="h-9 px-4 rounded-full bg-[#18181B] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 hover:bg-[#27272A]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Post</span>
            </button>
          </div>
        </form>

        {/* Posts Feed */}
        <div className="space-y-3">
          {activeGroup.posts.map((post) => (
            <article
              key={post.id}
              className="rounded-[22px] bg-white shadow-[0_6px_20px_rgba(17,17,17,0.045)] border border-black/[0.04] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#18181B] text-white font-display font-bold text-[12px] flex items-center justify-center shrink-0">
                    {post.authorInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-[13.5px] text-[#111111] truncate">
                      {post.authorName}
                    </p>
                    <p className="text-[11.5px] text-[#71717A]">
                      {post.authorCity} · {post.createdAtLabel}
                    </p>
                  </div>
                </div>
                {post.mealTag && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold shrink-0">
                    {post.mealTag}
                  </span>
                )}
              </div>

              <p className="text-[13.5px] text-[#27272A] leading-relaxed">{post.text}</p>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => togglePostLike(activeGroup.id, post.id)}
                  className={`inline-flex items-center gap-1.5 text-[12px] font-semibold transition-colors ${
                    post.likedByMe ? 'text-[#E11D48]' : 'text-[#71717A] hover:text-[#111111]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-[#E11D48]' : ''}`} />
                  <span className="tabular-nums">{post.likes}</span>
                </button>
                <button
                  type="button"
                  onClick={() => togglePostBookmark(activeGroup.id, post.id)}
                  aria-label="Bookmark post"
                  className={`inline-flex items-center gap-1 text-[12px] font-semibold transition-colors ${
                    post.bookmarkedByMe ? 'text-[#059669]' : 'text-[#71717A] hover:text-[#111111]'
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${post.bookmarkedByMe ? 'fill-[#059669]' : ''}`}
                  />
                  <span>{post.bookmarkedByMe ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-32">
      {/* Top Header matching reference screenshot */}
      <div className="pt-1 flex items-center justify-between gap-2">
        <h1 className="font-display text-[30px] font-extrabold tracking-tight text-[#111111] leading-none">
          Groups
        </h1>

        <button
          type="button"
          onClick={() => setNotificationsOpen((v) => !v)}
          aria-label="Community notifications"
          className="w-11 h-11 rounded-full bg-white shadow-[0_6px_18px_rgba(17,17,17,0.06)] border border-black/[0.04] flex items-center justify-center text-[#111111] relative hover:bg-[#F9FAFB]"
        >
          <Bell className="w-5 h-5" />
          <span className="w-2 h-2 rounded-full bg-[#10B981] absolute top-2.5 right-3" />
        </button>
      </div>

      {notificationsOpen && (
        <div className="rounded-[20px] bg-white shadow-[0_10px_28px_rgba(17,17,17,0.08)] border border-black/[0.06] p-4 space-y-2 text-[12.5px]">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-[14px] text-[#111111]">
              Community Activity
            </span>
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              className="text-[#71717A] hover:text-[#111111]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[#52525B]">
            • Priya Nair shared a 44g Veg Protein meal in <strong>Vegetarian High-Protein India</strong>.
          </p>
          <p className="text-[#52525B]">
            • 15 verified channels are ready under <strong>Explore Channels</strong>.
          </p>
        </div>
      )}

      {/* Top Segmented Pill Switcher: In-App Communities | Explore Channels */}
      <div
        role="tablist"
        aria-label="Groups sections"
        className="grid grid-cols-2 gap-1 rounded-full bg-[#ECEEF2] p-1 border border-black/[0.05]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={section === 'communities'}
          onClick={() => setSection('communities')}
          className={`h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            section === 'communities'
              ? 'bg-white text-[#111111] shadow-[0_2px_10px_rgba(17,17,17,0.08)]'
              : 'text-[#52525B] hover:text-[#111111]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>In-App Communities</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'explore'}
          onClick={() => setSection('explore')}
          className={`h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            section === 'explore'
              ? 'bg-white text-[#111111] shadow-[0_2px_10px_rgba(17,17,17,0.08)]'
              : 'text-[#52525B] hover:text-[#111111]'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Explore Channels</span>
        </button>
      </div>

      {/* SECTION 1: IN-APP COMMUNITIES */}
      {section === 'communities' && (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-display text-[20px] font-bold text-[#111111]">
                Discover Groups
              </h2>
              <span
                data-testid="groups-quota-pill"
                className="px-2.5 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[11px] font-semibold text-[#374151] tabular-nums shrink-0"
              >
                {groupQuota.isUnlimited
                  ? 'Unlimited'
                  : `${joinedIds.length}/${groupQuota.limit} joined`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!groupQuota.isUnlimited && joinedIds.length >= groupQuota.limit) {
                  const reason = `Group limit (${groupQuota.limit}) reached on your current plan. Upgrade to Plus, Pro, or Elite to create & join more groups.`;
                  setGroupLimitNotice(reason);
                  showUpgradePrompt('Groups Limit Reached', reason);
                  return;
                }
                setGroupLimitNotice(null);
                setCreateGroupOpen(true);
              }}
              className="text-[13.5px] font-semibold text-[#52525B] hover:text-[#111111] inline-flex items-center gap-1 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Group</span>
            </button>
          </div>

          {groupLimitNotice && (
            <div className="rounded-[18px] bg-white border border-[#FDE68A] p-3.5 flex items-center justify-between gap-3 shadow-2xs">
              <p className="text-[12px] font-medium text-[#92400E] leading-snug">
                {groupLimitNotice}
              </p>
              <button
                type="button"
                onClick={onOpenPricing}
                className="h-8 px-3 rounded-full bg-[#111827] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Crown className="w-3 h-3 text-[#FBBF24]" />
                <span>Upgrade</span>
              </button>
            </div>
          )}

          <div className="space-y-3">
            {groups.map((group) => {
              const isJoined = joinedSet.has(group.id);
              return (
                <article
                  key={group.id}
                  className="rounded-[24px] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.05)] border border-black/[0.04] p-4 flex items-start gap-3.5"
                >
                  {/* Circular Avatar / Photo */}
                  <button
                    type="button"
                    onClick={() => setActiveGroupId(group.id)}
                    aria-label={`Open ${group.name} discussion feed`}
                    className="w-[58px] h-[58px] rounded-full overflow-hidden shrink-0 flex items-center justify-center shadow-xs"
                    style={{ backgroundColor: group.accentBg, color: group.accentText }}
                  >
                    {group.thumbnailUrl ? (
                      <img
                        src={group.thumbnailUrl}
                        alt={group.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Users className="w-6 h-6" />
                    )}
                  </button>

                  {/* Middle Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveGroupId(group.id)}
                        className="text-left min-w-0 group"
                      >
                        <h3 className="font-display font-bold text-[15.5px] text-[#111111] leading-snug group-hover:text-[#059669] transition-colors">
                          {group.name}
                        </h3>
                        <p className="text-[12.5px] text-[#71717A] tabular-nums mt-0.5">
                          {group.memberCount.toLocaleString('en-IN')} members
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleJoinGroup(group.id)}
                        className={`h-9 px-3.5 rounded-full text-[13px] font-semibold shrink-0 transition-all inline-flex items-center gap-1 ${
                          isJoined
                            ? 'bg-[#18181B] text-white'
                            : 'bg-white border border-black/[0.14] text-[#111111] hover:border-[#18181B]'
                        }`}
                      >
                        {isJoined ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Joined</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Join</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-[13px] text-[#52525B] leading-snug mt-2">
                      {group.description}
                    </p>

                    <button
                      type="button"
                      onClick={() => setActiveGroupId(group.id)}
                      className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#059669] hover:text-[#047857]"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Open discussion ({group.posts.length})</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: EXPLORE CHANNELS (100% REAL URLS + LIVE SEARCH ENGINE) */}
      {section === 'explore' && (
        <div className="space-y-3.5">
          {/* Live Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="explore-channels-search" className="sr-only">
              Search fitness, Indian diet, recipes, or health topics
            </label>
            <input
              id="explore-channels-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fitness, Indian diet, recipes, or health topics..."
              className="w-full h-12 pl-11 pr-10 rounded-full bg-white shadow-[0_6px_18px_rgba(17,17,17,0.05)] border border-black/[0.07] text-[13.5px] text-[#111111] placeholder:text-[#71717A] focus:outline-none focus:border-[#18181B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear channel search"
                className="w-7 h-7 rounded-full bg-[#F3F4F6] text-[#52525B] flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* 4 Quick Live-Search Action Pills (Appear dynamically on any query) */}
          {liveSearchLinks.length > 0 && (
            <div
              aria-label="Live external search actions"
              className="rounded-[20px] bg-white border border-black/[0.06] p-3 space-y-2 shadow-xs"
            >
              <p className="text-[11.5px] font-semibold text-[#52525B]">
                Live search &ldquo;{searchQuery.trim()}&rdquo; across platforms:
              </p>
              <div className="flex flex-wrap gap-2">
                {liveSearchLinks.map((action) => (
                  <a
                    key={action.platform}
                    href={action.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 transition-opacity hover:opacity-85"
                    style={{ backgroundColor: action.accentBg, color: action.accentText }}
                  >
                    <span>{action.label}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Platform Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {PLATFORM_FILTER_OPTIONS.map((opt) => {
              const active = platformFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlatformFilter(opt.id)}
                  className={`h-8 px-3.5 rounded-full text-[12px] font-semibold shrink-0 transition-all ${
                    active
                      ? 'bg-[#18181B] text-white shadow-xs'
                      : 'bg-white border border-black/[0.07] text-[#52525B] hover:text-[#111111]'
                  }`}
                >
                  {opt.label}
                  {opt.id === 'Saved' && savedChannelIds.length > 0
                    ? ` (${savedChannelIds.length})`
                    : ''}
                </button>
              );
            })}
          </div>

          {/* Topic Filter Chips + Add/Suggest Channel */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {TOPIC_FILTER_OPTIONS.map((topic) => {
                const active = topicFilter === topic;
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setTopicFilter(topic)}
                    className={`h-7 px-3 rounded-full text-[11.5px] font-semibold shrink-0 transition-all ${
                      active
                        ? 'bg-[#ECFDF5] border border-[#10B981] text-[#065F46]'
                        : 'bg-[#F3F4F6] text-[#52525B] hover:text-[#111111]'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[12px] font-medium text-[#71717A] tabular-nums">
              {filteredChannels.length} verified{' '}
              {filteredChannels.length === 1 ? 'channel' : 'channels'}
            </span>
            <button
              type="button"
              onClick={() => setAddChannelOpen(true)}
              className="h-8 px-3 rounded-full bg-white border border-black/[0.1] text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1 hover:border-[#18181B]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add / Suggest Channel</span>
            </button>
          </div>

          {/* Verified Real Channel Cards */}
          {filteredChannels.length === 0 ? (
            <div className="rounded-[24px] bg-white border border-black/[0.05] p-6 text-center space-y-2">
              <p className="font-display font-bold text-[15px] text-[#111111]">
                No matching channels found
              </p>
              <p className="text-[12.5px] text-[#71717A]">
                Try clearing filters or use the live search buttons above to explore directly.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredChannels.map((ch) => {
                const style = PLATFORM_STYLES[ch.platform];
                const isSaved = savedSet.has(ch.id);
                return (
                  <article
                    key={ch.id}
                    className="rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.048)] border border-black/[0.04] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                          style={{ backgroundColor: style.badgeBg, color: style.badgeText }}
                        >
                          {style.label}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-[#52525B] text-[11px] font-semibold">
                          {ch.topic}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleBookmarkChannel(ch.id)}
                        aria-label={isSaved ? `Remove ${ch.name} from saved` : `Save ${ch.name}`}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                          isSaved
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : 'bg-[#F7F8FA] text-[#71717A] hover:text-[#111111]'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#059669]' : ''}`} />
                      </button>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-[15.5px] text-[#111111] leading-snug">
                        {ch.name}
                      </h3>
                      <p className="font-mono text-[11.5px] text-[#71717A] mt-0.5 truncate">
                        {ch.handle}
                      </p>
                      <p className="text-[13px] text-[#52525B] leading-relaxed mt-1.5 line-clamp-2">
                        {ch.description}
                      </p>
                    </div>

                    <div className="pt-0.5 flex items-center justify-end">
                      <a
                        href={ch.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-4 rounded-full bg-[#18181B] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#27272A] active:scale-[0.98] transition-all"
                      >
                        <span>Open Channel</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL: CREATE GROUP */}
      {createGroupOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-group-title"
        >
          <form
            onSubmit={handleCreateGroup}
            className="w-full max-w-[390px] bg-white rounded-[28px] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="create-group-title" className="font-display text-[19px] font-bold text-[#111111]">
                Create Wellness Group
              </h2>
              <button
                type="button"
                onClick={() => setCreateGroupOpen(false)}
                aria-label="Close create group modal"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#3F3F46]">Group Name</span>
                <input
                  type="text"
                  required
                  value={grpName}
                  onChange={(e) => setGrpName(e.target.value)}
                  placeholder="e.g. Bhopal Morning Walk & Dal Club"
                  className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 text-[14px] focus:outline-none focus:border-[#18181B]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#3F3F46]">Category</span>
                  <select
                    value={grpCategory}
                    onChange={(e) => setGrpCategory(e.target.value)}
                    className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3 text-[13px] font-medium focus:outline-none focus:border-[#18181B]"
                  >
                    <option>Indian Nutrition</option>
                    <option>Fitness &amp; Gym</option>
                    <option>Fat Loss &amp; Muscle</option>
                    <option>Healthy Recipes</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#3F3F46]">Privacy</span>
                  <select
                    value={grpPrivacy}
                    onChange={(e) => setGrpPrivacy(e.target.value as 'Public' | 'Private')}
                    className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3 text-[13px] font-medium focus:outline-none focus:border-[#18181B]"
                  >
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#3F3F46]">Group Goal</span>
                <input
                  type="text"
                  value={grpGoal}
                  onChange={(e) => setGrpGoal(e.target.value)}
                  placeholder="e.g. Hit 80g veg protein & 8,000 daily steps"
                  className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 text-[13.5px] focus:outline-none focus:border-[#18181B]"
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[15px] hover:bg-[#27272A]"
            >
              Create &amp; Join Group
            </button>
          </form>
        </div>
      )}

      {/* MODAL: ADD / SUGGEST CHANNEL */}
      {addChannelOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-channel-title"
        >
          <form
            onSubmit={handleAddChannel}
            className="w-full max-w-[390px] bg-white rounded-[28px] p-6 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-channel-title" className="font-display text-[19px] font-bold text-[#111111]">
                Add / Suggest a Channel
              </h2>
              <button
                type="button"
                onClick={() => setAddChannelOpen(false)}
                aria-label="Close add channel modal"
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#3F3F46]">Channel Title</span>
                <input
                  type="text"
                  required
                  value={chTitle}
                  onChange={(e) => setChTitle(e.target.value)}
                  placeholder="e.g. Hebbars Kitchen Healthy"
                  className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 text-[13.5px]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#3F3F46]">Platform</span>
                  <select
                    value={chPlatform}
                    onChange={(e) => setChPlatform(e.target.value as ChannelPlatform)}
                    className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3 text-[13px]"
                  >
                    <option value="YouTube">YouTube</option>
                    <option value="Reddit">Reddit</option>
                    <option value="X">X (Twitter)</option>
                    <option value="Discord">Discord</option>
                    <option value="Google">Google</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#3F3F46]">Topic</span>
                  <select
                    value={chTopic}
                    onChange={(e) => setChTopic(e.target.value as ChannelTopic)}
                    className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3 text-[13px]"
                  >
                    <option value="Indian Nutrition">Indian Nutrition</option>
                    <option value="Fitness & Gym">Fitness &amp; Gym</option>
                    <option value="Healthy Recipes">Healthy Recipes</option>
                    <option value="Fat Loss & Muscle">Fat Loss &amp; Muscle</option>
                    <option value="Medical & Food Science">Medical &amp; Food Science</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#3F3F46]">Real HTTPS URL</span>
                <input
                  type="url"
                  required
                  value={chUrl}
                  onChange={(e) => setChUrl(e.target.value)}
                  placeholder="https://www.youtube.com/@..."
                  className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 text-[13px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#3F3F46]">Short Description</span>
                <input
                  type="text"
                  value={chDesc}
                  onChange={(e) => setChDesc(e.target.value)}
                  placeholder="Why this channel helps Indian nutrition..."
                  className="w-full h-11 rounded-2xl bg-[#F7F8FA] border border-black/[0.08] px-3.5 text-[13px]"
                />
              </label>
            </div>

            {chError && (
              <p className="text-[12px] font-medium text-[#DC2626] bg-[#FEF2F2] rounded-xl px-3 py-2">
                {chError}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-full bg-[#18181B] text-white font-semibold text-[15px]"
            >
              Add Verified Channel
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
