
'use client';

import { useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { CreatePost } from '@/components/community/create-post';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, where } from 'firebase/firestore';
import type { CommunityPost } from '@/lib/types';
import { Loader2, Rss } from 'lucide-react';
import { FeedItemCard } from '@/components/community/feed-item-card';

export default function CommunityPage() {
  const firestore = useFirestore();

  // This query is now public and safe for all users because of the security rule.
  const postsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'communityPosts'), 
      where('isPublic', '==', true),
      orderBy('timestamp', 'desc')
    );
  }, [firestore]);

  const { data: feed, isLoading: isLoadingFeed } = useCollection<CommunityPost>(postsQuery);

  const renderEmptyState = () => (
    <div className="text-center py-16 border-2 border-dashed rounded-lg">
      <Rss className="mx-auto h-12 w-12 text-muted-foreground" />
      <p className="text-xl font-semibold mt-4">The Feed is Quiet</p>
      <p className="text-muted-foreground mt-2">No one has posted yet. Be the first!</p>
    </div>
  );

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="space-y-4">
              <h1 className="text-3xl font-headline font-bold text-foreground">Community Feed</h1>
              <p className="text-muted-foreground">Ask for podcast recommendations, or share your favorites with the community.</p>
            </div>
            
            {/* The CreatePost component now handles its own auth check */}
            <CreatePost />

            {isLoadingFeed && (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            )}

            {!isLoadingFeed && feed && feed.length > 0 ? (
              <div className="space-y-6">
                {feed.map(item => (
                  // Assuming FeedItemCard can handle both post and suggestion types
                  <FeedItemCard key={`${item.type}-${item.id}`} item={item} />
                ))}
              </div>
            ) : (
              !isLoadingFeed && renderEmptyState()
            )}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
