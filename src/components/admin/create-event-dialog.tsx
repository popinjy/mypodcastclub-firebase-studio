
'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar as CalendarIcon, Loader2, PlusCircle, Search, X } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import type { Club, PodcastEpisode } from '@/lib/types';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Calendar } from '../ui/calendar';
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';

export function CreateEventDialog({ ownedClubs }: { ownedClubs: Club[] }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useUser();
  const router = useRouter();
  const firestore = useFirestore();

  const [selectedClubId, setSelectedClubId] = useState('');
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [time, setTime] = useState('');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
  const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);

  const resetForm = () => {
    formRef.current?.reset();
    setSelectedClubId('');
    setDate(undefined);
    setTime('');
    setSelectedEpisode(null);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleSearch = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    try {
      const results = await searchPodcastEpisodes({ query: searchQuery });
      setSearchResults(results);
    } catch (error) {
      console.error('Failed to search for podcasts:', error);
      toast({
        variant: 'destructive',
        title: 'Search Failed',
        description: 'Could not fetch podcast search results.',
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectEpisode = (episode: PodcastEpisode) => {
    setSelectedEpisode(episode);
    setSearchResults([]);
    setSearchQuery('');
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user || !firestore) {
      toast({ title: "Please Log In", description: "You must be logged in to create an event." });
      router.push('/login');
      return;
    }
    
    const formData = new FormData(event.currentTarget);
    const title = formData.get('title') as string;
    const location = formData.get('location') as string;
    const details = formData.get('details') as string;
    
    if (!selectedClubId || !title || !date || !time || !location) {
        toast({ variant: 'destructive', title: 'Missing Information', description: 'Please fill out all required fields.' });
        return;
    }
    
    const selectedClub = ownedClubs.find(c => c.id === selectedClubId);

    const newEventData = {
      clubId: selectedClubId,
      clubName: selectedClub?.name,
      title,
      date,
      time,
      location,
      details,
      podcast: selectedEpisode,
    };
    
    const eventsCollection = collection(firestore, 'events');
    addDocumentNonBlocking(eventsCollection, newEventData);

    toast({
      title: "Event Created!",
      description: `"${title}" has been scheduled.`,
    });
    setOpen(false);
    resetForm();
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      resetForm();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Event
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl grid-rows-[auto_1fr_auto] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">Create New Event</DialogTitle>
          <DialogDescription>
            Fill out the details for your new club event.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="pr-6 -mr-6">
          <form ref={formRef} onSubmit={handleSubmit} id="create-event-form" className="grid gap-4 py-4">
            <div className="grid gap-2">
                <Label htmlFor="club">Club</Label>
                <Select name="clubId" value={selectedClubId} onValueChange={setSelectedClubId} required>
                    <SelectTrigger>
                        <SelectValue placeholder="Select a club..." />
                    </SelectTrigger>
                    <SelectContent>
                        {ownedClubs.map(club => (
                            <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="title">Event Title</Label>
              <Input id="title" name="title" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="date">Date</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            className={cn(
                            "w-full justify-start text-left font-normal",
                            !date && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {date ? format(date, "PPP") : <span>Pick a date</span>}
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={date}
                                onSelect={setDate}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                </div>
                 <div className="grid gap-2">
                    <Label htmlFor="time">Time</Label>
                    <Input id="time" name="time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
                </div>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="location">Location or Link</Label>
                <Input id="location" name="location" placeholder="e.g., Zoom link or physical address" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="details">Details</Label>
              <Textarea id="details" name="details" placeholder="Add some details about the event..." />
            </div>

            <div className="space-y-2">
                <Label htmlFor="podcast-search">Featured Podcast (Optional)</Label>
                {selectedEpisode ? (
                    <div className="relative p-2 rounded-md bg-muted border flex items-center gap-4">
                        <Image src={selectedEpisode.artworkUrl} alt={selectedEpisode.podcastName} width={40} height={40} className="rounded-md" />
                        <div>
                            <p className="font-semibold text-sm line-clamp-1">{selectedEpisode.episodeTitle}</p>
                            <p className="text-xs text-muted-foreground">{selectedEpisode.podcastName}</p>
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => setSelectedEpisode(null)}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                ) : (
                    <>
                    <div className="flex gap-2">
                        <Input
                            id="podcast-search"
                            placeholder="Search by podcast or episode title..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                        />
                        <Button type="button" onClick={handleSearch} disabled={isSearching || !searchQuery}>
                            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        </Button>
                    </div>
                    {searchResults.length > 0 && (
                        <ScrollArea className="h-40 border rounded-md">
                            <div className="p-2 space-y-1">
                                {searchResults.map((episode) => (
                                    <div key={episode.trackId} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelectEpisode(episode)}>
                                        <Image src={episode.artworkUrl} alt={episode.podcastName} width={32} height={32} className="rounded-md bg-muted" />
                                        <div>
                                            <p className="font-semibold text-xs line-clamp-1">{episode.episodeTitle}</p>
                                            <p className="text-xs text-muted-foreground">{episode.podcastName}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    )}
                    </>
                )}
            </div>
          </form>
        </ScrollArea>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="create-event-form">Create Event</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
