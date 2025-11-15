
'use client';

import { useParams, notFound, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { doc, collection, query, where, serverTimestamp, getDocs, increment, deleteField } from 'firebase/firestore';
import type { Club, MembershipRequest, ClubEvent, PodcastSuggestion, PodcastEpisode } from '@/lib/types';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Calendar, Globe, Lock, UserPlus, LogIn, CheckCircle2, Hourglass, Share2, Users, Rss, MapPin, Clock, Podcast } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMemo, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export function PublicClubDetail({ clubId }: { clubId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const clubRef = useMemoFirebase(() => {
    if (!firestore || !clubId) return null;
    return doc(firestore, 'clubs', clubId);
  }, [firestore, clubId]);

  const { data: club, isLoading: isLoadingClub, error: clubError } = useDoc<Club>(clubRef);
  
  const eventsQuery = useMemoFirebase(() => {
    // Only query for events if the user is logged in
    if (!firestore || !clubId || !user) return null;
    return query(collection(firestore, 'events'), where('clubId', '==', clubId));
  }, [firestore, clubId, user]);

  const suggestionsQuery = useMemoFirebase(() => {
    if (!firestore || !clubId) return null;
    return query(collection(firestore, 'suggestions'), where('clubId', '==', clubId), where('status', '==', 'approved'));
  }, [firestore, clubId]);
  
  const { data: events, isLoading: isLoadingEvents } = useCollection<ClubEvent>(eventsQuery);
  const { data: suggestions, isLoading: isLoadingSuggestions } = useCollection<PodcastSuggestion>(suggestionsQuery);


  const [hasPendingRequest, setHasPendingRequest] = useState(false);

  // Effect to check for pending requests only if a user is logged in.
  useEffect(() => {
    if (user && firestore && clubId) {
      const q = query(
        collection(firestore, 'requests'),
        where('clubId', '==', clubId),
        where('userId', '==', user.uid),
        where('status', '==', 'pending')
      );
      getDocs(q).then(snapshot => {
        setHasPendingRequest(!snapshot.empty);
      });
    } else {
      // Ensure it's false if user is logged out.
      setHasPendingRequest(false);
    }
  }, [user, firestore, clubId]);

  const isMember = user && club && club.members && club.members[user.uid];
  const isFollowing = user && club && club.followers && club.followers[user.uid];
  
  const upcomingEvents = useMemo(() => {
    if (!events) return [];
    const now = new Date();
    return events
      .filter(event => event.date && event.date.toDate() > now)
      .sort((a, b) => a.date.toDate().getTime() - b.date.toDate().getTime());
  }, [events]);

  const nextEvent = useMemo(() => {
    return upcomingEvents.length > 0 ? upcomingEvents[0] : null;
  }, [upcomingEvents]);

  const allFeaturedPodcasts = useMemo(() => {
    const podcastMap = new Map<number, Omit<PodcastEpisode, 'description'>>();

    // Add suggested podcasts
    (suggestions || []).forEach(suggestion => {
        if (!podcastMap.has(suggestion.trackId)) {
            podcastMap.set(suggestion.trackId, {
                trackId: suggestion.trackId,
                collectionId: suggestion.collectionId,
                podcastName: suggestion.podcastName,
                episodeTitle: suggestion.episodeTitle,
                artworkUrl: suggestion.artworkUrl,
            });
        }
    });

    // Add podcasts from events
    (events || []).forEach(event => {
        (event.podcastEpisodes || []).forEach(episode => {
            if (episode.trackId && !podcastMap.has(episode.trackId)) {
                podcastMap.set(episode.trackId, {
                    trackId: episode.trackId,
                    collectionId: episode.collectionId,
                    podcastName: episode.podcastName,
                    episodeTitle: episode.episodeTitle,
                    artworkUrl: episode.artworkUrl,
                });
            }
        });
    });

    return Array.from(podcastMap.values());
  }, [suggestions, events]);

  const handleRequestToJoin = () => {
    if (!user || !firestore || !club) {
        toast({ variant: 'destructive', title: "Error", description: "You must be logged in to join." });
        return;
    }
    if (hasPendingRequest) {
        toast({ variant: 'destructive', title: "Request Pending", description: "You already have a pending request to join this club." });
        return;
    }
    // Prevent join requests for private clubs that aren't public-facing
    if (club.visibility === 'private' && !club.publicCard) {
        toast({ variant: 'destructive', title: "Private Club", description: "This is a private club and cannot be joined directly." });
        return;
    }

    const requestsCollection = collection(firestore, 'requests');
    const newRequest: Omit<MembershipRequest, 'id'> = {
        clubId: club.id,
        clubName: club.name,
        userId: user.uid,
        userName: user.displayName || user.email!,
        userAvatar: user.photoURL || '',
        date: serverTimestamp(),
        status: 'pending'
    };
    
    addDocumentNonBlocking(requestsCollection, newRequest);

    toast({
        title: "Request Sent!",
        description: `Your request to join ${club.name} has been sent to the club owner.`
    });
    setHasPendingRequest(true); // Optimistically update state
  };

  const handleFollow = () => {
      if (!user || !clubRef || !club) return;

      if (isFollowing) {
          // Unfollow
          updateDocumentNonBlocking(clubRef, {
              [`followers.${user.uid}`]: deleteField(),
              followerCount: increment(-1)
          });
          toast({ title: 'Unfollowed', description: `You are no longer following ${club.name}.` });
      } else {
          // Follow
          updateDocumentNonBlocking(clubRef, {
              [`followers.${user.uid}`]: true,
              followerCount: increment(1)
          });
          toast({ title: 'Followed!', description: `You are now following ${club.name}.` });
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
  
  // Render a full-page loading indicator while the club data is being fetched.
  if (isLoadingClub || isUserLoading) {
    return (
       <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // After loading, if there's still no club, show 404.
  if (!club) {
      if (!isLoadingClub && (clubError || !club)) {
        return notFound();
      }
      return null;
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
          const isJoinDisabled = hasPendingRequest || (club.visibility === 'private' && !club.publicCard);
          return (
            <div className="flex gap-2">
              <Button onClick={handleRequestToJoin} disabled={isJoinDisabled} className="flex-1">
                  {hasPendingRequest ? <><Hourglass className="mr-2 h-4 w-4" /> Pending</> : <><UserPlus className="mr-2 h-4 w-4" /> Request to Join</>}
              </Button>
               {(club.visibility === 'public' || club.publicCard) && (
                <Button onClick={handleFollow} variant="outline" className="flex-1">
                    {isFollowing ? <><Users className="mr-2 h-4 w-4" /> Following</> : <><Rss className="mr-2 h-4 w-4" /> Follow</>}
                </Button>
               )}
            </div>
          )
      }
      return (
          <Button asChild>
              <Link href={`/login?redirect=/clubs/${clubId}`}>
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
            <div className="relative h-48 md:h-64 w-full bg-muted/20">
                <Image
                    src={club.imageUrl}
                    alt={club.name}
                    fill
                    className="object-contain"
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
                            <CardTitle>Next Event</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {isUserLoading ? <Loader2 className="animate-spin"/> : !user ? (
                                <p className="text-center text-muted-foreground py-4">
                                  <Link href={`/login?redirect=/clubs/${clubId}`} className="underline">Log in</Link> to see upcoming events.
                                </p>
                            ) : isLoadingEvents ? <Loader2 className="animate-spin"/> : nextEvent ? (
                                <div className="space-y-2 rounded-lg border p-4 bg-muted/50">
                                    <h3 className="font-semibold text-lg">{nextEvent.title}</h3>
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                        <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4"/> {format(nextEvent.date.toDate(), 'PP')}</span>
                                        <span className="flex items-center gap-1.5"><Clock className="w-4 h-4"/> {nextEvent.time}</span>
                                    </div>
                                    <p className="text-sm text-muted-foreground pt-1">{nextEvent.details}</p>
                                </div>
                            ) : (
                                <p className="text-center text-muted-foreground py-4">No upcoming events scheduled.</p>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Podcast className="h-5 w-5"/>
                                Featured Podcasts
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {isLoadingSuggestions || isLoadingEvents ? <Loader2 className="animate-spin" /> : (
                                allFeaturedPodcasts && allFeaturedPodcasts.length > 0 ? (
                                    <div className="space-y-3">
                                        {allFeaturedPodcasts.map(podcast => (
                                            <Link key={podcast.trackId} href={`/podcasts/${podcast.trackId}?collectionId=${podcast.collectionId}`} className="block">
                                                <div className="flex items-center gap-4 p-3 rounded-lg border bg-muted/50 hover:bg-muted transition-colors">
                                                    <Image src={podcast.artworkUrl} alt={podcast.podcastName || 'artwork'} width={60} height={60} className="rounded-md" />
                                                    <div>
                                                        <h4 className="font-semibold leading-tight">{podcast.episodeTitle}</h4>
                                                        <p className="text-sm text-muted-foreground">{podcast.podcastName}</p>
                                                    </div>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                ) : (
                                     <p className="text-muted-foreground text-center py-4">No featured podcasts yet.</p>
                                )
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
                                {club.visibility === 'public' ? <Globe className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                                <span className="text-foreground capitalize">{club.visibility}</span>
                            </div>
                            <div className="flex items-center gap-3 text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span className="text-foreground">Created on {club.createdAt ? new Date(club.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}</span>
                            </div>
                            <div className="flex items-center gap-3 text-muted-foreground">
                                <Users className="w-4 h-4" />
                                <span>{club.memberCount || 0} members</span>
                            </div>
                             <div className="flex items-center gap-3 text-muted-foreground">
                                <Rss className="w-4 h-4" />
                                <span>{club.followerCount || 0} followers</span>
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

    
