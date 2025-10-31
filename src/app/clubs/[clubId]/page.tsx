
'use client';

import { useParams, notFound, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Users, MapPin, Globe, Lock, Lightbulb, ThumbsUp, Calendar, Loader2 } from "lucide-react";
import type { Club, PodcastSuggestion } from '@/lib/types';
import { useFirestore, useDoc, useCollection, useMemoFirebase, useUser, addDocumentNonBlocking } from '@/firebase';
import { collection, doc, query, where, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { SuggestPodcastDialog } from '@/components/clubs/suggest-podcast-dialog';


function PodcastSuggestionCard({ suggestion }: { suggestion: PodcastSuggestion }) {
    return (
        <Card className="bg-muted/50">
            <CardContent className="p-4 flex items-start gap-4">
                <Image src={suggestion.artworkUrl} alt={suggestion.podcastName} width={60} height={60} className="rounded-md bg-muted" />
                <div className="flex-grow">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="font-semibold text-sm">{suggestion.episodeTitle}</p>
                            <p className="text-xs text-muted-foreground">{suggestion.podcastName}</p>
                        </div>
                        <Badge variant={suggestion.status === 'approved' ? 'secondary' : suggestion.status === 'rejected' ? 'destructive' : 'outline'}>
                            {suggestion.status}
                        </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground italic mt-2">"{suggestion.reason}"</p>
                    <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                        <span>Suggested by {suggestion.suggestedBy.name}</span>
                        <div className="flex items-center gap-1">
                            <ThumbsUp className="h-3 w-3" />
                            <span>{suggestion.votes}</span>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

export default function ClubDetailsPage() {
    const params = useParams();
    const clubId = params.clubId as string;
    const router = useRouter();
    const { toast } = useToast();

    const { user } = useUser();
    const firestore = useFirestore();

    const clubRef = useMemoFirebase(() => {
        if (!firestore || !clubId) return null;
        return doc(firestore, 'clubs', clubId);
    }, [firestore, clubId]);

    const suggestionsQuery = useMemoFirebase(() => {
        if (!firestore || !clubId) return null;
        return query(collection(firestore, 'suggestions'), where('clubId', '==', clubId));
    }, [firestore, clubId]);

    const { data: club, isLoading: isLoadingClub } = useDoc<Club>(clubRef);
    const { data: suggestions, isLoading: isLoadingSuggestions } = useCollection<PodcastSuggestion>(suggestionsQuery);

    const isMember = user && club?.members && club.members[user.uid];
    const isOwner = user && club?.ownerId === user.uid;

    const handleRequestToJoin = () => {
        if (!user) {
            toast({ title: "Please log in to join a club.", description: "Redirecting to login page..." });
            router.push('/login');
            return;
        }
        if (!firestore || !club) return;

        const requestData = {
            clubId: club.id,
            clubName: club.name,
            userId: user.uid,
            userName: user.displayName || user.email,
            userAvatar: user.photoURL || '',
            date: serverTimestamp(),
            status: 'pending',
        };

        addDocumentNonBlocking(collection(firestore, 'requests'), requestData);
        toast({
            title: "Request Sent!",
            description: `Your request to join ${club.name} has been sent to the club owner.`,
        });
    };

    if (isLoadingClub) {
        return (
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 sm:p-6 lg:p-8 flex items-center justify-center min-h-[calc(100vh-4rem)]">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </main>
                </SidebarInset>
            </SidebarProvider>
        );
    }

    if (!club) {
        notFound();
    }
    
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8">
                    <div className="max-w-4xl mx-auto space-y-8">
                        <div>
                            <Button asChild variant="outline" size="sm" className="mb-4">
                                <Link href="/">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to All Clubs
                                </Link>
                            </Button>
                            <Card className="overflow-hidden">
                                <div className="relative h-56 w-full">
                                    <Image src={club.imageUrl} alt={club.name} fill className="object-cover" data-ai-hint={club.imageHint} />
                                </div>
                                <CardHeader className="pt-6">
                                    <CardTitle className="text-4xl font-headline">{club.name}</CardTitle>
                                    <CardDescription className="text-md">{club.description}</CardDescription>
                                </CardHeader>
                                <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                                    <div className="flex items-center gap-2 text-muted-foreground"><Users className="w-4 h-4 text-primary" /> <span>{club.memberCount || 0} Members</span></div>
                                    <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="w-4 h-4 text-primary" /> <span>{club.location}</span></div>
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        {club.visibility === 'public' ? <Globe className="w-4 h-4 text-primary" /> : <Lock className="w-4 h-4 text-primary" />}
                                        <span className="capitalize">{club.visibility} Club</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-muted-foreground"><Calendar className="w-4 h-4 text-primary" /> <span>No upcoming events</span></div>
                                </CardContent>
                                <CardFooter>
                                    {isOwner ? (
                                        <Button disabled>You are the owner</Button>
                                    ) : isMember ? (
                                        <Button disabled>You are a member</Button>
                                    ) : (
                                        <Button onClick={handleRequestToJoin}>Request to Join</Button>
                                    )}
                                </CardFooter>
                            </Card>
                        </div>
                        
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <h2 className="text-2xl font-headline font-bold">Podcast Suggestions</h2>
                                {isMember && <SuggestPodcastDialog clubId={club.id} />}
                            </div>
                            
                            {isLoadingSuggestions ? <p>Loading suggestions...</p> : (
                                suggestions && suggestions.length > 0 ? (
                                    <div className="space-y-4">
                                        {suggestions.map(s => <PodcastSuggestionCard key={s.id} suggestion={s} />)}
                                    </div>
                                ) : (
                                   <Card className="flex flex-col items-center justify-center p-8 text-center border-dashed">
                                        <Lightbulb className="mx-auto h-12 w-12 text-muted-foreground" />
                                        <h3 className="text-lg font-semibold mt-4">No Suggestions Yet</h3>
                                        <p className="text-muted-foreground mt-1">
                                            {isMember ? "Be the first to suggest a podcast for the club to listen to!" : "Members can suggest podcasts for the club to discuss."}
                                        </p>
                                   </Card>
                                )
                            )}
                        </div>

                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
