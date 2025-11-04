
'use client';

import type { Club, ClubEvent } from '@/lib/types';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Users, Calendar, MapPin, Globe, Lock, User, Rss, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useMemo } from 'react';

type ClubCardProps = {
  club: Club;
  events: ClubEvent[];
  userRole?: 'owner' | 'member' | 'follower';
};

export function ClubCard({ club, events, userRole }: ClubCardProps) {
  const detailsUrl = (userRole === 'owner' || userRole === 'member') ? `/my-clubs/${club.id}` : `/clubs/${club.id}`;
  
  const upcomingEventsCount = useMemo(() => {
    if (!events) return 0;
    return events.filter(event => 
      event.clubId === club.id && 
      event.date && 
      new Date(event.date.seconds * 1000) >= new Date()
    ).length;
  }, [events, club.id]);

  const renderBadge = () => {
    if (!userRole) return null;
    
    switch(userRole) {
      case 'owner':
        return <Badge variant="default" className="absolute top-2 left-2"><User className="w-3 h-3 mr-1.5" />Owner</Badge>;
      case 'member':
        return <Badge variant="secondary" className="absolute top-2 left-2"><User className="w-3 h-3 mr-1.5" />Member</Badge>;
      case 'follower':
        return <Badge variant="outline" className="absolute top-2 left-2 bg-background/70 backdrop-blur-sm"><Star className="w-3 h-3 mr-1.5" />Follower</Badge>;
      default:
        return null;
    }
  }

  return (
    <Card className="h-full overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 flex flex-col">
      <Link href={detailsUrl} className="block h-full flex flex-col">
        <CardHeader className="p-0">
          <div className="relative h-40 w-full">
            <Image
              src={club.imageUrl}
              alt={club.name}
              fill
              className="object-cover"
              data-ai-hint={club.imageHint}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
             <div className="absolute top-2 right-2 bg-background/50 text-foreground rounded-full p-1.5 backdrop-blur-sm">
              {club.visibility === 'public' ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
             {renderBadge()}
          </div>
        </CardHeader>
        <CardContent className="p-4 flex-grow">
          <CardTitle className="font-headline text-lg mb-2 truncate">{club.name}</CardTitle>
          <p className="text-sm text-muted-foreground line-clamp-2 h-10">{club.description}</p>
        </CardContent>
        <CardFooter className="p-4 pt-0 mt-auto flex flex-col items-start gap-2 text-sm text-muted-foreground">
            <div className="w-full space-y-2">
                <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    <span>{club.location}</span>
                </div>
                <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <span>{club.memberCount || 0} members</span>
                </div>
                 <div className="flex items-center gap-2">
                    <Rss className="w-4 h-4" />
                    <span>{club.followerCount || 0} followers</span>
                </div>
                <div className="flex items-center gap-2 h-5">
                    <Calendar className="w-4 h-4" />
                    {upcomingEventsCount > 0 ? (
                      <span>{upcomingEventsCount} upcoming event{upcomingEventsCount > 1 ? 's' : ''}</span>
                    ) : (
                      <span>No upcoming events</span>
                    )}
                </div>
            </div>
        </CardFooter>
      </Link>
    </Card>
  );
}
