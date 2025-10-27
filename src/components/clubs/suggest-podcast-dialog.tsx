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
import { Lightbulb } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

export function SuggestPodcastDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    toast({
      title: "Suggestion Submitted!",
      description: "Thanks for your podcast suggestion. The club admin will review it.",
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <Lightbulb className="mr-2 h-4 w-4" />
          Suggest Podcast
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="font-headline text-2xl">Suggest a Podcast</DialogTitle>
            <DialogDescription>
              Found a great podcast or episode? Share it with the club!
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-6">
            <div className="grid gap-2">
              <Label htmlFor="podcast-name">Podcast Name</Label>
              <Input id="podcast-name" placeholder="e.g., The Daily" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="episode-name">Episode Title (Optional)</Label>
              <Input id="episode-name" placeholder="e.g., The State of the Presidential Race" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="reason">Reason for Suggestion</Label>
              <Textarea id="reason" placeholder="Why should we listen to this?" required />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Submit Suggestion</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
