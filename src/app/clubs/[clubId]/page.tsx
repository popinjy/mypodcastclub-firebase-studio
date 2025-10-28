'use client';

import { notFound } from 'next/navigation';
import Image from 'next/image';
import { useClubs } from '@/context/clubs-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Users, MapPin, Globe, Lock } from 'lucide-react';
import { format } from 'date-fns';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { InviteDialog } from '@/components/clubs/invite-dialog';
import { SuggestPodcastDialog } from '@/components/clubs/suggest-podcast-dialog';
import { useEffect, useState } from 'react';
import { Club } from '@/lib/types';

export default function ClubDetailsPage({ params }: { params: { clubId: string } }) {
  const { getClubById } = useClubs();
  const [club, setClub] = useState<Club | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const foundClub = getClubById(params.clubId);
    setClub(foundClub);
    setLoading(false);
  }, [getClubById, params.clubId]);

  if (loading) {
    // You can return a loading spinner here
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
                    <Badge variant={club.visibility === 'public' ? 'secondary' : 'default'} className="backdrop-blur-sm bg-white/20 border-none">
                        {club.visibility === 'public' ? (
                            <Globe className="w-4 h-4 mr-2" />
                        ) : (
                            <Lock className="w-4 h-4 mr-2" />
                        )}
                        {club.visibility}
                    </Badge>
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
                          <CardTitle className="font-headline text-xl flex items-center gap-2">
                              <Calendar className="w-5 h-5 text-muted-foreground" />
                              Next Episode
                          </CardTitle>
                      </CardHeader>
                      <CardContent>
                          <p className="font-semibold">{club.nextEvent.title}</p>
                          <p className="text-sm text-muted-foreground">{format(club.nextEvent.date, "EEEE, MMMM do 'at' h:mm a")}</p>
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
                          <SuggestPodcastDialog />
                      </CardContent>
                  </Card>
                   <Card>
                      <CardHeader>
                          <CardTitle className="font-headline text-xl">Invite Friends</CardTitle>
                          <CardDescription>
                              Grow your club by inviting others to join.
                          </CardDescription>
                      </CardHeader>
                      <CardContent>
                         <InviteDialog clubId={club.id} clubName={club.name} />
                      </CardContent>
                  </Card>
              </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
