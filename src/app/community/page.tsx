'use client';

import { useMemo } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { CreatePost } from "@/components/community/create-post";
import { PostCard } from "@/components/community/post-card";
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import type { CommunityPost, Club } from '@/lib/types';
import { Loader2, Rss } from "lucide-react";


export default function CommunityFeedPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const associatedClubsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        // This is a bit tricky. We need to query for clubs where the user is either
        // a member/owner OR a follower. Firestore doesn't support OR queries on different fields.
        // The common approach is to run two separate queries and merge the results.
        // For simplicity here, we'll assume a denormalized field or separate queries handled elsewhere.
        // A more robust way is to have a `userClubs` subcollection on the user document.
        // Let's create two queries.
        const memberQuery = query(collection(firestore, 'clubs'), where(`members.${user.uid}`, 'in', ['owner', 'member']));
        const followerQuery = query(collection(firestore, 'clubs'), where(`followers.${user.uid}`, '==', true));
        
        return { memberQuery, followerQuery };

    }, [firestore, user]);

    const { data: memberClubs } = useCollection<Club>(associatedClubsQuery?.memberQuery);
    const { data: followedClubs } = useCollection<Club>(associatedClubsQuery?.followerQuery);
    
    const associatedClubIds = useMemo(() => {
        if (!memberClubs && !followedClubs) return null;
        const ids = new Set<string>();
        (memberClubs || []).forEach(c => ids.add(c.id));
        (followedClubs || []).forEach(c => ids.add(c.id));
        return Array.from(ids);
    }, [memberClubs, followedClubs]);


    const postsQuery = useMemoFirebase(() => {
        if (!firestore || !associatedClubIds) return null;
        if (associatedClubIds.length === 0) return 'empty'; // Special case for users with no clubs

        // Use 'array-contains-any' to find posts visible to any of the user's clubs.
        // Firestore limits 'array-contains-any' to 30 values. For a larger scale app,
        // this might need pagination or a different data model (e.g., a "feed" subcollection per user).
        return query(
            collection(firestore, 'communityPosts'),
            where('visibleToClubIds', 'array-contains-any', associatedClubIds.slice(0, 30)),
            orderBy('timestamp', 'desc')
        );
    }, [firestore, associatedClubIds]);

    const { data: posts, isLoading } = useCollection<CommunityPost>(postsQuery === 'empty' ? null : postsQuery);
    
    const isFeedLoading = isUserLoading || (associatedClubIds === null) || (postsQuery !== 'empty' && isLoading);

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
                        
                        <CreatePost />

                        {isFeedLoading && (
                            <div className="flex justify-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                            </div>
                        )}

                        {!isFeedLoading && posts && posts.length > 0 ? (
                             <div className="space-y-6">
                                {posts.map(post => (
                                    <PostCard key={post.id} post={post} />
                                ))}
                            </div>
                        ) : (
                            !isFeedLoading && (
                                <div className="text-center py-16 border-2 border-dashed rounded-lg">
                                    <Rss className="mx-auto h-12 w-12 text-muted-foreground" />
                                    <p className="text-xl font-semibold mt-4">The Feed is Quiet</p>
                                    <p className="text-muted-foreground mt-2">Join a club or post to see conversations from your communities.</p>
                                </div>
                            )
                        )}
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
