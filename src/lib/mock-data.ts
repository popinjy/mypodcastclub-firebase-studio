import type { Club } from '@/lib/types';
import placeholderImagesData from '@/lib/placeholder-images.json';

const images = placeholderImagesData.placeholderImages;

export const mockClubs: Club[] = [
  {
    id: 'readers-unite',
    name: 'Readers Unite',
    description: 'A cozy corner for book lovers to discuss everything from classic literature to contemporary fiction.',
    interests: ['books', 'literature', 'discussion'],
    memberCount: 24,
    nextEvent: {
      title: 'Discussion: "The Midnight Library"',
      date: new Date(new Date().setDate(new Date().getDate() + 5)),
    },
    imageUrl: images.find(img => img.id === 'book-club')?.imageUrl || '',
    imageHint: images.find(img => img.id === 'book-club')?.imageHint || '',
  },
  {
    id: 'peak-performers',
    name: 'Peak Performers',
    description: 'For those who love the great outdoors. We organize weekly hikes and occasional camping trips.',
    interests: ['hiking', 'outdoors', 'nature', 'adventure'],
    memberCount: 42,
    nextEvent: {
      title: 'Sunrise Hike at Eagle Peak',
      date: new Date(new Date().setDate(new Date().getDate() + 3)),
    },
    imageUrl: images.find(img => img.id === 'hiking-club')?.imageUrl || '',
    imageHint: images.find(img => img.id === 'hiking-club')?.imageHint || '',
  },
  {
    id: 'checkmate-champions',
    name: 'Checkmate Champions',
    description: 'Sharpen your mind and your moves. All skill levels are welcome for casual play and tournaments.',
    interests: ['chess', 'strategy', 'board-games'],
    memberCount: 18,
    nextEvent: {
      title: 'Weekly Blitz Tournament',
      date: new Date(new Date().setDate(new Date().getDate() + 2)),
    },
    imageUrl: images.find(img => img.id === 'chess-club')?.imageUrl || '',
    imageHint: images.find(img => img.id === 'chess-club')?.imageHint || '',
  },
  {
    id: 'gourmet-guild',
    name: 'Gourmet Guild',
    description: 'Explore the world of flavors with us. We share recipes, host potlucks, and explore local eateries.',
    interests: ['cooking', 'food', 'baking', 'dining'],
    memberCount: 31,
    nextEvent: {
      title: 'Italian Pasta Making Workshop',
      date: new Date(new Date().setDate(new Date().getDate() + 10)),
    },
    imageUrl: images.find(img => img.id === 'cooking-club')?.imageUrl || '',
    imageHint: images.find(img => img.id === 'cooking-club')?.imageHint || '',
  },
];
