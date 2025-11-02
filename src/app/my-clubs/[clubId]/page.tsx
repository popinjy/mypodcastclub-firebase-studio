
'use client';

import { useMemo } from 'react';
import { useParams, notFound, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useUser, useFirestore, useDoc, useMemoFirebase, useCollection, updateDocumentNonBlocking } from '@/firebase';
import { doc, collection, query, where, increment, deleteField } from 'firebase/firestore';
import type { Club, PodcastSuggestion } from '@/lib/types';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Calendar, MapPin, Globe, Lock, Users, MessageSquare, ThumbsUp, Check, LogOut, Share2 } from 'lucide-react';
import { SuggestPodcastDialog } from '@/components/clubs/suggest-podcast-dialog';
import { useToast } from '@/hooks/use-toast';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ClubEventsList } from '@/components/clubs/club-events-list';

export default function MyClubDetailsPage() {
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

  const suggestionsQuery = useMemoFirebase(() => {
    if (!firestore || !clubId) return null;
    return query(
        collection(firestore, 'suggestions'), 
        where('clubId', '==', clubId), 
        where('status', '==', 'approved')
    );
  }, [firestore, clubId]);

  const { data: approvedSuggestions, isLoading: isLoadingSuggestions } = useCollection<PodcastSuggestion>(suggestionsQuery);

  const userRole = useMemo(() => {
    if (!user || !club?.members) return 'visitor';
    if (club.ownerId === user.uid) return 'owner';
    if (club.members[user.uid]) return 'member';
    return 'visitor';
  }, [user, club]);

  const isLoading = isUserLoading || isLoadingClub;

  const handleVote = (suggestion: PodcastSuggestion) => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: "Not logged in" });
      return;
    }
    if (suggestion.voters && suggestion.voters[user.uid]) {
        toast({ variant: 'destructive', title: "Already Voted" });
        return;
    }

    const suggestionRef = doc(firestore, 'suggestions', suggestion.id);
    updateDocumentNonBlocking(suggestionRef, {
        votes: increment(1),
        [`voters.${user.uid}`]: true
    });

    toast({ title: "Vote Cast!", description: `You voted for "${suggestion.episodeTitle}".`});
  };
  
  const handleLeaveClub = () => {
    if (!user || !firestore || !club || userRole !== 'member') return;

    const clubRef = doc(firestore, 'clubs', club.id);
    
    updateDocumentNonBlocking(clubRef, {
      [`members.${user.uid}`]: deleteField(),
      memberCount: increment(-1)
    });

    toast({
      title: "You've Left the Club",
      description: `You are no longer a member of ${club.name}.`
    });

    router.push('/');
  };

  const handleShare = async () => {
    if (!club) return;
    const absoluteClubUrl = `${window.location.origin}/clubs/${club.id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: club.name,
          text: `Check out the "${club.name}" podcast club!`,
          url: absoluteClubUrl,
        });
      } catch (error) {
        if ((error as DOMException).name !== 'AbortError') {
          toast({ variant: 'destructive', title: 'Could not share', description: 'An unexpected error occurred.' });
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(absoluteClubUrl);
        toast({ title: 'Link Copied!', description: 'Club link copied to your clipboard.' });
      } catch (err) {
        toast({ variant: 'destructive', title: 'Failed to copy link.' });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>Loading club...</p>
      </div>
    );
  }

  if (!club || userRole === 'visitor') {
     if (!isLoadingClub && (clubError || !club || userRole === 'visitor')) {
        return (
             <div className="flex h-screen items-center justify-center text-center p-8">
                <div>
                    <h1 className="text-2xl font-bold">Access Denied</h1>
                    <p className="text-muted-foreground mt-2">You must be a member of this club to view its details.</p>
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
      if (userRole === 'owner') {
          return (
            <div className="flex flex-col gap-2">
                <Button asChild><Link href="/admin/events">Manage Club & Events</Link></Button>
                <SuggestPodcastDialog clubId={club.id} />
                <div className="flex gap-2">
                    <Button variant="outline" className="w-full">
                        <MessageSquare className="mr-2 h-4 w-4" /> Message
                    </Button>
                     <Button variant="outline" size="icon" onClick={handleShare}>
                        <Share2 className="h-4 w-4" />
                        <span className="sr-only">Share Club</span>
                    </Button>
                </div>
            </div>
          )
      }
      if (userRole === 'member') {
          return (
            <div className="flex flex-col gap-2">
                <SuggestPodcastDialog clubId={club.id} />
                 <div className="flex gap-2">
                     <Button variant="outline" className="w-full">
                        <MessageSquare className="mr-2 h-4 w-4" /> Message
                    </Button>
                    <Button variant="outline" size="icon" onClick={handleShare}>
                        <Share2 className="h-4 w-4" />
                        <span className="sr-only">Share Club</span>
                    </Button>
                </div>
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive-outline">
                            <LogOut className="mr-2 h-4 w-4" />
                            Exit Club
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure you want to leave?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. You will lose access to all club content and will need to request to join again.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleLeaveClub}>Yes, Leave Club</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
          )
      }
      return null;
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
                    <div className="flex items-center gap-4">
                        <Button asChild variant="outline" size="icon" className="h-8 w-8 flex-shrink-0">
                            <Link href="/">
                                <ArrowLeft className="h-4 w-4" />
                                <span className="sr-only">Back to Dashboard</span>
                            </Link>
                        </Button>
                        <h1 className="text-3xl sm:text-4xl font-headline font-bold text-foreground truncate">{club.name}</h1>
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
                            <CardTitle>Vote on Next Episode ({approvedSuggestions?.length || 0})</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {isLoadingSuggestions ? <p>Loading suggestions...</p> : (
                                approvedSuggestions && approvedSuggestions.length > 0 ? (
                                    approvedSuggestions.length > 1 ? (
                                        <Carousel
                                            opts={{
                                                align: "start",
                                            }}
                                            className="w-full"
                                        >
                                            <CarouselContent>
                                                {approvedSuggestions.sort((a,b) => b.votes - a.votes).map(suggestion => {
                                                    const hasVoted = user ? !!suggestion.voters?.[user.uid] : false;
                                                    return (
                                                        <CarouselItem key={suggestion.id}>
                                                            <div className="p-1">
                                                                <div className="flex flex-col gap-4 p-3 rounded-md border bg-muted/50 h-full">
                                                                    <div className="flex items-start gap-4">
                                                                        <Image src={suggestion.artworkUrl} alt={suggestion.podcastName} width={60} height={60} className="rounded-md" />
                                                                        <div className="flex-1 space-y-1">
                                                                            <p className="font-semibold">{suggestion.episodeTitle}</p>
                                                                            <p className="text-sm text-muted-foreground">{suggestion.podcastName}</p>
                                                                        </div>
                                                                    </div>
                                                                    <blockquote className="text-xs text-muted-foreground border-l-2 pl-2 italic flex-grow">
                                                                        "{suggestion.reason}"
                                                                    </blockquote>
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <Badge variant="secondary" className="px-2 py-1 text-xs">{suggestion.votes || 0} Votes</Badge>
                                                                        <Button size="sm" disabled={hasVoted} onClick={() => handleVote(suggestion)}>
                                                                            {hasVoted ? <Check className="mr-2 h-4 w-4" /> : <ThumbsUp className="mr-2 h-4 w-4" />}
                                                                            {hasVoted ? 'Voted' : 'Vote'}
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </CarouselItem>
                                                    )
                                                })}
                                            </CarouselContent>
                                            <CarouselPrevious className="-left-4" />
                                            <CarouselNext className="-right-4" />
                                        </Carousel>
                                    ) : (
                                        <div className="space-y-4">
                                            {approvedSuggestions.sort((a,b) => b.votes - a.votes).map(suggestion => {
                                                const hasVoted = user ? !!suggestion.voters?.[user.uid] : false;
                                                return (
                                                    <div key={suggestion.id} className="flex items-center gap-4 p-3 rounded-md border bg-muted/50">
                                                        <Image src={suggestion.artworkUrl} alt={suggestion.podcastName} width={60} height={60} className="rounded-md" />
                                                        <div className="flex-1 space-y-1">
                                                            <p className="font-semibold">{suggestion.episodeTitle}</p>
                                                            <p className="text-sm text-muted-foreground">{suggestion.podcastName}</p>
                                                            <blockquote className="text-xs text-muted-foreground border-l-2 pl-2 italic">
                                                                "{suggestion.reason}"
                                                            </blockquote>
                                                        </div>
                                                        <div className="flex flex-col items-center gap-2">
                                                            <Button size="sm" disabled={hasVoted} onClick={() => handleVote(suggestion)}>
                                                                {hasVoted ? <Check className="mr-2 h-4 w-4" /> : <ThumbsUp className="mr-2 h-4 w-4" />}
                                                                {hasVoted ? 'Voted' : 'Vote'}
                                                            </Button>
                                                            <Badge variant="secondary" className="px-2 py-1 text-xs">{suggestion.votes || 0} Votes</Badge>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )
                                ) : (
                                    <p className="text-center text-muted-foreground py-4">No approved suggestions to vote on yet.</p>
                                )
                            )}
                        </CardContent>
                    </Card>
                    
                    <ClubEventsList clubId={club.id} />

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
