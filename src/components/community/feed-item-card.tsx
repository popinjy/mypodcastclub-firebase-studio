'use client';

import type { CommunityPost, FeedSuggestion } from '@/lib/types';
import { PostCard } from './post-card';
import { SuggestionCard } from './suggestion-card';

interface FeedItemCardProps {
  item: CommunityPost | FeedSuggestion;
}

export function FeedItemCard({ item }: FeedItemCardProps) {
  if (item.type === 'post') {
    return <PostCard post={item} />;
  }
  
  if (item.type === 'suggestion') {
    return <SuggestionCard suggestion={item} />;
  }

  return null;
}
