'use client';

import { useMemo } from 'react';
import { CreatePost } from '@/components/community/create-post';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import type { CommunityPost } from '@/lib/types';
import { Loader2, Rss } from 'lucide-react';
import { FeedItemCard } from '@/components/community/feed-item-card';

export function AuthenticatedFeed() {
  const { user } = useUser();
  const firestore = useFirestore();

  // This query will only run if the user is authenticated, because this component
  // is only rendered for authenticated users.
  const postsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'communityPosts'), orderBy('timestamp', 'desc'));
  }, [firestore, user]);

  const { data: feed, isLoading: isLoadingFeed } = useCollection<CommunityPost>(postsQuery);

  const renderEmptyState = () => (
    <div className="text-center py-16 border-2 border-dashed rounded-lg">
      <Rss className="mx-auto h-12 w-12 text-muted-foreground" />
      <p className="text-xl font-semibold mt-4">The Feed is Quiet</p>
      <p className="text-muted-foreground mt-2">No one has posted yet. Be the first!</p>
    </div>
  );

  return (
    <main className="p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="space-y-4">
          <h1 className="text-3xl font-headline font-bold text-foreground">Community Feed</h1>
          <p className="text-muted-foreground">Ask for podcast recommendations, or share your favorites with the community.</p>
        </div>
        
        <CreatePost />

        {isLoadingFeed && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {!isLoadingFeed && feed && feed.length > 0 ? (
          <div className="space-y-6">
            {feed.map(item => (
              <FeedItemCard key={`${item.type}-${item.id}`} item={item} />
            ))}
          </div>
        ) : (
          !isLoadingFeed && renderEmptyState()
        )}
      </div>
    </main>
  );
}
