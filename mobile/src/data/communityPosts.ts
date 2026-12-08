// Seeded Community feed data, types, private-account markers, and #hashtag / @mention parser.

import type { PhotoSource } from './tokyo';

export type PostComment = {
  id: string;
  postId: string;
  authorId?: string;
  authorUsername: string;
  authorName: string;
  authorAvatarUrl?: string | null;
  content: string;
  mentions: string[];
  parentCommentId?: string | null;
  likesCount?: number;
  createdAt: string;
};

/** A single poll choice with its running vote count. */
export type PollOption = {
  id: string;
  text: string;
  votes: number;
};

export type CommunityPost = {
  id: string;
  authorId?: string;
  authorUsername: string;
  authorName: string;
  authorIsPrivate?: boolean;
  authorAvatarUrl?: string | null;
  content: string;
  /** Either a bundled asset source (`require(...)`) or an HTTPS/data URL string. */
  imageUrl?: string | PhotoSource | null;
  /** Present (2+ choices) when this post is a poll instead of a plain post. */
  pollOptions?: PollOption[] | null;
  hashtags: string[];
  mentions: string[];
  interests: string[];
  repostOfId?: string | null;
  repostedByUsername?: string | null;
  repostedByName?: string | null;
  likesCount: number;
  commentsCount: number;
  repostsCount: number;
  createdAt: string;
  /** Hidden by moderation; only the author (and staff) still get it from the server. */
  isHidden?: boolean;
};

export type CommunityNotificationKind =
  | 'follow_request'
  | 'follow_accepted'
  | 'post_like'
  | 'post_comment'
  | 'post_repost'
  | 'post_mention'
  | 'post_share'
  | 'moderation';

export type CommunityNotification = {
  id: string;
  actorUsername: string;
  actorName: string;
  kind: CommunityNotificationKind;
  postId?: string | null;
  preview?: string;
  isRead: boolean;
  createdAt: string;
};

export type DirectMessage = {
  id: string;
  senderUsername: string;
  recipientUsername: string;
  recipientId?: string;
  content: string;
  sharedPostId?: string | null;
  isRead: boolean;
  createdAt: string;
};

/**
 * Subset of seeded Azerbaijani travelers marked as private accounts so follow-request UX works
 * immediately. Feed authors (narmin.art, murad_routes) stay out: a private profile with a post
 * visible in the public feed is contradictory, so they are public.
 */
export const PRIVATE_SEED_USERNAMES = new Set<string>([
  'nergiz.bedelo',
  'ayten.babaye',
  'resad.sadiqo',
  'sebine.fereco',
  'zehra.sahbaz',
  'nicat.mirzey',
  'ulviyye.mecido',
  'togrul.haciye',
]);

/** Extracts unique lowercase #hashtags (supporting Azerbaijani/Latin/Cyrillic letters) and @mentions. */
export function extractHashtagsAndMentions(text: string): { hashtags: string[]; mentions: string[] } {
  const hashtags = new Set<string>();
  const mentions = new Set<string>();
  const tagMatches = text.match(/#([\p{L}\p{N}_]+)/gu) ?? [];
  for (const raw of tagMatches) {
    const clean = raw.slice(1).toLowerCase();
    if (clean) hashtags.add(clean);
  }
  const mentionMatches = text.match(/@([a-zA-Z0-9_.]+)/g) ?? [];
  for (const raw of mentionMatches) {
    const clean = raw.slice(1).toLowerCase().replace(/\.+$/, '');
    if (clean) mentions.add(clean);
  }
  return { hashtags: [...hashtags], mentions: [...mentions] };
}

const hrsAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const SEEDED_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    authorUsername: 'aysel.travels',
    authorName: 'Aysel Həsənova',
    authorIsPrivate: false,
    content:
      'Tokioda səhər 6:30-da Asakusa ətrafını gəzmək və yerli çayxanalarda səhər yeməyi tam fərqli hissdir — turist izdihamı olmadan həm foto çəkmək, həm də sakitliyi hiss etmək olur. @leyla.kyoto tövsiyənə görə təşəkkür! #yaponiya #tokio #marşrut #səyahət',
    imageUrl: require('../../assets/photos/restaurants/JP-1.jpg'),
    hashtags: ['yaponiya', 'tokio', 'marşrut', 'səyahət'],
    mentions: ['leyla.kyoto'],
    interests: ['culture', 'routes'],
    likesCount: 24,
    commentsCount: 2,
    repostsCount: 5,
    createdAt: hrsAgo(2),
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    authorUsername: 'leyla.kyoto',
    authorName: 'Leyla Əliyeva',
    authorIsPrivate: false,
    content:
      'Xaricə ilk dəfə gedənlər üçün kiçik məsləhət: Yaponiyada ictimai nəqliyyatda telefonla danışmaq etiketə zidd sayılır və demək olar hamı səssiz rejimdə oturur. #yaponiya #mədəniyyət #etiket',
    imageUrl: null,
    hashtags: ['yaponiya', 'mədəniyyət', 'etiket'],
    mentions: [],
    interests: ['culture'],
    likesCount: 31,
    commentsCount: 1,
    repostsCount: 9,
    createdAt: hrsAgo(5),
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    authorUsername: 'kenan.foodie',
    authorName: 'Kənan Bayramov',
    authorIsPrivate: false,
    content:
      'İstanbulda Sirkeci tərəfdə səhər simit və çaydan sonra axşam @emin_nomad ilə Karaköy balıqçısına getdik. Büdcə dostu və çox dadlı idi! #istanbul #türkiyə #mətbəx #yemək',
    imageUrl: require('../../assets/photos/restaurants/TR-1.jpg'),
    hashtags: ['istanbul', 'türkiyə', 'mətbəx', 'yemək'],
    mentions: ['emin_nomad'],
    interests: ['cuisine', 'local_cafes'],
    likesCount: 19,
    commentsCount: 1,
    repostsCount: 3,
    createdAt: hrsAgo(9),
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    authorUsername: 'narmin.art',
    authorName: 'Nərmin Məmmədova',
    authorIsPrivate: false,
    content:
      'Parisdə Orsay muzeyi cümə axşamları saat 21:45-ə qədər açıq olur və axşam saatlarında növbə yarıya düşür. İncəsənət sevənlər qeyd etsin 🎨 #paris #fransa #muzey #incəsənət',
    imageUrl: require('../../assets/photos/restaurants/FR-1.jpg'),
    hashtags: ['paris', 'fransa', 'muzey', 'incəsənət'],
    mentions: [],
    interests: ['architecture', 'culture'],
    likesCount: 42,
    commentsCount: 0,
    repostsCount: 11,
    createdAt: hrsAgo(14),
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    authorUsername: 'murad_routes',
    authorName: 'Murad Quliyev',
    authorIsPrivate: false,
    content:
      'ZeroShock marşrut planlayıcısı ilə 1 gündə 5 nöqtəni piyada gəzdim — vaxt itkisi sıfır oldu. Kimdəsə Seul üçün gizli kafe tövsiyəsi varsa paylaşsın ☕ #seul #koreya #marşrut #kafe',
    imageUrl: null,
    hashtags: ['seul', 'koreya', 'marşrut', 'kafe'],
    mentions: [],
    interests: ['routes', 'local_cafes'],
    likesCount: 16,
    commentsCount: 1,
    repostsCount: 2,
    createdAt: hrsAgo(24),
  },
  {
    id: '00000000-0000-4000-8000-000000000106',
    authorUsername: 'tural.eliyev',
    authorName: 'Tural Əliyev',
    authorIsPrivate: false,
    content:
      'İçərişəhərin dar küçələrində səhər gəzintisi və @aysel.travels ilə Qız Qalası ətrafında foto tur. Öz şəhərimizə turist gözü ilə baxmaq başqa zövqdür! #bakı #azərbaycan #foto #kəşf',
    imageUrl: require('../../assets/photos/restaurants/AZ-2.jpg'),
    hashtags: ['bakı', 'azərbaycan', 'foto', 'kəşf'],
    mentions: ['aysel.travels'],
    interests: ['photography', 'architecture'],
    likesCount: 28,
    commentsCount: 0,
    repostsCount: 6,
    createdAt: hrsAgo(48),
  },
  {
    id: '00000000-0000-4000-8000-000000000107',
    authorUsername: 'emin_nomad',
    authorName: 'Emin Rzayev',
    authorIsPrivate: false,
    content: 'Sizcə hansı Avropa ölkəsi səyahət üçün daha cibə uyğundur? #avropa #büdcə #səyahət',
    imageUrl: null,
    pollOptions: [
      { id: 'o1', text: 'Portuqaliya', votes: 42 },
      { id: 'o2', text: 'Polşa', votes: 27 },
      { id: 'o3', text: 'Macarıstan', votes: 18 },
    ],
    hashtags: ['avropa', 'büdcə', 'səyahət'],
    mentions: [],
    interests: ['routes', 'culture'],
    likesCount: 12,
    commentsCount: 0,
    repostsCount: 1,
    createdAt: hrsAgo(7),
  },
];

export const SEEDED_USER_REPOSTS: Record<string, { postId: string; createdAt: string }[]> = {
  'aysel.travels': [{ postId: '00000000-0000-4000-8000-000000000102', createdAt: hrsAgo(3) }],
  'leyla.kyoto': [{ postId: '00000000-0000-4000-8000-000000000101', createdAt: hrsAgo(1) }],
  emin_nomad: [{ postId: '00000000-0000-4000-8000-000000000103', createdAt: hrsAgo(4) }],
};

export const SEEDED_POST_COMMENTS: Record<string, PostComment[]> = {
  '00000000-0000-4000-8000-000000000101': [
    {
      id: 'seed-c1',
      postId: '00000000-0000-4000-8000-000000000101',
      authorUsername: 'leyla.kyoto',
      authorName: 'Leyla Əliyeva',
      content: 'Sevindim! Səhər saatlarında Asakusa çayxanası da açılır, mütləq yoxla @aysel.travels',
      mentions: ['aysel.travels'],
      createdAt: hrsAgo(1.5),
    },
    {
      id: 'seed-c2',
      postId: '00000000-0000-4000-8000-000000000101',
      authorUsername: 'emin_nomad',
      authorName: 'Emin Rzayev',
      content: 'İşıq möhtəşəm düşüb 👏 #tokio',
      mentions: [],
      createdAt: hrsAgo(1),
    },
  ],
  '00000000-0000-4000-8000-000000000102': [
    {
      id: 'seed-c3',
      postId: '00000000-0000-4000-8000-000000000102',
      authorUsername: 'kenan.foodie',
      authorName: 'Kənan Bayramov',
      content: 'Həqiqətən çox önəmli qaydadır, mən də ilk gün təəccüblənmişdim.',
      mentions: [],
      createdAt: hrsAgo(4),
    },
  ],
  '00000000-0000-4000-8000-000000000103': [
    {
      id: 'seed-c4',
      postId: '00000000-0000-4000-8000-000000000103',
      authorUsername: 'emin_nomad',
      authorName: 'Emin Rzayev',
      content: 'Növbəti dəfə Kadıköy bazarını da yoxlayaq!',
      mentions: [],
      createdAt: hrsAgo(7),
    },
  ],
  '00000000-0000-4000-8000-000000000105': [
    {
      id: 'seed-c5',
      postId: '00000000-0000-4000-8000-000000000105',
      authorUsername: 'aysel.travels',
      authorName: 'Aysel Həsənova',
      content: 'Ikseon-dong küçəsində kiçik hanok kafeləri əladır #seul',
      mentions: [],
      createdAt: hrsAgo(20),
    },
  ],
};
