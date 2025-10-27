'use client';

import { useState } from 'react';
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
import { PlusCircle } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

export function CreateClubDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // In a real app, you'd handle form submission here.
    // For this UI-only scaffold, we'll just show a success message.
    toast({
      title: "Club Created!",
      description: "Your new podcast club has been successfully created.",
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Club
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="font-headline text-2xl">Create a New Podcast Club</DialogTitle>
            <DialogDescription>
              Fill out the details below to get your new club started.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-6">
            <div className="grid gap-2">
              <Label htmlFor="name">Club Name</Label>
              <Input id="name" placeholder="e.g., The Podcrastinators" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" placeholder="What is your podcast club about?" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="interests">Genres</Label>
              <Input id="interests" placeholder="e.g., true crime, comedy, tech" />
               <p className="text-xs text-muted-foreground">Separate genres with a comma.</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="schedule">Meeting Schedule</Label>
              <Input id="schedule" placeholder="e.g., Weekly on Tuesdays at 7 PM" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create Club</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
