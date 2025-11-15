

'use client';

import { notFound, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useUser, useFirestore, useDoc, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { doc, collection, query, where, serverTimestamp, getDocs, increment, deleteField } from 'firebase/firestore';
import type { Club, MembershipRequest } from '@/lib/types';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Calendar, Globe, Lock, UserPlus, LogIn, CheckCircle2, Hourglass, Share2, Users, Rss, MapPin, Pin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMemo, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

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
  
  const [hasPendingRequest, setHasPendingRequest] = useState(false);
  const [isCheckingRequest, setIsCheckingRequest] = useState(true);

  useEffect(() => {
    // If we're still waiting for the user to be identified, don't do anything yet.
    if (isUserLoading) {
        return;
    }

    // If there is no user, we can immediately stop checking.
    if (!user || !firestore || !clubId) {
        setHasPendingRequest(false);
        setIsCheckingRequest(false);
        return;
    }

    // If we have a user, proceed to check for a pending request.
    setIsCheckingRequest(true);
    const q = query(
      collection(firestore, 'requests'),
      where('clubId', '==', clubId),
      where('userId', '==', user.uid),
      where('status', '==', 'pending')
    );
    getDocs(q).then(snapshot => {
      setHasPendingRequest(!snapshot.empty);
    }).finally(() => {
      setIsCheckingRequest(false);
    });
  }, [user, isUserLoading, firestore, clubId]);

  const isMember = user && club && club.members && club.members[user.uid];
  const isFollowing = user && club && club.followers && club.followers[user.uid];

  const handleRequestToJoin = () => {
    if (!user || !firestore || !club) {
        toast({ variant: 'destructive', title: "Error", description: "You must be logged in to join." });
        return;
    }
    if (hasPendingRequest) {
        toast({ variant: 'destructive', title: "Request Pending", description: "You already have a pending request to join this club." });
        return;
    }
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
    setHasPendingRequest(true);
  };

  const handleFollow = () => {
      if (!user || !clubRef || !club) return;

      if (isFollowing) {
          updateDocumentNonBlocking(clubRef, {
              [`followers.${user.uid}`]: deleteField(),
              followerCount: increment(-1)
          });
          toast({ title: 'Unfollowed', description: `You are no longer following ${club.name}.` });
      } else {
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
          title: `Check out the ${clubName} on My Podcast Club`,
          text: `I found this cool podcast club, check it out!`,
          url: url,
        });
      } catch (error) {
        // Fail silently on mobile if share is cancelled
      }
    } else {
      navigator.clipboard.writeText(url).then(() => {
        toast({ title: 'Link Copied!', description: 'Club link copied to your clipboard.' });
      }).catch(err => {
        toast({ variant: 'destructive', title: 'Failed to copy', description: 'Could not copy link to clipboard.' });
      });
    }
  };
  
  const isLoading = isLoadingClub || isUserLoading || isCheckingRequest;
  if (isLoading) {
    return (
       <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!club) {
      if (!isLoadingClub && (clubError || !club)) {
        return notFound();
      }
      return null;
  }
  
  const renderActionButtons = () => {
      if (isMember) {
          return (
              <Button asChild className="w-full">
                 <Link href={`/my-clubs/${club.id}`}>
                    <CheckCircle2 className="mr-2 h-4 w-4" /> View Your Club
                  </Link>
              </Button>
          )
      }
      if (user && club) {
          const isJoinDisabled = hasPendingRequest || (club.visibility === 'private' && !club.publicCard);
          return (
            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={handleRequestToJoin} disabled={isJoinDisabled} className="flex-1">
                  {hasPendingRequest ? <><Hourglass className="mr-2 h-4 w-4" /> Request Pending</> : <><UserPlus className="mr-2 h-4 w-4" /> Request to Join</>}
              </Button>
               {(club.visibility === 'public' || club.publicCard) && (
                <Button onClick={handleFollow} variant="outline" className="flex-1">
                    {isFollowing ? <><Users className="mr-2 h-4 w-4" /> Unfollow</> : <><Rss className="mr-2 h-4 w-4" /> Follow</>}
                </Button>
               )}
            </div>
          )
      }
      return (
          <Button asChild className="w-full">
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
            <div className="bg-secondary/50 p-4 sm:p-6 lg:p-8 border-b">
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

            <div className="bg-amber-100 p-4 sm:p-6 lg:p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                
                {/* Note 1: Main Photo */}
                <div className="relative md:col-span-2 lg:col-span-1 lg:row-span-2 bg-yellow-50/70 p-4 pb-8 border-4 border-yellow-50/80 shadow-lg rounded-lg transform -rotate-2">
                   <Pin className="absolute top-2 left-1/2 -translate-x-1/2 h-6 w-6 text-red-600 drop-shadow-sm" />
                   <div className="relative aspect-[4/3] w-full mt-4">
                        <Image
                            src={club.imageUrl}
                            alt={club.name}
                            fill
                            className="object-contain"
                        />
                    </div>
                </div>

                {/* Note 2: Description */}
                <Card className="bg-rose-50/80 shadow-lg rounded-md transform rotate-1">
                     <CardHeader>
                        <CardTitle className="font-headline flex items-center gap-2">
                           About Us
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-foreground/80 text-sm">{club.description}</p>
                    </CardContent>
                </Card>

                {/* Note 3: Genres */}
                 <Card className="bg-sky-50/80 shadow-lg rounded-md transform -rotate-1">
                    <CardHeader>
                        <CardTitle className="font-headline text-lg">Genres</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {club.interests && club.interests.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {club.interests.map(interest => (
                                    <Badge key={interest} variant="secondary">{interest}</Badge>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">No genres listed.</p>
                        )}
                    </CardContent>
                </Card>

                {/* Note 4: Details */}
                <Card className="bg-green-50/70 shadow-lg rounded-md transform rotate-2">
                    <CardHeader>
                        <CardTitle className="font-headline text-lg">Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex items-center gap-3">
                            {club.visibility === 'public' ? <Globe className="h-4 w-4 text-muted-foreground" /> : <Lock className="h-4 w-4 text-muted-foreground" />}
                            <span className="text-foreground capitalize">{club.visibility}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span className="text-foreground">{club.location}</span>
                        </div>
                         <div className="flex items-center gap-3">
                            <Rss className="h-4 w-4 text-muted-foreground" />
                            <span className="text-foreground">{club.followerCount || 0} followers</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="text-foreground">Created on {club.createdAt ? new Date(club.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}</span>
                        </div>
                    </CardContent>
                </Card>
                
                 {/* Note 5: Actions */}
                <div className="relative bg-white/80 p-4 border-2 border-dashed border-gray-400 shadow-lg rounded-md transform -rotate-1">
                    <Pin className="absolute -top-3 -right-3 h-6 w-6 text-blue-600 drop-shadow-sm" />
                    {renderActionButtons()}
                </div>

              </div>
            </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
