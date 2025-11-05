'use client';

import { useMemo, useState, useEffect } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { CreatePost } from "@/components/community/create-post";
import { PostCard } from "@/components/community/post-card";
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import type { CommunityPost, Club } from '@/lib/types';
import { Loader2, Rss } from "lucide-react";
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function CommunityFeedPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const [posts, setPosts] = useState<CommunityPost[]>([]);
    const [isLoadingPosts, setIsLoadingPosts] = useState(true);
    const [isMemberOfClubs, setIsMemberOfClubs] = useState(false);

    useEffect(() => {
        if (!user || !firestore) {
            setIsLoadingPosts(false);
            return;
        }

        const fetchFeedPosts = async () => {
            setIsLoadingPosts(true);

            // Step 1: Get all clubs the user is associated with (owner, member, or follower)
            const ownedClubsQuery = query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
            const memberClubsQuery = query(collection(firestore, 'clubs'), where(`members.${user.uid}`, '==', 'member'));
            const followedClubsQuery = query(collection(firestore, 'clubs'), where(`followers.${user.uid}`, '==', true));

            const [ownedSnapshot, memberSnapshot, followedSnapshot] = await Promise.all([
                getDocs(ownedClubsQuery),
                getDocs(memberClubsQuery),
                getDocs(followedClubsQuery),
            ]);

            const userClubsMap = new Map<string, Club>();
            ownedSnapshot.forEach(doc => userClubsMap.set(doc.id, { id: doc.id, ...doc.data() } as Club));
            memberSnapshot.forEach(doc => userClubsMap.set(doc.id, { id: doc.id, ...doc.data() } as Club));
            followedSnapshot.forEach(doc => userClubsMap.set(doc.id, { id: doc.id, ...doc.data() } as Club));
            
            const hasClubs = userClubsMap.size > 0;
            setIsMemberOfClubs(hasClubs);

            if (!hasClubs) {
                setPosts([]);
                setIsLoadingPosts(false);
                return;
            }

            // Step 2: Compile a unique list of all user IDs from those clubs' members and followers
            const associatedUserIds = new Set<string>();
            userClubsMap.forEach(club => {
                if (club.members) {
                    Object.keys(club.members).forEach(id => associatedUserIds.add(id));
                }
                if (club.followers) {
                    Object.keys(club.followers).forEach(id => associatedUserIds.add(id));
                }
            });
            
            // Add the current user's ID to ensure they see their own posts
            associatedUserIds.add(user.uid);

            const userIds = Array.from(associatedUserIds);
            
            if (userIds.length === 0) {
                 setPosts([]);
                 setIsLoadingPosts(false);
                 return;
            }

            // Step 3: Fetch posts where the authorId is in the compiled list.
            // Firestore 'in' queries are limited to 30 elements. For a production app,
            // this would require batching the userIds into multiple queries.
            const postsQuery = query(collection(firestore, 'communityPosts'), where('authorId', 'in', userIds.slice(0, 30)));
            const postsSnapshot = await getDocs(postsQuery);
            
            const fetchedPosts = postsSnapshot.docs
              .map(doc => ({ id: doc.id, ...doc.data() } as CommunityPost))
              .sort((a, b) => b.timestamp.seconds - a.timestamp.seconds); // Sort by timestamp descending

            setPosts(fetchedPosts);
            setIsLoadingPosts(false);
        };

        fetchFeedPosts();

    }, [user, firestore]);

    const isFeedLoading = isUserLoading || isLoadingPosts;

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

                        {!isFeedLoading && posts && posts.length > 0 ? (
                             <div className="space-y-6">
                                {posts.map(post => (
                                    <PostCard key={post.id} post={post} />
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
