
'use client';

import { useParams, notFound, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useUser, useFirestore, useDoc, useMemoFirebase, addDocumentNonBlocking, useCollection, updateDocumentNonBlocking } from '@/firebase';
import { doc, collection, query, where, serverTimestamp, getDocs, increment, deleteField } from 'firebase/firestore';
import type { Club, ClubEvent, MembershipRequest, UserProfile, Conversation } from '@/lib/types';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Calendar, MapPin, Globe, Lock, UserPlus, LogIn, CheckCircle2, Hourglass, Share2, Users, MessageSquare, Rss, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMemo } from 'react';

export default function PublicClubDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const clubId = params.clubId as string;

  const clubRef = useMemoFirebase(() => {
    if (!firestore || !clubId) return null;
    return doc(firestore, 'clubs', clubId);
  }, [firestore, clubId]);

  const { data: club, isLoading: isLoadingClub, error: clubError } = useDoc<Club>(clubRef);

  const ownerProfileRef = useMemoFirebase(() => {
    if (!firestore || !club) return null;
    return doc(firestore, 'users', club.ownerId);
  }, [firestore, club]);
  const { data: ownerProfile } = useDoc<UserProfile>(ownerProfileRef);

  const eventsQuery = useMemoFirebase(() => {
    if (!firestore || !clubId) return null;
    return query(collection(firestore, 'events'), where('clubId', '==', clubId));
  }, [firestore, clubId]);

  const { data: events, isLoading: isLoadingEvents } = useCollection<ClubEvent>(eventsQuery);

  const featuredPodcasts = useMemo(() => {
    if (!events) return [];
    const allEpisodes = events.flatMap(event => event.podcastEpisodes || []);
    const uniqueEpisodes = allEpisodes.reduce((acc, current) => {
        if (!acc.find(item => item.trackId === current.trackId)) {
            acc.push(current);
        }
        return acc;
    }, [] as NonNullable<ClubEvent['podcastEpisodes']>);
    return uniqueEpisodes;
  }, [events]);

  const existingRequestQuery = useMemoFirebase(() => {
    if (!firestore || !user || !clubId) return null;
    return query(
      collection(firestore, 'requests'),
      where('clubId', '==', clubId),
      where('userId', '==', user.uid),
      where('status', '==', 'pending')
    );
  }, [firestore, user, clubId]);
  const { data: existingRequest } = useCollection<MembershipRequest>(existingRequestQuery);


  const isLoading = isUserLoading || isLoadingClub || isLoadingEvents;
  const isMember = user && club && club.members && club.members[user.uid];
  const isFollowing = user && club && club.followers && club.followers[user.uid];
  const hasPendingRequest = existingRequest && existingRequest.length > 0;
  const canViewPage = club && (club.visibility === 'public' || (club.visibility === 'private' && club.publicCard) || isMember);

  const handleRequestToJoin = () => {
    if (!user || !firestore || !club) {
        toast({ variant: 'destructive', title: "Error", description: "You must be logged in to join." });
        return;
    }
    if (hasPendingRequest) {
        toast({ variant: 'destructive', title: "Request Pending", description: "You already have a pending request to join this club." });
        return;
    }
    // Prevent join requests for private clubs that aren't public-facing via an invite link
    if (club.visibility === 'private' && !club.publicCard) {
        toast({ variant: 'destructive', title: "Private Club", description: "This is a private club and cannot be joined directly." });
        return;
    }

    const requestsCollection = collection(firestore, 'requests');
    const newRequest = {
        clubId: club.id,
        clubName: club.name,
        userId: user.uid,
        userName: user.displayName || user.email,
        userAvatar: user.photoURL || '',
        date: serverTimestamp(),
        status: 'pending'
    };
    
    addDocumentNonBlocking(requestsCollection, newRequest);

    toast({
        title: "Request Sent!",
        description: `Your request to join ${club.name} has been sent to the club owner.`
    });
  };

  const handleFollow = () => {
      if (!user || !clubRef) return;

      if (isFollowing) {
          // Unfollow
          updateDocumentNonBlocking(clubRef, {
              [`followers.${user.uid}`]: deleteField(),
              followerCount: increment(-1)
          });
          toast({ title: 'Unfollowed', description: `You are no longer following ${club?.name}.` });
      } else {
          // Follow
          updateDocumentNonBlocking(clubRef, {
              [`followers.${user.uid}`]: true,
              followerCount: increment(1)
          });
          toast({ title: 'Followed!', description: `You are now following ${club?.name}.` });
      }
  };

  const handleShare = async () => {
    const url = window.location.href;
    const clubName = club?.name || 'this club';
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Check out the ${clubName} on Clink Collective`,
          text: `I found this cool podcast club, check it out!`,
          url: url,
        });
      } catch (error) {
        // Fail silently on mobile if share is cancelled
      }
    } else {
      // Fallback for browsers that don't support the Web Share API
      navigator.clipboard.writeText(url).then(() => {
        toast({ title: 'Link Copied!', description: 'Club link copied to your clipboard.' });
      }).catch(err => {
        toast({ variant: 'destructive', title: 'Failed to copy', description: 'Could not copy link to clipboard.' });
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>Loading club...</p>
      </div>
    );
  }

  if (!canViewPage) {
    if (!isLoadingClub && (clubError || !club || !canViewPage)) {
        return (
             <div className="flex h-screen items-center justify-center text-center p-8">
                <div>
                    <h1 className="text-2xl font-bold">Access Denied or Not Found</h1>
                    <p className="text-muted-foreground mt-2">This club may be private, or you may not have permission to view it. Please log in or request access.</p>
                     <Button asChild className="mt-4">
                        <Link href="/">Return to Dashboard</Link>
                    </Button>
                </div>
            </div>
        )
    }
    notFound();
  }

  const renderActionButtons = () => {
      if (isMember) {
          return (
              <Button asChild>
                 <Link href={`/my-clubs/${club.id}`}>
                    <CheckCircle2 className="mr-2 h-4 w-4" /> View Club
                  </Link>
              </Button>
          )
      }
      if (user && club) {
          const isJoinDisabled = hasPendingRequest || (club.visibility === 'private' && club.publicCard);
          return (
            <div className="flex gap-2">
              <Button onClick={handleRequestToJoin} disabled={isJoinDisabled} className="flex-1">
                  {hasPendingRequest ? <><Hourglass className="mr-2 h-4 w-4" /> Pending</> : <><UserPlus className="mr-2 h-4 w-4" /> Request to Join</>}
              </Button>
              <Button onClick={handleFollow} variant="outline" className="flex-1">
                  {isFollowing ? <><Star className="mr-2 h-4 w-4 text-yellow-400 fill-yellow-400" /> Following</> : <><Rss className="mr-2 h-4 w-4" /> Follow</>}
              </Button>
            </div>
          )
      }
      return (
          <Button asChild>
              <Link href="/login">
                  <LogIn className="mr-2 h-4 w-4" /> Log in to Join or Follow
              </Link>
          </Button>
      )
  };


  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main>
            <div className="relative h-48 md:h-64 w-full">
                <Image
                    src={club.imageUrl}
                    alt={club.name}
                    fill
                    className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
                <div className="absolute bottom-0 left-0 p-4 sm:p-6 lg:p-8 w-full">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Button asChild variant="outline" size="icon" className="h-8 w-8 flex-shrink-0">
                                <Link href="/clubs/find">
                                    <ArrowLeft className="h-4 w-4" />
                                    <span className="sr-only">Back to Find a Club</span>
                                </Link>
                            </Button>
                            <h1 className="text-3xl sm:text-4xl font-headline font-bold text-foreground truncate">{club.name}</h1>
                        </div>
                         <Button onClick={handleShare} variant="outline" size="icon" className="h-8 w-8 flex-shrink-0">
                            <Share2 className="h-4 w-4" />
                            <span className="sr-only">Share Club</span>
                        </Button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-4 sm:p-6 lg:p-8">
                <div className="lg:col-span-2 space-y-8">
                     <Card>
                        <CardHeader>
                            <CardTitle>Description</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-foreground/80">{club.description}</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Featured Podcasts</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {isLoadingEvents ? (
                                <p>Loading podcasts...</p>
                            ) : featuredPodcasts.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {featuredPodcasts.map((episode) => (
                                        <div key={episode.trackId} className="flex flex-col items-center text-center gap-4 p-4 rounded-md border bg-muted/50">
                                            <Image src={episode.artworkUrl} alt={episode.podcastName || ''} width={100} height={100} className="rounded-md" />
                                            <div>
                                                <h3 className="font-semibold text-base">{episode.episodeTitle}</h3>
                                                <p className="text-sm text-muted-foreground">{episode.podcastName}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-muted-foreground text-center py-4">No featured podcasts yet.</p>
                            )}
                        </CardContent>
                    </Card>

                </div>
                <div className="space-y-6">
                    <Card>
                        <CardContent className="p-4">
                           {renderActionButtons()}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                             <div className="flex items-center gap-3 text-muted-foreground">
                                <Users className="h-4 w-4" />
                                <span className="text-foreground">{club.memberCount || 0} members</span>
                            </div>
                             <div className="flex items-center gap-3 text-muted-foreground">
                                <Rss className="h-4 w-4" />
                                <span className="text-foreground">{club.followerCount || 0} followers</span>
                            </div>
                            <div className="flex items-center gap-3 text-muted-foreground">
                                <MapPin className="h-4 w-4" />
                                <span className="text-foreground">{club.location}</span>
                            </div>
                             <div className="flex items-center gap-3 text-muted-foreground">
                                {club.visibility === 'public' ? <Globe className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                                <span className="text-foreground capitalize">{club.visibility}</span>
                            </div>
                            <div className="flex items-center gap-3 text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span className="text-foreground">Created on {club.createdAt ? new Date(club.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                           <CardTitle className="text-lg">Genres</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-2">
                                {club.interests.map(interest => (
                                    <Badge key={interest} variant="secondary">{interest}</Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

