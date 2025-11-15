

export interface Club {
  id: string;
  name: string;
  description: string;
  interests: string[];
  imageUrl: string;
  imageHint: string;
  location: string;
  visibility: 'public' | 'private';
  publicCard?: boolean; // If true, a private club will show a public card
  ownerId: string;
  // Denormalized members map for security rules
  members?: { [userId: string]: 'owner' | 'member' };
  memberCount?: number;
  followers?: { [userId: string]: boolean };
  followerCount?: number;
  createdAt?: any;
  groupConversationId?: string;
}

export interface ClubEvent {
  id: string;
  clubId: string;
  clubName: string;
  title: string;
  details: string;
  date: any; // Firestore Timestamp
  time: string;
  timezone?: string;
  location: string;
  virtualLink?: string;
  podcastEpisodes?: Pick<PodcastEpisode, 'trackId' | 'collectionId' | 'podcastName' | 'episodeTitle' | 'artworkUrl'>[];
  rsvps?: { [userId: string]: 'going' | 'not-going' | 'maybe' };
  // Internal-only fields for form state
  hour?: string;
  minute?: string;
}

export interface PublicEvent {
  id: string;
  clubId: string;
  clubName: string;
  title: string;
  date: any; // Firestore Timestamp
  time: string;
  timezone?: string;
  location: string;
  virtualLink?: string;
  podcastEpisodes?: Pick<PodcastEpisode, 'trackId' | 'collectionId' | 'podcastName' | 'episodeTitle' | 'artworkUrl'>[];
}

export interface User {
    id: string;
    name: string;
    avatarUrl: string;
}

export interface UserLink {
  platform: string;
  url: string;
}

export interface NotificationSettings {
  newEvents: boolean;
  clubAnnouncements: boolean;
  suggestionUpdates: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  username?: string;
  bio?: string;
  links?: UserLink[];
  notificationSettings?: NotificationSettings;
}

export interface MembershipRequest {
    id: string;
    clubId: string;
    clubName: string;
    userId: string;
    userName: string;
    userAvatar: string;
    date: any; // Firestore Timestamp
    status: 'pending' | 'approved' | 'rejected';
}


export interface PodcastSuggestion {
    id: string;
    clubId: string; // Keep track of which club it belongs to
    trackId: number;
    collectionId?: number;
    podcastName: string;
    episodeTitle: string;
    artworkUrl: string;
    reason: string;
    suggestedBy: {
        id: string;
        name: string;
        avatarUrl: string;
    };
    status: 'pending' | 'approved' | 'rejected';
    votes: number;
    // Map to track which users have voted
    voters?: { [userId: string]: boolean };
    timestamp: any;
}

export interface PodcastEpisode {
    trackId: number;
    collectionId: number;
    podcastName: string;
    episodeTitle: string;
    artworkUrl: string;
    // Optional detailed fields
    description?: string;
    releaseDate?: string;
    duration?: number; // in milliseconds
    episodeUrl?: string;
    contentAdvisoryRating?: 'Clean' | 'Explicit' | string;
}

export interface PodcastShow {
    collectionId: number;
    artistName: string;
    collectionName: string;
    artworkUrl: string;
}

export interface Conversation {
    id: string;
    participantIds: string[];
    participantProfiles: { [userId: string]: Pick<UserProfile, 'name' | 'avatarUrl'> };
    lastMessage?: {
        text: string;
        timestamp: any;
        senderId: string;
    };
    // New fields for group/club messages
    type?: 'private' | 'group';
    name?: string; // e.g., Club name for group chats
    avatarUrl?: string; // e.g., Club image for group chats
    // Link back to the club for group chats
    clubId?: string;
}

export interface Message {
    id: string;
    conversationId: string;
    senderId: string;
    text: string;
    timestamp: any;
}

export interface CommunityPost {
    id: string;
    authorId: string;
    author: {
        name: string;
        avatarUrl: string;
    };
    topic: string;
    timestamp: any;
    replyCount?: number;
    type: 'post';
}

export interface CommunityReply {
    id:string;
    authorId: string;
    author: {
        name: string;
        avatarUrl: string;
    };
    comment: string;
    podcast?: Pick<PodcastEpisode, 'trackId' | 'collectionId' | 'podcastName' | 'episodeTitle' | 'artworkUrl'>;
    timestamp: any;
}

export interface FeedSuggestion extends PodcastSuggestion {
    type: 'suggestion';
    clubName?: string;
}
