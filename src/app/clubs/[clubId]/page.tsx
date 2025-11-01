
'use client';

import { useMemo } from 'react';
import { useParams, notFound, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection, query, where, serverTimestamp } from 'firebase/firestore';
import type { Club, ClubEvent, UserProfile, MembershipRequest } from '@/lib/types';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Calendar, Users, MapPin, Globe, Lock, UserPlus, LogIn, Lightbulb } from 'lucide-react';
import { ClubEventCard } from '@/components/clubs/club-event-card';
import { ClubMemberAvatar } from '@/components/clubs/club-member-avatar';
import { useToast } from '@/hooks/use-toast';
import { addDocumentNonBlocking } from '@/firebase';
import { SuggestPodcastDialog } from '@/components/clubs/suggest-podcast-dialog';

export default function ClubDetailsPage() {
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

  const eventsQuery = useMemoFirebase(() => {
    if (!firestore || !clubId) return null;
    return query(collection(firestore, 'events'), where('clubId', '==', clubId), where('date', '>=', new Date()));
  }, [firestore, clubId]);

  const { data: events, isLoading: isLoadingEvents } = useCollection<ClubEvent>(eventsQuery);

  const memberIds = useMemo(() => (club?.members ? Object.keys(club.members) : []), [club]);

  const userRole = useMemo(() => {
    if (!user || !club?.members) return 'visitor';
    if (club.ownerId === user.uid) return 'owner';
    if (club.members[user.uid]) return 'member';
    return 'visitor';
  }, [user, club]);

  const isLoading = isUserLoading || isLoadingClub;

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>Loading club...</p>
      </div>
    );
  }

  if (!club) {
    if (!isLoadingClub && (clubError || !club)) {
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


  const handleRequestToJoin = () => {
    // This feature is temporarily disabled.
    toast({
        title: "Feature Unavailable",
        description: `The ability to request to join a club is temporarily disabled.`,
    });
    // if (!user) {
    //     toast({ title: "Please Log In", description: "You need to be logged in to join a club."});
    //     router.push('/login');
    //     return;
    // }
    // if (!firestore || !club) return;
    // const requestCollection = collection(firestore, 'requests');
    // const newRequest: Omit<MembershipRequest, 'id'> = {
    //     userId: user.uid,
    //     userName: user.displayName || user.email || 'Anonymous',
    //     userAvatar: user.photoURL || '',
    //     clubId: club.id,
    //     clubName: club.name,
    //     date: serverTimestamp(),
    //     status: 'pending',
    // };

    // addDocumentNonBlocking(requestCollection, newRequest);
    // toast({
    //     title: "Request Sent!",
    //     description: `Your request to join ${club.name} has been sent to the owner for approval.`,
    // });
  };

  const renderActionButtons = () => {
      if (userRole === 'owner') {
          return <Button asChild><Link href="/admin">Club Admin</Link></Button>
      }
      if (userRole === 'member') {
          return <SuggestPodcastDialog clubId={club.id} />
      }
      if (userRole === 'visitor') {
          if (user) {
              return (
                  <Button onClick={handleRequestToJoin} disabled>
                      <UserPlus className="mr-2 h-4 w-4" /> Request to Join
                  </Button>
              )
          }
          return (
              <Button asChild>
                  <Link href="/login">
                      <LogIn className="mr-2 h-4 w-4" /> Log in to Join
                  </Link>
              </Button>
          )
      }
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
                            <CardTitle>Upcoming Events ({events?.length || 0})</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {isLoadingEvents && <p>Loading events...</p>}
                            {events && events.length > 0 ? (
                                <div className="space-y-4">
                                    {events.map(event => <ClubEventCard key={event.id} event={event} />)}
                                </div>
                            ) : (
                                !isLoadingEvents && <p className="text-muted-foreground">No upcoming events scheduled.</p>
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
                            <CardTitle className="flex items-center text-lg gap-2">
                                <Users className="h-5 w-5" />
                                <span>Members ({memberIds.length})</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-2">
                                {memberIds.map(id => <ClubMemberAvatar key={id} userId={id} />)}
                            </div>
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
