'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import type { CommunityPost } from '@/lib/types';
import { Loader2, Rss, LogIn } from "lucide-react";
import { FeedItemCard } from '@/components/community/feed-item-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

type FeedItem = CommunityPost;

export default function PublicFeedPage() {
    const firestore = useFirestore();
    
    // This query is now safe for unauthenticated users because of the updated security rules.
    const postsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        // Removed orderBy to simplify the query and avoid complex index/rule interactions
        return query(collection(firestore, 'communityPosts'));
    }, [firestore]);

    const { data: feed, isLoading: isLoadingFeed } = useCollection<FeedItem>(postsQuery);

    const renderEmptyState = () => (
        <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <Rss className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="text-xl font-semibold mt-4">The Feed is Quiet</p>
            <p className="text-muted-foreground mt-2">No one has posted yet.</p>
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
                            <p className="text-muted-foreground">Discover what the community is talking about. Log in to join the conversation.</p>
                        </div>
                        
                        <Card>
                            <CardContent className="p-4 flex items-center justify-between">
                                <p className="text-muted-foreground font-medium">Want to post or reply?</p>
                                <Button asChild>
                                    <Link href="/login?redirect=/community">
                                    <LogIn className="mr-2 h-4 w-4" />
                                    Log In to Participate
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>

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
            </SidebarInset>
        </SidebarProvider>
    );
}
