
'use client';

import { useState, useRef } from 'react';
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
import { PlusCircle, Calendar as CalendarIcon, Loader2, Search, X, MapPin, Link } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import type { Club, ClubEvent, PodcastEpisode } from '@/lib/types';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';

export function CreateEventDialog({ club }: { club: Club }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();

  const [date, setDate] = useState<Date>();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
  const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const resetForm = () => {
    formRef.current?.reset();
    setDate(undefined);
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

    if (!firestore) return;

    const formData = new FormData(event.currentTarget);
    const title = formData.get('title') as string;
    const time = formData.get('time') as string;
    const location = formData.get('location') as string;
    const virtualLink = formData.get('virtualLink') as string;
    const details = formData.get('details') as string;

    if (!title || !date || !time || !details) {
      toast({ variant: 'destructive', title: 'Please fill out all required fields.' });
      return;
    }

    const newEvent: Omit<ClubEvent, 'id'> = {
      clubId: club.id,
      clubName: club.name,
      title,
      date,
      time,
      location: location || '',
      virtualLink: virtualLink || '',
      details,
      podcastTitle: selectedEpisode?.podcastName,
      podcastEpisodeTitle: selectedEpisode?.episodeTitle,
      podcastArtworkUrl: selectedEpisode?.artworkUrl,
    };

    addDocumentNonBlocking(collection(firestore, 'events'), newEvent);
    
    toast({
      title: "Event Created!",
      description: `${title} has been scheduled.`,
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        setOpen(isOpen);
        if (!isOpen) resetForm();
    }}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create New Event
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl grid-rows-[auto_1fr_auto] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">New Event for {club.name}</DialogTitle>
          <DialogDescription>Fill out the details for your new event.</DialogDescription>
        </DialogHeader>
        <ScrollArea className="pr-6 -mr-6">
          <form ref={formRef} onSubmit={handleSubmit} id="create-event-form" className="py-4 space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Event Title</Label>
              <Input id="title" name="title" required />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="date">Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? format(date, 'PPP') : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 z-[100]">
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
                <Input id="time" name="time" type="time" required />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="grid gap-2">
                <Label htmlFor="location">Location (Optional)</Label>
                <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="location" name="location" placeholder="e.g., Central Park" className="pl-9" />
                </div>
                </div>
                <div className="grid gap-2">
                <Label htmlFor="virtualLink">Virtual Link (Optional)</Label>
                 <div className="relative">
                    <Link className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="virtualLink" name="virtualLink" placeholder="e.g., Zoom or Discord link" className="pl-9" />
                </div>
                </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="details">Details</Label>
              <Textarea id="details" name="details" placeholder="Describe the event..." required />
            </div>
             <div className="space-y-2">
                <Label htmlFor="podcast-search">Featured Podcast (Optional)</Label>
                {!selectedEpisode ? (
                    <>
                    <div className="flex gap-2">
                        <Input
                        id="podcast-search"
                        placeholder="Search for an episode..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                        />
                        <Button type="button" onClick={handleSearch} disabled={isSearching || !searchQuery} size="icon">
                            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        </Button>
                    </div>
                     {searchResults.length > 0 && (
                        <ScrollArea className="h-40 border rounded-md">
                            <div className="p-2 space-y-1">
                                {searchResults.map((episode) => (
                                <div key={episode.trackId} className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelectEpisode(episode)}>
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
                ) : (
                    <div className="relative p-2 rounded-md bg-muted border flex items-center gap-4">
                        <Image src={selectedEpisode.artworkUrl} alt={selectedEpisode.podcastName} width={40} height={40} className="rounded-lg" />
                        <div>
                        <p className="font-semibold">{selectedEpisode.episodeTitle}</p>
                        <p className="text-sm text-muted-foreground">{selectedEpisode.podcastName}</p>
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7" onClick={() => setSelectedEpisode(null)}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                )}
            </div>
          </form>
        </ScrollArea>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button type="submit" form="create-event-form">Create Event</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
