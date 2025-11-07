
'use client';

import { useMemo, useState, useEffect } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { CreatePost } from "@/components/community/create-post";
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import type { CommunityPost, Club, PodcastSuggestion, FeedSuggestion } from '@/lib/types';
import { Loader2, Rss } from "lucide-react";
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { FeedItemCard } from '@/components/community/feed-item-card';

type FeedItem = CommunityPost;

export default function CommunityFeedPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    
    const postsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'communityPosts'), orderBy('timestamp', 'desc'));
    }, [firestore]);

    const { data: feed, isLoading: isLoadingFeed } = useCollection<FeedItem>(postsQuery);

    const isFeedLoading = isUserLoading || isLoadingFeed;

    const renderEmptyState = () => {
        return (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <Rss className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="text-xl font-semibold mt-4">The Feed is Quiet</p>
                <p className="text-muted-foreground mt-2">No one has posted yet. Be the first!</p>
            </div>
        )
    };

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8">
                    <div className="max-w-3xl mx-auto space-y-8">
                        <div className="space-y-4">
                            <h1 className="text-3xl font-headline font-bold text-foreground">Community Feed</h1>
                            <p className="text-muted-foreground">Ask for podcast recommendations, or share your favorites with the community. This feed is open to all subscribers of My Podcast Club.</p>
                        </div>
                        
                        <CreatePost />

                        {isFeedLoading && (
                            <div className="flex justify-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                            </div>
                        )}

                        {!isFeedLoading && feed && feed.length > 0 ? (
                             <div className="space-y-6">
                                {feed.map(item => (
                                    <FeedItemCard key={`${item.type}-${item.id}`} item={item} />
                                ))}
                            </div>
                        ) : (
                            !isFeedLoading && renderEmptyState()
                        )}
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
