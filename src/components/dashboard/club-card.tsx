
'use client';

import type { Club } from '@/lib/types';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Users, Calendar, MapPin, Globe, Lock, User, Share2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

type ClubCardProps = {
  club: Club;
  userRole?: 'owner' | 'member';
};

export function ClubCard({ club, userRole }: ClubCardProps) {
  const { toast } = useToast();
  const detailsUrl = userRole ? `/my-clubs/${club.id}` : `/clubs/${club.id}`;
  const absoluteClubUrl = `${window.location.origin}/clubs/${club.id}`;

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating to the club page
    e.stopPropagation(); // Stop event bubbling

    if (navigator.share) {
      try {
        await navigator.share({
          title: club.name,
          text: `Check out the "${club.name}" podcast club!`,
          url: absoluteClubUrl,
        });
      } catch (error) {
        console.error('Error sharing:', error);
        // Don't show a toast if the user cancels the share dialog
        if ((error as DOMException).name !== 'AbortError') {
          toast({ variant: 'destructive', title: 'Could not share', description: 'An unexpected error occurred.' });
        }
      }
    } else {
      // Fallback for browsers that do not support the Web Share API
      try {
        await navigator.clipboard.writeText(absoluteClubUrl);
        toast({ title: 'Link Copied!', description: 'Club link copied to your clipboard.' });
      } catch (err) {
        console.error('Failed to copy: ', err);
        toast({ variant: 'destructive', title: 'Failed to copy link.' });
      }
    }
  };
  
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
             {userRole && <Badge variant={userRole === 'owner' ? 'default' : 'secondary'} className="absolute top-2 left-2">
                {userRole === 'member' && <User className="w-3 h-3 mr-1.5" />}
                {userRole === 'owner' ? 'Owner' : 'Member'}
            </Badge>}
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
                <div className="flex items-center gap-2 h-5">
                    <Calendar className="w-4 h-4" />
                    <span>No upcoming events</span>
                </div>
            </div>
        </CardFooter>
      </Link>
      <div className="px-4 pb-4">
        <Button variant="outline" className="w-full" onClick={handleShare}>
            <Share2 className="mr-2 h-4 w-4" />
            Share Club
        </Button>
      </div>
    </Card>
  );
}
