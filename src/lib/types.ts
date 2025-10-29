

export interface Club {
  id: string;
  name: string;
  description: string;
  interests: string[];
  memberCount: number;
  nextEvent: {
    title: string;
    date: Date;
  };
  imageUrl: string;
  imageHint: string;
  location: string;
  visibility: 'public' | 'private';
  suggestions: PodcastSuggestion[];
}

export interface User {
    id: string;
    name: string;
    avatarUrl: string;
}

export interface MembershipRequest {
    id: string;
    user: User;
    club: {
        id: string;
        name: string;
    };
    date: Date;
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
