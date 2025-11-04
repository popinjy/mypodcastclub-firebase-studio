
'use client';

import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { PodcastSuggestion, Club } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, ThumbsUp, ThumbsDown, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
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


export default function SuggestionsPage() {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);
  const { data: ownedClubs } = useCollection<Club>(ownedClubsQuery);
  const ownedClubIds = useMemo(() => ownedClubs?.map(c => c.id) || [], [ownedClubs]);

  const suggestionsQuery = useMemoFirebase(() => {
    if (!firestore || ownedClubIds.length === 0) return null;
    return query(collection(firestore, 'suggestions'), where('clubId', 'in', ownedClubIds));
  }, [firestore, ownedClubIds]);

  const { data: allSuggestions, isLoading } = useCollection<PodcastSuggestion>(suggestionsQuery);

  const clubsMap = useMemo(() => {
    return ownedClubs?.reduce((acc, club) => {
        acc[club.id] = club.name;
        return acc;
    }, {} as Record<string, string>) || {};
  }, [ownedClubs]);

  const handleSuggestion = (suggestionId: string, episodeTitle: string, accepted: boolean) => {
    if (!firestore) return;
    const suggestionRef = doc(firestore, 'suggestions', suggestionId);
    updateDocumentNonBlocking(suggestionRef, { status: accepted ? 'approved' : 'rejected' });

    toast({
        title: accepted ? "Suggestion Approved" : "Suggestion Rejected",
        description: `"${episodeTitle}" has been ${accepted ? 'approved' : 'rejected'}.`
    });
  };
  
  const handleRemoveSuggestion = (suggestion: PodcastSuggestion) => {
    if (!firestore) return;
    deleteDocumentNonBlocking(doc(firestore, 'suggestions', suggestion.id));
    toast({
        variant: "destructive",
        title: "Suggestion Removed",
        description: `"${suggestion.episodeTitle}" has been removed.`
    });
  };

  const pendingSuggestions = useMemo(() => allSuggestions?.filter(s => s.status === 'pending') || [], [allSuggestions]);
  const reviewedSuggestions = useMemo(() => allSuggestions?.filter(s => s.status !== 'pending') || [], [allSuggestions]);

  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center gap-4">
              <Button asChild variant="outline" size="icon" className="h-8 w-8">
                  <Link href="/admin">
                      <ArrowLeft className="h-4 w-4" />
                      <span className="sr-only">Back to Admin</span>
                  </Link>
              </Button>
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Podcast Suggestions
              </h1>
            </div>

            <section>
                <h2 className="text-2xl font-semibold font-headline mb-4">Pending Review ({pendingSuggestions.length})</h2>
                {isLoading && <p>Loading suggestions...</p>}
                {!isLoading && pendingSuggestions.length > 0 ? (
                    <div className="space-y-4">
                        {pendingSuggestions.map(suggestion => {
                            const detailsUrl = `/podcasts/${suggestion.trackId}?collectionId=${suggestion.collectionId}`;
                            return (
                                <Card key={suggestion.id}>
                                    <div className="grid grid-cols-[100px_1fr_auto] items-start gap-4 p-4">
                                        <Link href={detailsUrl}>
                                            <Image src={suggestion.artworkUrl} alt={suggestion.podcastName} width={100} height={100} className="rounded-md bg-muted" />
                                        </Link>
                                        <div className="space-y-2">
                                            <Badge variant="outline">For: {clubsMap[suggestion.clubId]}</Badge>
                                            <Link href={detailsUrl}>
                                                <h3 className="font-semibold text-lg leading-tight hover:underline">{suggestion.episodeTitle}</h3>
                                            </Link>
                                            <p className="text-sm font-medium text-muted-foreground">{suggestion.podcastName}</p>
                                            
                                            <div className="space-y-1 pt-2">
                                                <p className="text-sm font-medium text-foreground">Reason:</p>
                                                <blockquote className="text-sm text-muted-foreground border-l-2 pl-3 italic">
                                                {suggestion.reason}
                                                </blockquote>
                                            </div>
                                             <div className="flex items-center gap-2 pt-2">
                                                <Avatar className="h-6 w-6">
                                                    <AvatarImage src={suggestion.suggestedBy.avatarUrl} alt={suggestion.suggestedBy.name} />
                                                    <AvatarFallback>{suggestion.suggestedBy.name.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                                <p className="text-xs text-muted-foreground">Suggested by <span className="font-semibold text-foreground">{suggestion.suggestedBy.name}</span></p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-2">
                                            <Button size="sm" onClick={() => handleSuggestion(suggestion.id, suggestion.episodeTitle, true)}>
                                                <ThumbsUp className="mr-2 h-4 w-4" /> Approve
                                            </Button>
                                            <Button size="sm" variant="outline" onClick={() => handleSuggestion(suggestion.id, suggestion.episodeTitle, false)}>
                                                <ThumbsDown className="mr-2 h-4 w-4" /> Reject
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            )
                        })}
                    </div>
                ) : (
                    !isLoading && (
                        <div className="text-center py-12 border-2 border-dashed rounded-lg">
                            <p className="text-muted-foreground">No pending suggestions to review.</p>
                        </div>
                    )
                )}
            </section>

             <section>
                <h2 className="text-2xl font-semibold font-headline mb-4">Reviewed Suggestions ({reviewedSuggestions.length})</h2>
                {isLoading && <p>Loading suggestions...</p>}
                {!isLoading && reviewedSuggestions.length > 0 ? (
                    <div className="space-y-2">
                        {reviewedSuggestions.map(suggestion => {
                            const detailsUrl = `/podcasts/${suggestion.trackId}?collectionId=${suggestion.collectionId}`;
                            return (
                                <Card key={suggestion.id} className="flex items-center justify-between p-4">
                                    <div className="flex items-center gap-4">
                                        <Link href={detailsUrl}>
                                            <Image src={suggestion.artworkUrl} alt={suggestion.podcastName} width={40} height={40} className="rounded-md bg-muted" />
                                        </Link>
                                        <div>
                                            <Link href={detailsUrl}>
                                                <p className="font-semibold text-sm hover:underline">{suggestion.episodeTitle}</p>
                                            </Link>
                                            <p className="text-xs text-muted-foreground">
                                                {suggestion.podcastName} &middot; For {clubsMap[suggestion.clubId]}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge variant={suggestion.status === 'approved' ? 'secondary' : 'destructive'}>
                                            {suggestion.status}
                                        </Badge>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will permanently remove the suggestion for "{suggestion.episodeTitle}". This action cannot be undone.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleRemoveSuggestion(suggestion)}>Remove</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </Card>
                            )
                        })}
                    </div>
                ) : (
                    !isLoading && (
                         <div className="text-center py-12 border-2 border-dashed rounded-lg">
                            <p className="text-muted-foreground">No reviewed suggestions to show.</p>
                        </div>
                    )
                )}
            </section>

          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}
