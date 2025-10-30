
import type { Club } from '@/lib/types';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Users, Calendar, MapPin, Globe, Lock, Crown, User } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { mockCurrentUser } from '@/lib/mock-data';

type ClubCardProps = {
  club: Club;
  userRole?: 'owner' | 'member';
};

export function ClubCard({ club, userRole }: ClubCardProps) {
  return (
    <Link href={`/clubs/${club.id}`} className="group">
      <Card className="h-full overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 flex flex-col">
        <CardHeader className="p-0">
          <div className="relative h-40 w-full">
            <Image
              src={club.imageUrl}
              alt={club.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              data-ai-hint={club.imageHint}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
             <div className="absolute top-2 right-2 bg-background/80 text-foreground rounded-full p-1.5 backdrop-blur-sm">
              {club.visibility === 'public' ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
             {userRole && <Badge variant={userRole === 'owner' ? 'default' : 'secondary'} className="absolute top-2 left-2">
                {userRole === 'owner' ? <Crown className="w-3 h-3 mr-1.5" /> : <User className="w-3 h-3 mr-1.5" />}
                {userRole === 'owner' ? 'Owner' : 'Member'}
            </Badge>}
          </div>
        </CardHeader>
        <CardContent className="p-4 flex-grow">
          <CardTitle className="font-headline text-lg mb-2 truncate">{club.name}</CardTitle>
          <p className="text-sm text-muted-foreground line-clamp-2 h-10">{club.description}</p>
        </CardContent>
        <CardFooter className="p-4 pt-0 flex flex-col items-start gap-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{club.location}</span>
            </div>
            <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>{club.memberCount} members</span>
            </div>
            {club.nextEvent && (
              <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>Next: {format(club.nextEvent.date, 'MMM d')}</span>
              </div>
            )}
        </CardFooter>
      </Card>
    </Link>
  );
}
