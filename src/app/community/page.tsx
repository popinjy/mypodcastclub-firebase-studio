
'use client';

import { useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { CreatePost } from '@/components/community/create-post';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import type { CommunityPost } from '@/lib/types';
import { Loader2, Rss, LogIn } from 'lucide-react';
import { FeedItemCard } from '@/components/community/feed-item-card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';

export default function CommunityPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  // Query is now dependent on the user being present
  const postsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null; // Do not query if user is not logged in
    return query(
      collection(firestore, 'communityPosts'), 
      orderBy('timestamp', 'desc')
    );
  }, [firestore, user]);

  const { data: feed, isLoading: isLoadingFeed } = useCollection<CommunityPost>(postsQuery);

  const renderEmptyState = () => (
    <div className="text-center py-16 border-2 border-dashed rounded-lg">
      <Rss className="mx-auto h-12 w-12 text-muted-foreground" />
      <p className="text-xl font-semibold mt-4">The Feed is Quiet</p>
      <p className="text-muted-foreground mt-2">No one has posted yet. Be the first!</p>
    </div>
  );

  const renderLoggedOutState = () => (
     <Card className="flex flex-col items-center justify-center p-8 text-center">
        <CardContent className="p-0 space-y-4">
            <LogIn className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-semibold">Log in to join the conversation.</h3>
            <p className="text-muted-foreground mt-2">
                The community feed is only available to members. Log in to see posts and share your thoughts.
            </p>
            <Button asChild className="mt-4">
                <Link href="/login?redirect=/community">Log In</Link>
            </Button>
        </CardContent>
    </Card>
  );

  const isLoading = isUserLoading || isLoadingFeed;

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
            
            {/* The CreatePost component already handles its own auth check */}
            <CreatePost />

            {isUserLoading && (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            )}
            
            {!isUserLoading && !user && renderLoggedOutState()}

            {!isUserLoading && user && (
              <>
                {isLoadingFeed ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : feed && feed.length > 0 ? (
                  <div className="space-y-6">
                    {feed.map(item => (
                      <FeedItemCard key={`${item.type}-${item.id}`} item={item} />
                    ))}
                  </div>
                ) : (
                  renderEmptyState()
                )}
              </>
            )}

          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
