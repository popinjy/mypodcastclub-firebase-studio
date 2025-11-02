'use client';

import { useParams, notFound, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useUser, useFirestore, useDoc, useMemoFirebase, addDocumentNonBlocking, useCollection } from '@/firebase';
import { doc, collection, query, where, serverTimestamp, getDocs, addDoc } from 'firebase/firestore';
import type { Club, ClubEvent, MembershipRequest, UserProfile, Conversation } from '@/lib/types';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Calendar, MapPin, Globe, Lock, UserPlus, LogIn, CheckCircle2, Hourglass, Share2, Users, MessageSquare } from 'lucide-react';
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
  const hasPendingRequest = existingRequest && existingRequest.length > 0;

  const handleRequestToJoin = () => {
    if (!user || !firestore || !club) {
        toast({ variant: 'destructive', title: "Error", description: "You must be logged in to join." });
        return;
    }
    if (hasPendingRequest) {
        toast({ variant: 'destructive', title: "Request Pending", description: "You already have a pending request to join this club." });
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

  const handleMessageOwner = async () => {
    if (!user || !firestore || !club || !ownerProfile) {
      toast({ variant: 'destructive', title: "Error", description: "You must be logged in to message the owner." });
      return;
    }

    // Check if a conversation already exists
    const conversationsRef = collection(firestore, 'conversations');
    const existingConvoQuery = query(
      conversationsRef,
      where('participants', 'array-contains', user.uid)
    );

    const querySnapshot = await getDocs(existingConvoQuery);
    let existingConvo: (Conversation & { id: string }) | null = null;
    querySnapshot.forEach(doc => {
      const convo = doc.data() as Conversation;
      if (convo.participants.includes(club.ownerId)) {
        existingConvo = { id: doc.id, ...convo };
      }
    });

    if (existingConvo) {
      router.push(`/messages?id=${existingConvo.id}`);
      return;
    }
    
    // Create a new conversation
    const newConversation: Omit<Conversation, 'id'> = {
      participants: [user.uid, club.ownerId],
      participantProfiles: {
        [user.uid]: {
          name: user.displayName,
          avatarUrl: user.photoURL,
        },
        [club.ownerId]: {
          name: ownerProfile.name,
          avatarUrl: ownerProfile.avatarUrl,
        }
      },
      lastMessage: {
        text: 'New conversation started...',
        senderId: user.uid,
        timestamp: serverTimestamp(),
      }
    };
    
    try {
        const docRef = await addDoc(conversationsRef, newConversation);
        router.push(`/messages?id=${docRef.id}`);
    } catch(error) {
        console.error("Error creating conversation: ", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not start conversation.' });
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
        console.error('Error sharing:', error);
      }
    } else {
      // Fallback for browsers that don't support the Web Share API
      navigator.clipboard.writeText(url).then(() => {
        toast({ title: 'Link Copied!', description: 'Club link copied to your clipboard.' });
      }).catch(err => {
        console.error('Failed to copy text: ', err);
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

  if (!club || (club.visibility === 'private' && !isMember)) {
    if (!isLoadingClub && (clubError || !club || (club.visibility === 'private' && !isMember))) {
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
      if (user) {
          if (hasPendingRequest) {
              return (
                   <Button disabled variant="outline">
                      <Hourglass className="mr-2 h-4 w-4" /> Request Pending
                  </Button>
              )
          }
          return (
            <div className="flex flex-col sm:flex-row gap-2">
                <Button onClick={handleRequestToJoin} className="flex-1">
                    <UserPlus className="mr-2 h-4 w-4" /> Request to Join
                </Button>
                {club.ownerId !== user.uid && (
                  <Button onClick={handleMessageOwner} variant="outline" className="flex-1">
                      <MessageSquare className="mr-2 h-4 w-4" /> Message Owner
                  </Button>
                )}
            </div>
          )
      }
      return (
          <Button asChild>
              <Link href="/login">
                  <LogIn className="mr-2 h-4 w-4" /> Log in to Join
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
                                <MapPin className="h-4 w-4" />
                                <span className="text-foreground">{club.location}</span>
                            </div>
                             <div className="flex items-center gap-3 text-muted-foreground">
                                <Users className="h-4 w-4" />
                                <span className="text-foreground">{club.memberCount || 0} members</span>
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

    