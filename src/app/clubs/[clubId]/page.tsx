
'use client';

import { useParams, notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Users, MapPin, Globe, Lock, Calendar, Settings, Rss, PlusCircle, Pen, MessageSquare } from "lucide-react";
import type { Club, ClubEvent } from '@/lib/types';
import { useFirestore, useDoc, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection, query, where, orderBy } from 'firebase/firestore';
import { SuggestPodcastDialog } from '@/components/clubs/suggest-podcast-dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ClubMemberAvatar } from '@/components/clubs/club-member-avatar';
import { ClubEventCard } from '@/components/clubs/club-event-card';

export default function ClubDetailsPage() {
    const params = useParams();
    const clubId = Array.isArray(params.clubId) ? params.clubId[0] : params.clubId;
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const clubRef = useMemoFirebase(() => {
        if (!firestore || !clubId) return null;
        return doc(firestore, 'clubs', clubId);
    }, [firestore, clubId]);

    const { data: club, isLoading: isLoadingClub } = useDoc<Club>(clubRef);

    const eventsQuery = useMemoFirebase(() => {
      if (!firestore || !clubId) return null;
      return query(collection(firestore, 'events'), where('clubId', '==', clubId), orderBy('date', 'desc'));
    }, [firestore, clubId]);

    const { data: events, isLoading: isLoadingEvents } = useCollection<ClubEvent>(eventsQuery);

    const isLoading = isUserLoading || isLoadingClub;
    
    if (isLoading) {
        return (
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 sm:p-6 lg:p-8 flex items-center justify-center">
                        <p>Loading club details...</p>
                    </main>
                </SidebarInset>
            </SidebarProvider>
        );
    }

    if (!club) {
        notFound();
    }
    
    const userRole = (user && club.members && club.members[user.uid])
        ? club.ownerId === user.uid ? 'owner' : 'member'
        : undefined;

    const memberIds = club.members ? Object.keys(club.members) : [];

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="bg-muted/30">
                    <div className="relative h-56 w-full">
                        <Image src={club.imageUrl} alt={club.name} fill className="object-cover" data-ai-hint={club.imageHint} />
                        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
                    </div>

                    <div className="p-4 sm:p-6 lg:p-8 space-y-8 max-w-7xl mx-auto">
                        <div className="relative -mt-24">
                             <div className="flex items-end gap-6">
                                <div className="relative h-32 w-32 rounded-lg border-4 border-background shadow-lg overflow-hidden">
                                     <Image src={club.imageUrl} alt={club.name} fill className="object-cover" />
                                </div>
                                <div className="pb-2">
                                    <h1 className="text-4xl font-headline font-bold text-foreground">{club.name}</h1>
                                    <div className="flex items-center gap-4 text-muted-foreground mt-1">
                                        <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> <span>{club.location}</span></div>
                                        <div className="flex items-center gap-1.5">
                                            {club.visibility === 'public' ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                                            <span className="capitalize">{club.visibility} Club</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>


                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-2 space-y-8">
                                
                                <Card>
                                    <CardContent className="p-6">
                                        <h2 className="font-semibold text-lg mb-2">Description</h2>
                                        <p className="text-muted-foreground">{club.description}</p>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Calendar className="w-5 h-5 text-primary"/>
                                            Upcoming Events
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        {isLoadingEvents && <p>Loading events...</p>}
                                        {!isLoadingEvents && events && events.length > 0 ? (
                                            <div className="space-y-4">
                                                {events.map(event => <ClubEventCard key={event.id} event={event} />)}
                                            </div>
                                        ) : (
                                            !isLoadingEvents && (
                                                <div className="text-center py-8 text-muted-foreground">
                                                    <p>No upcoming events scheduled for this club yet.</p>
                                                </div>
                                            )
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Club Actions</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        {user ? (
                                            userRole === 'owner' ? (
                                                <Button asChild className="w-full">
                                                    <Link href="/admin"><Settings className="mr-2 h-4 w-4" />Manage Club</Link>
                                                </Button>
                                            ) : userRole === 'member' ? (
                                                <>
                                                    <SuggestPodcastDialog clubId={club.id} />
                                                    <Button variant="secondary" className="w-full">
                                                        <MessageSquare className="mr-2 h-4 w-4" /> Leave Club
                                                    </Button>
                                                </>
                                            ) : (
                                                <Button className="w-full">
                                                    <PlusCircle className="mr-2 h-4 w-4" /> Request to Join
                                                </Button>
                                            )
                                        ) : (
                                            <Button asChild className="w-full">
                                                <Link href={`/login?redirect=/clubs/${clubId}`}><PlusCircle className="mr-2 h-4 w-4" />Log in to Join</Link>
                                            </Button>
                                        )}
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Users className="w-5 h-5 text-primary"/>
                                                Members
                                            </div>
                                            <Badge variant="secondary">{club.memberCount || 0}</Badge>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex flex-wrap gap-3">
                                            {memberIds.map(id => <ClubMemberAvatar key={id} userId={id} />)}
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Rss className="w-5 h-5 text-primary" />
                                            Genres
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="flex flex-wrap gap-2">
                                        {club.interests.map(interest => (
                                            <Badge key={interest} variant="outline">{interest}</Badge>
                                        ))}
                                    </CardContent>
                                </Card>
                            </div>
                        </div>

                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
