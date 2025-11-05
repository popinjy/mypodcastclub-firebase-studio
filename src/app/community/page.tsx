'use client';

import { useMemo, useState, useEffect } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { CreatePost } from "@/components/community/create-post";
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import type { CommunityPost, Club, PodcastSuggestion, FeedSuggestion } from '@/lib/types';
import { Loader2, Rss } from "lucide-react";
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { FeedItemCard } from '@/components/community/feed-item-card';

type FeedItem = CommunityPost | FeedSuggestion;

export default function CommunityFeedPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const [feed, setFeed] = useState<FeedItem[]>([]);
    const [isLoadingFeed, setIsLoadingFeed] = useState(true);
    const [isMemberOfClubs, setIsMemberOfClubs] = useState(false);
    
    const [associatedClubIds, setAssociatedClubIds] = useState<string[]>([]);
    const [clubsMap, setClubsMap] = useState<Map<string, Club>>(new Map());

    useEffect(() => {
        if (!user || !firestore) {
            setIsLoadingFeed(false);
            return;
        }

        const fetchAssociatedClubs = async () => {
            const ownedClubsQuery = query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
            const memberClubsQuery = query(collection(firestore, 'clubs'), where(`members.${user.uid}`, '==', 'member'));
            const followedClubsQuery = query(collection(firestore, 'clubs'), where(`followers.${user.uid}`, '==', true));

            const [ownedSnapshot, memberSnapshot, followedSnapshot] = await Promise.all([
                getDocs(ownedClubsQuery),
                getDocs(memberClubsQuery),
                getDocs(followedSnapshot),
            ]);

            const userClubsMap = new Map<string, Club>();
            ownedSnapshot.forEach(doc => userClubsMap.set(doc.id, { id: doc.id, ...doc.data() } as Club));
            memberSnapshot.forEach(doc => userClubsMap.set(doc.id, { id: doc.id, ...doc.data() } as Club));
            followedSnapshot.forEach(doc => userClubsMap.set(doc.id, { id: doc.id, ...doc.data() } as Club));
            
            const clubIds = Array.from(userClubsMap.keys());
            setAssociatedClubIds(clubIds);
            setClubsMap(userClubsMap);
            setIsMemberOfClubs(clubIds.length > 0);
        };
        
        fetchAssociatedClubs();

    }, [user, firestore]);

    useEffect(() => {
        if (!user || !firestore) {
            setIsLoadingFeed(false);
            return;
        }

        if (associatedClubIds.length === 0 && !isMemberOfClubs) {
            setFeed([]);
            setIsLoadingFeed(false);
            return;
        }

        const fetchFeedItems = async () => {
            setIsLoadingFeed(true);
            
            let fetchedPosts: CommunityPost[] = [];
            let fetchedSuggestions: FeedSuggestion[] = [];

            // Step 2: Compile a unique list of all user IDs from those clubs' members and followers
            const associatedUserIds = new Set<string>();
            
            if (associatedClubIds.length > 0) {
                 const clubsQuery = query(collection(firestore, 'clubs'), where('__name__', 'in', associatedClubIds));
                 const clubsSnapshot = await getDocs(clubsQuery);
                 clubsSnapshot.forEach(doc => {
                     const club = doc.data() as Club;
                      if (club.members) {
                        Object.keys(club.members).forEach(id => associatedUserIds.add(id));
                    }
                    if (club.followers) {
                        Object.keys(club.followers).forEach(id => associatedUserIds.add(id));
                    }
                 });
            }
            
            associatedUserIds.add(user.uid);
            const userIds = Array.from(associatedUserIds);
            
            if (userIds.length > 0) {
                const postsQuery = query(collection(firestore, 'communityPosts'), where('authorId', 'in', userIds.slice(0, 30)));
                const postsSnapshot = await getDocs(postsQuery);
                fetchedPosts = postsSnapshot.docs
                  .map(doc => ({ id: doc.id, ...doc.data(), type: 'post' } as CommunityPost));
            }
            
            if (associatedClubIds.length > 0) {
                 const suggestionsQuery = query(
                    collection(firestore, 'suggestions'), 
                    where('clubId', 'in', associatedClubIds),
                    where('status', '==', 'approved')
                );
                const suggestionsSnapshot = await getDocs(suggestionsQuery);
                fetchedSuggestions = suggestionsSnapshot.docs.map(doc => {
                    const data = doc.data() as PodcastSuggestion;
                    return { 
                        ...data, 
                        id: doc.id, 
                        type: 'suggestion',
                        clubName: clubsMap.get(data.clubId)?.name || ''
                    } as FeedSuggestion;
                });
            }

            const combinedFeed = [...fetchedPosts, ...fetchedSuggestions];
            combinedFeed.sort((a, b) => b.timestamp.seconds - a.timestamp.seconds);

            setFeed(combinedFeed);
            setIsLoadingFeed(false);
        };

        if (isMemberOfClubs) {
            fetchFeedItems();
        } else if (!isUserLoading) {
            setIsLoadingFeed(false);
        }

    }, [user, firestore, isMemberOfClubs, associatedClubIds, isUserLoading, clubsMap]);
    
    const isFeedLoading = isUserLoading || isLoadingFeed;

    const renderEmptyState = () => {
        if (!isMemberOfClubs) {
            return (
                <div className="text-center py-16 border-2 border-dashed rounded-lg">
                    <Rss className="mx-auto h-12 w-12 text-muted-foreground" />
                    <p className="text-xl font-semibold mt-4">Join a Club to Start Your Feed</p>
                    <p className="text-muted-foreground mt-2">Your community feed is empty. Find a club to join or follow to see posts!</p>
                    <div className="flex justify-center gap-4 mt-6">
                        <Button asChild>
                            <Link href="/clubs/find">Find a Club</Link>
                        </Button>
                        <Button asChild variant="secondary">
                            <Link href="/">Create a Club</Link>
                        </Button>
                    </div>
                </div>
            )
        }
        return (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <Rss className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="text-xl font-semibold mt-4">The Feed is Quiet</p>
                <p className="text-muted-foreground mt-2">No one in your clubs has posted yet. Be the first!</p>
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
                            <p className="text-muted-foreground">Ask for podcast recommendations, or share your favorites with the community.</p>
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
