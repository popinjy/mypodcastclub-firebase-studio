export interface Club {
  id: string;
  name: string;
  description: string;
  interests: string[];
  memberCount: number;
  imageUrl: string;
  imageHint: string;
  location: string;
  visibility: 'public' | 'private';
  ownerId: string;
  isMember?: boolean;
  // Denormalized members map for security rules
  members?: { [userId: string]: 'owner' | 'member' };
}

export interface ClubEvent {
    // A synthetic ID for now, created from clubId + title
    id: string;
    clubId: string;
    clubName: string;
    title: string;
    date: Date;
    location?: string;
    details?: string;
    podcastTitle: string;
    podcastEpisodeTitle: string;
    podcastArtworkUrl: string;
}

export interface User {
    id: string;
    name: string;
    avatarUrl: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
}

export interface MembershipRequest {
    id: string;
    user: User;
    club: {
        id: string;
        name: string;
    };
    date: Date;
    status: 'pending' | 'approved' | 'rejected';
}

export interface PodcastSuggestion {
    id: string;
    clubId: string; // Keep track of which club it belongs to
    podcastName: string;
    episodeTitle: string;
    artworkUrl: string;
    reason: string;
    suggestedBy: User;
    status: 'pending' | 'approved' | 'rejected';
    votes: number;
}

export interface PodcastEpisode {
    podcastName: string;
    episodeTitle: string;
    artworkUrl: string;
}
