

'use client';

import { notFound, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Users, MapPin, Globe, Lock, ThumbsUp, ThumbsDown, MessageSquare, UserPlus, Check, LogOut, Share2, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { SuggestPodcastDialog } from '@/components/clubs/suggest-podcast-dialog';
import { useMemo } from 'react';
import { Club, PodcastSuggestion, ClubEvent } from '@/lib/types';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase, updateDocumentNonBlocking, addDocumentNonBlocking, initiateAnonymousSignIn, useAuth } from '@/firebase';
import { doc, collection, query, where, serverTimestamp, orderBy, limit } from 'firebase/firestore';


export default function ClubDetailsPage({ params }: { params: { clubId: string } }) {
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();

  const clubRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'clubs', params.clubId);
  }, [firestore, params.clubId]);

  const { data: club, isLoading: isLoadingClub } = useDoc<Club>(clubRef);

  const suggestionsQuery = useMemoFirebase(() => {
      if (!firestore) return null;
      return query(
          collection(firestore, 'suggestions'),
          where('clubId', '==', params.clubId),
          where('status', 'in', ['pending', 'approved']),
          orderBy('votes', 'desc')
      );
  }, [firestore, params.clubId]);
  const { data: suggestions, isLoading: isLoadingSuggestions } = useCollection<PodcastSuggestion>(suggestionsQuery);
  
  const requestsQuery = useMemoFirebase(() => {
      if (!firestore || !user) return null;
      return query(
          collection(firestore, 'requests'),
          where('clubId', '==', params.clubId),
          where('userId', '==', user.uid),
          where('status', '==', 'pending')
      );
  }, [firestore, params.clubId, user]);
  const { data: userRequests } = useCollection(requestsQuery);

  const nextEventQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
        collection(firestore, 'events'),
        where('clubId', '==', params.clubId),
        where('date', '>=', new Date()),
        orderBy('date', 'asc'),
        limit(1)
    );
  }, [firestore, params.clubId]);
  const { data: nextEvents } = useCollection<ClubEvent>(nextEventQuery);
  const nextEvent = nextEvents?.[0];

  const userRole = useMemo(() => {
      if (!club || !user) return 'guest';
      if (club.ownerId === user.uid) return 'owner';
      if (club.members && club.members[user.uid]) return 'member';
      if (userRequests && userRequests.length > 0) return 'pending';
      return 'guest';
  }, [club, user, userRequests]);


  const handleVote = (suggestionId: string, voteType: 'up' | 'down') => {
    // This is a simplified vote handling. A real app would need a more robust system
    // to prevent multiple votes from the same user, likely using a subcollection.
    if (!firestore) return;
    const suggestionRef = doc(firestore, 'suggestions', suggestionId);
    const currentVotes = suggestions?.find(s => s.id === suggestionId)?.votes || 0;
    const newVotes = currentVotes + (voteType === 'up' ? 1 : -1);
    updateDocumentNonBlocking(suggestionRef, { votes: newVotes });
  };
  
  const handleRequestToJoin = () => {
    if (!club || !firestore) return;
    if (!user) {
        toast({
            title: "Please Log In",
            description: `You must be logged in to join ${club.name}.`,
        });
        if (auth) initiateAnonymousSignIn(auth);
        return;
    }
    const requestsCollection = collection(firestore, 'requests');
    const newRequest = {
        userId: user.uid,
        userName: user.displayName || user.email,
        userAvatar: user.photoURL,
        clubId: club.id,
        clubName: club.name,
        date: serverTimestamp(),
        status: 'pending',
    };
    addDocumentNonBlocking(requestsCollection, newRequest);
    toast({
        title: "Request Sent!",
        description: `Your request to join ${club.name} has been sent to the owner.`,
    });
  };

  const handleExitClub = () => {
    if (!club || !user || !firestore) return;

    const clubRef = doc(firestore, 'clubs', club.id);
    const updatedMembers = { ...club.members };
    delete updatedMembers[user.uid];

    updateDocumentNonBlocking(clubRef, {
      members: updatedMembers,
      memberCount: (club.memberCount || 1) - 1,
    });

    toast({
        title: "You've left the club",
        description: `You are no longer a member of ${club.name}.`
    });
  }

  const handleShare = async () => {
    if (!club) return;
    const shareData = {
      title: club.name,
      text: `Check out the "${club.name}" podcast club!`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error("Error sharing:", err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast({
          title: "Link Copied!",
          description: "A shareable link has been copied to your clipboard.",
        });
      } catch (err) {
        console.error("Failed to copy link:", err);
        toast({
          variant: "destructive",
          title: "Copy Failed",
          description: "Could not copy the link to your clipboard.",
        });
      }
    }
  };

  if (isLoadingClub) {
    return (
        <SidebarProvider defaultOpen>
            <AppSidebar />
            <SidebarInset className="bg-background">
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8">
                    <div>Loading...</div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    )
  }

  if (!club) {
    notFound();
  }


  return (
    <SidebarProvider defaultOpen>
      <AppSidebar />
      <SidebarInset className="bg-background">
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
          <div className="relative w-full h-64 md:h-80 rounded-lg overflow-hidden mb-8 shadow-lg">
              <Image
                  src={club.imageUrl}
                  alt={club.name}
                  fill
                  className="object-cover"
                  data-ai-hint={club.imageHint}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-0 left-0 p-6 md:p-8">
                  <div className="flex items-center gap-3">
                    <h1 className="text-4xl md:text-5xl font-headline font-bold text-white">{club.name}</h1>
                    <Badge variant={club.visibility === 'public' ? 'secondary' : 'default'} className="backdrop-blur-sm bg-white/50 border-none">
                        {club.visibility === 'public' ? (
                            <Globe className="w-4 h-4 mr-2" />
                        ) : (
                            <Lock className="w-4 h-4 mr-2" />
                        )}
                        {club.visibility}
                    </Badge>
                     <Button onClick={handleShare} variant="outline" size="icon" className="bg-white/50 text-white border-none backdrop-blur-sm hover:bg-white/30">
                        <Share2 className="w-5 h-5" />
                        <span className="sr-only">Share Club</span>
                    </Button>
                  </div>
              </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                  <Card>
                      <CardHeader>
                          <CardTitle className="font-headline text-2xl">About the Club</CardTitle>
                      </CardHeader>
                      <CardContent>
                          <p className="text-foreground/80 leading-relaxed">{club.description}</p>
                      </CardContent>
                  </Card>
                    <Card>
                      <CardHeader>
                          <CardTitle className="font-headline text-2xl flex items-center gap-3">
                              <Calendar className="w-6 h-6 text-muted-foreground" />
                              Next Meeting
                          </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {nextEvent ? (
                          <>
                            <p className="text-xl font-semibold">{nextEvent.title}</p>
                            <p className="text-md text-muted-foreground">{format(new Date(nextEvent.date.seconds * 1000), "EEEE, MMMM do 'at' h:mm a")}</p>
                          </>
                        ) : (
                             <p className="text-muted-foreground">No upcoming meetings scheduled.</p>
                        )}
                        
                        <Button asChild variant="link" className="px-0">
                            <Link href={`/clubs/${club.id}/events`}>
                                View all meetings
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                      </CardContent>
                  </Card>
                  
                  <Card>
                      <CardHeader>
                          <CardTitle className="font-headline text-2xl">Genres</CardTitle>
                      </CardHeader>
                      <CardContent className="flex flex-wrap gap-2">
                          {club.interests.map(interest => (
                              <Badge key={interest} variant="secondary" className="text-sm py-1 px-3">{interest}</Badge>
                          ))}
                      </CardContent>
                  </Card>

              </div>

              <div className="space-y-8">
                   <Card>
                      <CardHeader>
                          <CardTitle className="font-headline text-xl flex items-center gap-2">
                              <MapPin className="w-5 h-5 text-muted-foreground" />
                              Location
                          </CardTitle>
                      </CardHeader>
                      <CardContent>
                          <p className="text-lg font-semibold">{club.location}</p>
                      </CardContent>
                  </Card>
                  <Card>
                      <CardHeader>
                          <CardTitle className="font-headline text-xl flex items-center gap-2">
                              <Users className="w-5 h-5 text-muted-foreground" />
                              Members
                          </CardTitle>
                      </CardHeader>
                      <CardContent>
                          <p className="text-3xl font-bold">{club.memberCount}</p>
                          <p className="text-sm text-muted-foreground">active members</p>
                      </CardContent>
                  </Card>
                   <Card>
                      <CardHeader>
                          <CardTitle className="font-headline text-xl">Suggest a Podcast</CardTitle>
                           <CardDescription>
                              Think you've found the next great listen?
                          </CardDescription>
                      </CardHeader>
                      <CardContent>
                          <SuggestPodcastDialog clubId={club.id}/>
                      </CardContent>
                  </Card>
                   <Card>
                      <CardHeader>
                          <CardTitle className="font-headline text-2xl">Suggested Podcasts</CardTitle>
                          <CardDescription>Vote on what the club should listen to next!</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                          {isLoadingSuggestions && <p>Loading suggestions...</p>}
                          {suggestions && suggestions.length > 0 ? (
                            suggestions.map(suggestion => (
                              <Card key={suggestion.id} className="p-4 relative">
                                {suggestion.status === 'approved' && (
                                  <Badge className="absolute -top-2 -right-2">Approved</Badge>
                                )}
                                <div className="flex gap-4">
                                  <Image src={suggestion.artworkUrl} alt={suggestion.podcastName} width={80} height={80} className="rounded-md bg-muted aspect-square" />
                                  <div className="flex-grow">
                                    <p className="font-semibold">{suggestion.episodeTitle}</p>
                                    <p className="text-sm text-muted-foreground">{suggestion.podcastName}</p>
                                    {suggestion.suggestedBy && (
                                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
                                        <Avatar className="h-5 w-5">
                                          <AvatarImage src={suggestion.suggestedBy.avatarUrl} alt={suggestion.suggestedBy.name} />
                                          <AvatarFallback>{suggestion.suggestedBy.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <span>Suggested by {suggestion.suggestedBy.name}</span>
                                      </div>
                                    )}
                                    <blockquote className="mt-2 text-sm italic border-l-2 pl-3">"{suggestion.reason}"</blockquote>
                                  </div>
                                  <div className="flex flex-col items-center justify-center gap-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleVote(suggestion.id, 'up')} disabled={suggestion.status === 'approved'}>
                                      <ThumbsUp className="h-4 w-4" />
                                    </Button>
                                    <span className="font-bold text-lg">{suggestion.votes}</span>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => handleVote(suggestion.id, 'down')} disabled={suggestion.status === 'approved'}>
                                      <ThumbsDown className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              </Card>
                            ))
                          ) : (
                            !isLoadingSuggestions && (
                            <div className="text-center py-8 border-2 border-dashed rounded-lg">
                                <MessageSquare className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                                <p className="font-semibold">No suggestions yet</p>
                                <p className="text-muted-foreground text-sm">Be the first to suggest a podcast!</p>
                            </div>
                            )
                          )}
                      </CardContent>
                  </Card>
                  <Card>
                      <CardHeader>
                           <CardTitle className="font-headline text-xl">
                            {userRole === 'owner' && 'Club Management'}
                            {userRole === 'member' && 'Membership Status'}
                            {userRole === 'guest' && `Join ${club.name}`}
                            {userRole === 'pending' && 'Request Pending'}
                          </CardTitle>
                          <CardDescription>
                            {userRole === 'owner' && 'You are the owner of this club.'}
                            {userRole === 'member' && `You are a member of this club.`}
                            {(userRole === 'guest' && club.visibility === 'public') && `Send a request to join ${club.name}.`}
                            {(userRole === 'guest' && club.visibility === 'private') && `This club is private. You need an invitation to join.`}
                            {userRole === 'pending' && `Your request to join is pending.`}
                          </CardDescription>
                      </CardHeader>
                      <CardContent>
                          {userRole === 'owner' && (
                              <Button className="w-full" asChild>
                                  <Link href="/admin">Manage Club</Link>
                              </Button>
                          )}
                          {userRole === 'guest' && club.visibility === 'public' && (
                              <Button className="w-full" onClick={handleRequestToJoin}>
                                  <UserPlus className="mr-2 h-4 w-4" /> Request to Join
                              </Button>
                          )}
                           {userRole === 'guest' && club.visibility === 'private' && (
                              <Button className="w-full" disabled>
                                  <Lock className="mr-2 h-4 w-4" /> Private Club
                              </Button>
                          )}
                          {userRole === 'pending' && (
                              <Button className="w-full" disabled>
                                  <Check className="mr-2 h-4 w-4" /> Request Sent
                              </Button>
                          )}
                          {userRole === 'member' && (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" className="w-full">
                                        <LogOut className="mr-2 h-4 w-4" /> Exit Club
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure you want to leave?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            You will lose your membership status for <span className="font-bold">{club.name}</span>.
                                            You can always request to join again later.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleExitClub}>Yes, Exit Club</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                          )}
                      </CardContent>
                  </Card>
              </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
