
import type { Club, ClubEvent, User, PodcastSuggestion, MembershipRequest } from './types';
import placeholderImagesData from './placeholder-images.json';

const getImageUrl = (id: string, fallback: string) => {
  const img = placeholderImagesData.placeholderImages.find(p => p.id === id);
  return img ? img.imageUrl : fallback;
}
const getImageHint = (id: string, fallback: string) => {
    const img = placeholderImagesData.placeholderImages.find(p => p.id === id);
    return img ? img.imageHint : fallback;
}

export const mockUsers: Record<string, User> = {
    'user-1': { id: 'user-1', name: 'Alex', avatarUrl: 'https://picsum.photos/seed/user1/100/100' },
    'user-2': { id: 'user-2', name: 'Ben', avatarUrl: 'https://picsum.photos/seed/user2/100/100' },
    'user-3': { id: 'user-3', name: 'Charlie', avatarUrl: 'https://picsum.photos/seed/user3/100/100' },
    'user-4': { id: 'user-4', name: 'Diana', avatarUrl: 'https://picsum.photos/seed/user4/100/100' },
}

export const mockClubs: Omit<Club, 'id' | 'ownerId'>[] = [
  {
    name: 'The Daily Dose',
    description: 'A club for fans of The Daily podcast. We meet weekly to discuss the latest episodes and current events.',
    interests: ['News', 'Politics', 'Current Events'],
    imageUrl: getImageUrl('podcast-club-1', 'https://picsum.photos/seed/club1/600/400'),
    imageHint: getImageHint('podcast-club-1', 'podcast listening'),
    location: 'New York, NY',
    visibility: 'public',
  },
  {
    name: 'Waveform Listeners',
    description: 'Tech enthusiasts unite! Join us to break down the latest from MKBHD and the Waveform crew.',
    interests: ['Technology', 'Gadgets', 'Creators'],
    imageUrl: getImageUrl('podcast-club-2', 'https://picsum.photos/seed/club2/600/400'),
    imageHint: getImageHint('podcast-club-2', 'podcast microphone'),
    location: 'San Francisco, CA',
    visibility: 'public',
  },
  {
    name: 'Crime Junkies Anonymous',
    description: 'A safe space for all the Crime Junkies. Full-body chills guaranteed. We discuss theories, evidence, and cold cases.',
    interests: ['True Crime', 'Mystery', 'Investigation'],
    imageUrl: getImageUrl('podcast-club-3', 'https://picsum.photos/seed/club3/600/400'),
    imageHint: getImageHint('podcast-club-3', 'headphones laughing'),
    location: 'Virtual',
    visibility: 'private',
  },
  {
    name: 'Acquired Tastes',
    description: 'For the business-minded. We analyze the greatest company stories and IPOs as covered by the Acquired podcast.',
    interests: ['Business', 'Startups', 'Technology'],
    imageUrl: getImageUrl('podcast-club-4', 'https://picsum.photos/seed/club4/600/400'),
    imageHint: getImageHint('podcast-club-4', 'retro microphone'),
    location: 'Austin, TX',
    visibility: 'public',
  },
];

const now = new Date();
export const mockEvents: Omit<ClubEvent, 'id' | 'clubId'>[] = [
    {
        clubName: 'Waveform Listeners',
        title: "Discussing the Humane AI Pin",
        date: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
        location: "Tech Hub Central",
        details: "We'll be diving deep into the controversial Humane AI Pin. Bring your thoughts and any reviews you've watched.",
        podcastTitle: "Waveform",
        podcastEpisodeTitle: "The Humane AI Pin is Here!",
        podcastArtworkUrl: "https://picsum.photos/seed/waveform/100/100"
    },
    {
        clubName: 'The Daily Dose',
        title: "Weekly Current Events Roundup",
        date: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
        location: "Virtual (Zoom)",
        details: "Covering the top stories from this week's episodes of The Daily.",
        podcastTitle: "The Daily",
        podcastEpisodeTitle: "A Weekend in the Country",
        podcastArtworkUrl: "https://picsum.photos/seed/thedaily1/100/100"
    },
    {
        clubName: 'Crime Junkies Anonymous',
        title: "The Laci Peterson Case",
        date: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000), // 2 weeks ago
        details: "Revisiting the infamous Laci Peterson case. What are your theories?",
        podcastTitle: "Crime Junkie",
        podcastEpisodeTitle: "MURDERED: Laci Peterson",
        podcastArtworkUrl: "https://picsum.photos/seed/crimejunkie/100/100"
    }
];

export const mockSuggestions: Omit<PodcastSuggestion, 'id' | 'clubId'>[] = [
    {
        podcastName: 'Huberman Lab',
        episodeTitle: 'The Science of Setting & Achieving Goals',
        artworkUrl: 'https://picsum.photos/seed/huberman/100/100',
        reason: "I think this would be a great episode for the new year, to help us all with our resolutions!",
        suggestedBy: mockUsers['user-2'],
        status: 'pending',
        votes: 12
    },
    {
        podcastName: 'SmartLess',
        episodeTitle: 'Will Ferrell',
        artworkUrl: 'https://picsum.photos/seed/smartless/100/100',
        reason: "Just a fun, lighthearted episode to listen to over the holidays.",
        suggestedBy: mockUsers['user-3'],
        status: 'approved',
        votes: 8
    },
    {
        podcastName: 'Acquired',
        episodeTitle: 'The Apple Vision Pro',
        artworkUrl: 'https://picsum.photos/seed/acquired/100/100',
        reason: "Given our club's focus on tech, this seems like a must-listen.",
        suggestedBy: mockUsers['user-4'],
        status: 'rejected',
        votes: 2
    }
];

export const mockRequests: Omit<MembershipRequest, 'id' | 'club'>[] = [
    {
        user: mockUsers['user-4'],
        date: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        status: 'pending'
    }
];
