
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, notFound, useParams } from 'next/navigation';
import type { Club, ClubEvent, PodcastEpisode } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ArrowLeft, X, Trash2, Pencil, CalendarIcon, Loader2, Search } from 'lucide-react';
import { format } from 'date-fns';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { doc, collection, query, where } from 'firebase/firestore';


export default function EditEventPage() {
  const params = useParams();
  const eventId = params.eventId as string;
  
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useUser();
  const firestore = useFirestore();

  const eventRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'events', eventId);
  }, [firestore, eventId]);

  const { data: event, isLoading: isLoadingEvent, error: eventError } = useDoc<ClubEvent>(eventRef);
  
  const [formData, setFormData] = useState<Partial<ClubEvent>>({});
  const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  
  const ownedClubsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'clubs'), where('ownerId', '==', user.uid));
  }, [firestore, user]);

  const { data: ownedClubs } = useCollection<Club>(ownedClubsQuery);

  useEffect(() => {
    if (event) {
      setFormData({
        ...event,
        date: event.date ? new Date(event.date.seconds * 1000) : new Date(),
      });
      const episode: Omit<PodcastEpisode, 'trackId'> = {
          podcastName: event.podcastTitle,
          episodeTitle: event.podcastEpisodeTitle,
          artworkUrl: event.podcastArtworkUrl,
      };
      // We don't have trackId here, but it's ok for display
      setSelectedEpisode(episode as PodcastEpisode);
      setSearchQuery(`${event.podcastTitle} - ${event.podcastEpisodeTitle}`);
    }
  }, [event]);

  const handleSearch = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    try {
      const results = await searchPodcastEpisodes({ query: searchQuery });
      setSearchResults(results);
    } catch (error) {
      console.error('Failed to search for podcasts:', error);
      toast({ variant: 'destructive', title: 'Search Failed' });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectEpisode = (episode: PodcastEpisode) => {
    setSelectedEpisode(episode);
    setSearchResults([]);
    setSearchQuery(`${episode.podcastName} - ${episode.episodeTitle}`);
    setFormData(prev => ({
        ...prev,
        podcastTitle: episode.podcastName,
        podcastEpisodeTitle: episode.episodeTitle,
        podcastArtworkUrl: episode.artworkUrl,
    }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleDateChange = (date: Date | undefined) => {
      if (!date) return;
      const currentTime = formData.date ? new Date(formData.date) : new Date();
      const newDate = new Date(date);
      newDate.setHours(currentTime.getHours(), currentTime.getMinutes());
      setFormData(prev => ({...prev, date: newDate }));
  }

  const handleTimeChange = (time: string) => {
      const [hours, minutes] = time.split(':').map(Number);
      const newDate = formData.date ? new Date(formData.date) : new Date();
      newDate.setHours(hours, minutes);
      setFormData(prev => ({...prev, date: newDate }));
  }

  const handleCancelEdit = () => {
    if (event) {
      setFormData({
        ...event,
        date: event.date ? new Date(event.date.seconds * 1000) : new Date(),
      });
      const episode: Omit<PodcastEpisode, 'trackId'> = {
          podcastName: event.podcastTitle,
          episodeTitle: event.podcastEpisodeTitle,
          artworkUrl: event.podcastArtworkUrl,
      };
      setSelectedEpisode(episode as PodcastEpisode);
      setSearchQuery(`${event.podcastTitle} - ${event.podcastEpisodeTitle}`);
      setSearchResults([]);
    }
    setIsEditing(false);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!event || !selectedEpisode || !eventRef) return;

    const updatedData = {
      ...formData,
      clubName: ownedClubs?.find(c => c.id === formData.clubId)?.name || event.clubName,
      podcastTitle: selectedEpisode.podcastName,
      podcastEpisodeTitle: selectedEpisode.episodeTitle,
      podcastArtworkUrl: selectedEpisode.artworkUrl,
    };
    // remove id from updatedData
    const { id, ...updatePayload } = updatedData;
    
    updateDocumentNonBlocking(eventRef, updatePayload);
    toast({ title: "Event Updated", description: `${updatedData.title} has been saved.` });
    setIsEditing(false);
  };
  
  const handleDelete = () => {
      if (!event || !eventRef) return;
      deleteDocumentNonBlocking(eventRef);
      toast({ variant: 'destructive', title: 'Event Cancelled', description: `${event.title} has been removed.` });
      router.push('/admin/events');
  }

  if (isLoadingEvent) {
    return (
         <SidebarProvider>
            <AppSidebar />
            <SidebarInset><AppHeader /><main className="p-8">Loading...</main></SidebarInset>
        </SidebarProvider>
    );
  }

  if (!event || eventError) {
    notFound();
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
          <div className="flex items-center gap-4">
            <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href="/admin/events">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Events</span>
              </Link>
            </Button>
            <h1 className="text-3xl font-headline font-bold text-foreground truncate">
              {isEditing ? 'Edit Event' : event.title}
            </h1>
          </div>

          <form onSubmit={handleSubmit}>
            <Card>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle>Event Details</CardTitle>
                  <CardDescription>View or edit the details for this event.</CardDescription>
                </div>
                {!isEditing && (
                    <Button variant="outline" size="icon" onClick={() => setIsEditing(true)}>
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Edit Event</span>
                    </Button>
                )}
              </CardHeader>
              <CardContent>
                <fieldset disabled={!isEditing} className="space-y-6">
                    <div className="grid gap-2">
                        <Label htmlFor="club">Club</Label>
                        <Select onValueChange={(val) => setFormData(p => ({...p, clubId: val}))} value={formData.clubId} required>
                        <SelectTrigger id="club"><SelectValue /></SelectTrigger>
                        <SelectContent>{ownedClubs?.map(club => <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="title">Event Title</Label>
                        <Input id="title" name="title" value={formData.title || ''} onChange={handleInputChange} required />
                    </div>

                     <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="date">Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                <Button variant={"outline"} className={cn("justify-start text-left font-normal", !formData.date && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {formData.date ? format(formData.date, "PPP") : <span>Pick a date</span>}
                                </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={formData.date ? new Date(formData.date) : undefined} onSelect={handleDateChange} initialFocus /></PopoverContent>
                            </Popover>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="time">Time</Label>
                            <Input id="time" name="time" type="time" value={formData.date ? format(new Date(formData.date), 'HH:mm') : ''} onChange={e => handleTimeChange(e.target.value)} required />
                        </div>
                    </div>
                    
                    <div className="grid gap-2">
                        <Label htmlFor="location">Location (Optional)</Label>
                        <Input id="location" name="location" value={formData.location || ''} onChange={handleInputChange} />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="podcast-search">Attached Podcast Episode</Label>
                        {isEditing ? (
                            <>
                                <div className="flex gap-2">
                                    <Input id="podcast-search" placeholder="Search for a new episode..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearch(); } }}/>
                                    <Button type="button" onClick={handleSearch} disabled={isSearching || !searchQuery}>
                                        {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                    </Button>
                                </div>
                                {searchResults.length > 0 && (
                                <ScrollArea className="h-48 border rounded-md"><div className="p-2 space-y-1">
                                    {searchResults.map((episode) => (
                                        <div key={episode.trackId} className="flex items-center gap-4 p-2 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelectEpisode(episode)}>
                                            <Image src={episode.artworkUrl} alt={episode.podcastName} width={40} height={40} className="rounded-md bg-muted" />
                                            <div><p className="font-semibold text-sm line-clamp-1">{episode.episodeTitle}</p><p className="text-xs text-muted-foreground">{episode.podcastName}</p></div>
                                        </div>
                                    ))}
                                </div></ScrollArea>
                                )}
                            </>
                        ) : null}

                        {selectedEpisode && (
                            <div className="p-3 rounded-md bg-muted/50 border flex items-center gap-4">
                                  <Image src={selectedEpisode.artworkUrl} alt={selectedEpisode.podcastName} width={50} height={50} className="rounded-lg" />
                                  <div><p className="font-semibold">{selectedEpisode.episodeTitle}</p><p className="text-sm text-muted-foreground">{selectedEpisode.podcastName}</p></div>
                            </div>
                        )}
                    </div>
                    
                    <div className="grid gap-2">
                        <Label htmlFor="details">Event Details</Label>
                        <Textarea id="details" name="details" value={formData.details || ''} onChange={handleInputChange} rows={isEditing ? 8 : 5} />
                    </div>
                </fieldset>
              </CardContent>
              {isEditing && (
                <CardFooter className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={handleCancelEdit}>Cancel</Button>
                    <Button type="submit">Save Changes</Button>
                </CardFooter>
              )}
            </Card>
          </form>

          <Card className="border-destructive">
            <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>Cancelling an event is a permanent action.</CardDescription>
            </CardHeader>
            <CardContent>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive"><Trash2 className="mr-2 h-4 w-4" />Cancel Event</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>This action cannot be undone. This will permanently cancel the event <span className="font-bold">{event.title}</span>.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Go back</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete}>Yes, cancel event</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardContent>
          </Card>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
