
import type { Club, User, MembershipRequest, PodcastSuggestion, ClubEvent } from '@/lib/types';
import placeholderImagesData from '@/lib/placeholder-images.json';

const images = placeholderImagesData.placeholderImages;

// Helper to create a consistent date for mock data
const createMockDate = (daysToAdd: number): Date => {
  const baseDate = new Date('2024-07-20T12:00:00.000Z');
  baseDate.setDate(baseDate.getDate() + daysToAdd);
  return baseDate;
};

// Simulate a logged-in user
export const mockCurrentUser: User = { id: 'current-user-1', name: 'Carla Corner', avatarUrl: 'https://picsum.photos/seed/user/100/100' };


export const mockUsers: User[] = [
    { id: 'user-1', name: 'Alice Johnson', avatarUrl: 'https://picsum.photos/seed/user1/100/100' },
    { id: 'user-2', name: 'Bob Williams', avatarUrl: 'https://picsum.photos/seed/user2/100/100' },
    { id: 'user-3', name: 'Charlie Brown', avatarUrl: 'https://picsum.photos/seed/user3/100/100' },
    { id: 'user-4', name: 'Diana Prince', avatarUrl: 'https://picsum.photos/seed/user4/100/100' },
];

export const mockMembershipRequests: MembershipRequest[] = [
    {
        id: 'req-1',
        user: mockUsers[0],
        club: { id: 'podcast-pals', name: 'Podcast Pals' },
        date: new Date(),
        status: 'pending',
    },
    {
        id: 'req-2',
        user: mockUsers[1],
        club: { id: 'tech-talks', name: 'Tech Talks Weekly' },
        date: new Date(),
        status: 'pending',
    },
    {
        id: 'req-3',
        user: mockUsers[2],
        club: { id: 'podcast-pals', name: 'Podcast Pals' },
        date: new Date(),
        status: 'pending',
    },
    {
        id: 'req-4',
        user: mockUsers[3],
        club: { id: 'comedy-crew', name: 'Comedy Crew' },
        date: new Date(),
        status: 'pending',
    }
];

const allSuggestions: PodcastSuggestion[] = [
    {
        id: 'sugg-1',
        clubId: 'daily-dose',
        podcastName: 'Huberman Lab',
        episodeTitle: 'Dr. Paul Conti: How to Build & Maintain Healthy Relationships',
        artworkUrl: 'https://picsum.photos/seed/huberman/100/100',
        reason: 'I think this would be a great episode for our club to discuss mental health and relationships.',
        suggestedBy: mockUsers[3],
        status: 'pending',
        votes: 8,
    },
    {
        id: 'sugg-2',
        clubId: 'podcast-pals',
        podcastName: 'The Daily',
        episodeTitle: 'A Gold Rush in the Deep Sea',
        artworkUrl: 'https://picsum.photos/seed/thedaily/100/100',
        reason: 'This was a fascinating look at a new environmental issue. Very thought-provoking!',
        suggestedBy: mockUsers[0],
        status: 'pending',
        votes: 12,
    },
    {
        id: 'sugg-3',
        clubId: 'tech-talks',
        podcastName: 'Waveform',
        episodeTitle: 'The Humane AI Pin is Here!',
        artworkUrl: 'https://picsum.photos/seed/waveform/100/100',
        reason: 'Super relevant for our tech club, would love to hear what everyone thinks about this device.',
        suggestedBy: mockUsers[1],
        status: 'approved',
        votes: 25,
    },
     {
        id: 'sugg-4',
        clubId: 'comedy-crew',
        podcastName: 'Comedy Crew',
        episodeTitle: 'John Mulaney: The Comeback Kid',
        artworkUrl: 'https://picsum.photos/seed/smartless/100/100',
        reason: 'Just a hilarious episode, we need something lighthearted.',
        suggestedBy: mockUsers[2],
        status: 'rejected',
        votes: 2,
    },
     {
        id: 'sugg-5',
        clubId: 'podcast-pals',
        podcastName: 'Crime Junkie',
        episodeTitle: 'CONSPIRACY: The Death of Kurt Cobain',
        artworkUrl: 'https://picsum.photos/seed/crimejunkie/100/100',
        reason: 'A classic case, would be fun to dive into the theories.',
        suggestedBy: mockUsers[0],
        status: 'pending',
        votes: 5,
    },
];

const mockEvents: ClubEvent[] = [
    {
        id: 'evt-1',
        clubId: 'podcast-pals',
        clubName: 'Podcast Pals',
        title: 'Crime Junkie: "MURDERED: Ashley Nees"',
        date: createMockDate(5),
        location: 'Virtual Meeting',
        details: 'We\'ll be discussing the timeline and evidence in the Ashley Nees case. Come with your theories!',
        podcastTitle: 'Crime Junkie',
        podcastEpisodeTitle: 'MURDERED: Ashley Nees',
        podcastArtworkUrl: 'https://picsum.photos/seed/crimejunkie/100/100'
    },
    {
        id: 'evt-2',
        clubId: 'tech-talks',
        clubName: 'Tech Talks Weekly',
        title: 'Waveform: "The M4 iPad Pro Review!"',
        date: createMockDate(3),
        location: '123 Tech Ave, Silicon Valley',
        details: 'MKBHD dropped his review. Is the new iPad Pro worth the hype? Let\'s break it down.',
        podcastTitle: 'Waveform',
        podcastEpisodeTitle: 'The M4 iPad Pro Review!',
        podcastArtworkUrl: 'https://picsum.photos/seed/waveform/100/100'
    },
    {
        id: 'evt-3',
        clubId: 'comedy-crew',
        clubName: 'Comedy Crew',
        title: 'SmartLess: "Will Ferrell"',
        date: createMockDate(2),
        location: 'The Laugh Factory',
        details: 'A classic Will Ferrell episode. Get ready for some laughs.',
        podcastTitle: 'SmartLess',
        podcastEpisodeTitle: 'Will Ferrell',
        podcastArtworkUrl: 'https://picsum.photos/seed/smartless/100/100'
    },
    {
        id: 'evt-4',
        clubId: 'daily-dose',
        clubName: 'The Daily Dose',
        title: 'The Daily: "The State of the Presidential Race"',
        date: createMockDate(1),
        details: 'A deep dive into the latest polls and campaign strategies.',
        podcastTitle: 'The Daily',
        podcastEpisodeTitle: 'The State of the Presidential Race',
        podcastArtworkUrl: 'https://picsum.photos/seed/thedaily/100/100'
    },
    {
        id: 'evt-5',
        clubId: 'history-buffs',
        clubName: 'History Buffs',
        title: 'Dan Carlin\'s Hardcore History: "Blueprint for Armageddon I"',
        date: createMockDate(10),
        details: 'Starting the epic series on World War I. This first episode sets the stage.',
        podcastTitle: 'Dan Carlin\'s Hardcore History',
        podcastEpisodeTitle: 'Blueprint for Armageddon I',
        podcastArtworkUrl: 'https://picsum.photos/seed/dancarlin/100/100'
    },
    {
        id: 'evt-6',
        clubId: 'wellness-wave',
        clubName: 'Wellness Wave',
        title: 'On Purpose with Jay Shetty: "Emma Chamberlain On Her Struggle With Work-Life Balance & How To Not Lose Yourself"',
        date: createMockDate(12),
        details: 'A very relatable topic for all of us. Looking forward to hearing everyone\'s thoughts on balance.',
        podcastTitle: 'On Purpose with Jay Shetty',
        podcastEpisodeTitle: 'Emma Chamberlain On Her Struggle With Work-Life Balance & How To Not Lose Yourself',
        podcastArtworkUrl: 'https://picsum.photos/seed/jayshetty/100/100'
    },
     {
        id: 'evt-7',
        clubId: 'podcast-pals',
        clubName: 'Podcast Pals',
        title: 'Discussion of "A Gold Rush in the Deep Sea"',
        date: createMockDate(-10), // Past event
        location: 'Virtual Meeting',
        details: 'We discussed the environmental implications of deep sea mining.',
        podcastTitle: 'The Daily',
        podcastEpisodeTitle: 'A Gold Rush in the Deep Sea',
        podcastArtworkUrl: 'https://picsum.photos/seed/thedaily/100/100'
    },
     {
        id: 'evt-8',
        clubId: 'podcast-pals',
        clubName: 'Podcast Pals',
        title: 'Another Past Meeting',
        date: createMockDate(-30), // Past event
        location: 'Old Cafe',
        details: 'A discussion about a podcast from a while ago.',
        podcastTitle: 'Stuff You Should Know',
        podcastEpisodeTitle: 'How The Post Office Works',
        podcastArtworkUrl: 'https://picsum.photos/seed/sysk/100/100'
    },
     {
        id: 'evt-9',
        clubId: 'tech-talks',
        clubName: 'Tech Talks Weekly',
        title: 'Acquired: The Apple Vision Pro',
        date: createMockDate(-20), // Past event
        location: 'Conference Room B',
        details: 'Our thoughts on Apple\'s latest product release and its market impact.',
        podcastTitle: 'Acquired',
        podcastEpisodeTitle: 'The Apple Vision Pro',
        podcastArtworkUrl: 'https://picsum.photos/seed/acquired/100/100'
    }
];


export const mockClubs: Club[] = [
  {
    id: 'podcast-pals',
    ownerId: mockCurrentUser.id,
    name: 'Podcast Pals',
    description: 'A cozy corner for podcast lovers to discuss everything from true crime to tech deep dives.',
    interests: ['true crime', 'comedy', 'tech', 'discussion'],
    memberCount: 24,
    nextEvent: mockEvents.filter(e => e.clubId === 'podcast-pals' && e.date >= new Date()).sort((a,b) => a.date.getTime() - b.date.getTime())[0] || null,
    events: mockEvents.filter(e => e.clubId === 'podcast-pals'),
    imageUrl: images.find(img => img.id === 'podcast-club-1')?.imageUrl || '',
    imageHint: images.find(img => img.id === 'podcast-club-1')?.imageHint || '',
    location: 'New York, NY',
    visibility: 'public',
    suggestions: allSuggestions.filter(s => s.clubId === 'podcast-pals'),
    requests: mockMembershipRequests.filter(r => r.club.id === 'podcast-pals'),
    isMember: true,
  },
  {
    id: 'tech-talks',
    ownerId: mockCurrentUser.id,
    name: 'Tech Talks Weekly',
    description: 'For those who love the latest in technology. We discuss new gadgets, software, and the future of tech.',
    interests: ['technology', 'software', 'gadgets', 'AI'],
    memberCount: 42,
    nextEvent: mockEvents.filter(e => e.clubId === 'tech-talks' && e.date >= new Date()).sort((a,b) => a.date.getTime() - b.date.getTime())[0] || null,
    events: mockEvents.filter(e => e.clubId === 'tech-talks'),
    imageUrl: images.find(img => img.id === 'podcast-club-2')?.imageUrl || '',
    imageHint: images.find(img => img.id === 'podcast-club-2')?.imageHint || '',
    location: 'San Francisco, CA',
    visibility: 'public',
    suggestions: allSuggestions.filter(s => s.clubId === 'tech-talks'),
    requests: mockMembershipRequests.filter(r => r.club.id === 'tech-talks'),
    isMember: true,
  },
  {
    id: 'comedy-crew',
    ownerId: 'user-2', // This club is owned by someone else
    name: 'Comedy Crew',
    description: 'For the love of laughs! We listen to and discuss the best comedy podcasts out there.',
    interests: ['comedy', 'stand-up', 'improv', 'humor'],
    memberCount: 18,
    nextEvent: mockEvents.filter(e => e.clubId === 'comedy-crew' && e.date >= new Date()).sort((a,b) => a.date.getTime() - b.date.getTime())[0] || null,
    events: mockEvents.filter(e => e.clubId === 'comedy-crew'),
    imageUrl: images.find(img => img.id === 'podcast-club-3')?.imageUrl || '',
    imageHint: images.find(img => img.id === 'podcast-club-3')?.imageHint || '',
    location: 'Chicago, IL',
    visibility: 'private',
    suggestions: allSuggestions.filter(s => s.clubId === 'comedy-crew'),
    requests: mockMembershipRequests.filter(r => r.club.id === 'comedy-crew'),
    isMember: true, // Let's pretend the current user is a member
  },
  {
    id: 'daily-dose',
    ownerId: mockCurrentUser.id,
    name: 'The Daily Dose',
    description: 'A club for fans of daily news podcasts. We catch up on current events and discuss the big stories.',
    interests: ['news', 'current events', 'politics', 'world'],
    memberCount: 31,
    nextEvent: mockEvents.filter(e => e.clubId === 'daily-dose' && e.date >= new Date()).sort((a,b) => a.date.getTime() - b.date.getTime())[0] || null,
    events: mockEvents.filter(e => e.clubId === 'daily-dose'),
    imageUrl: images.find(img => img.id === 'podcast-club-4')?.imageUrl || '',
    imageHint: images.find(img => img.id === 'podcast-club-4')?.imageHint || '',
    location: 'Washington, D.C.',
    visibility: 'public',
    suggestions: allSuggestions.filter(s => s.clubId === 'daily-dose'),
    requests: [],
    isMember: true,
  },
  {
    id: 'history-buffs',
    ownerId: 'user-3', // Owned by another user
    name: 'History Buffs United',
    description: 'Diving deep into the past, one podcast at a time. From ancient Rome to modern conflicts.',
    interests: ['history', 'biography', 'historical events'],
    memberCount: 55,
    nextEvent: mockEvents.filter(e => e.clubId === 'history-buffs' && e.date >= new Date()).sort((a,b) => a.date.getTime() - b.date.getTime())[0] || null,
    events: mockEvents.filter(e => e.clubId === 'history-buffs'),
    imageUrl: 'https://picsum.photos/seed/historyclub/600/400',
    imageHint: 'library books',
    location: 'Boston, MA',
    visibility: 'public',
    suggestions: [],
    requests: [],
    isMember: false,
  },
  {
    id: 'wellness-wave',
    ownerId: 'user-4', // Owned by another user
    name: 'Wellness Wave',
    description: 'A club focused on mental and physical well-being through inspiring and informative podcasts.',
    interests: ['health', 'wellness', 'mindfulness', 'self-help'],
    memberCount: 28,
    nextEvent: mockEvents.filter(e => e.clubId === 'wellness-wave' && e.date >= new Date()).sort((a,b) => a.date.getTime() - b.date.getTime())[0] || null,
    events: mockEvents.filter(e => e.clubId === 'wellness-wave'),
    imageUrl: 'https://picsum.photos/seed/wellnessclub/600/400',
    imageHint: 'yoga meditation',
    location: 'Austin, TX',
    visibility: 'public',
    suggestions: [],
    requests: [],
    isMember: false,
  }
];

// Export all suggestions for the admin page
export const mockPodcastSuggestions: PodcastSuggestion[] = allSuggestions;

    