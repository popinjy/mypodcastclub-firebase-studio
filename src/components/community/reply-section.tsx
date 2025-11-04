
'use client';

import { useState } from 'react';
import type { CommunityReply, PodcastEpisode } from '@/lib/types';
import { useFirestore, useCollection, useMemoFirebase, useUser, addDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, doc, serverTimestamp, increment } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Podcast, Send, Trash2, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Image from 'next/image';
import { SearchPodcastDialog } from './search-podcast-dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import Link from 'next/link';

function ReplyCard({ reply, postId }: { reply: CommunityReply, postId: string }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const isAuthor = user && user.uid === reply.authorId;

  const handleDeleteReply = () => {
    if (!isAuthor || !firestore) return;

    const postRef = doc(firestore, 'communityPosts', postId);
    const replyRef = doc(firestore, 'communityPosts', postId, 'replies', reply.id);

    deleteDocumentNonBlocking(replyRef);
    updateDocumentNonBlocking(postRef, { replyCount: increment(-1) });

    toast({
        title: "Reply Deleted",
        description: "Your reply has been removed.",
    });
  }

  return (
    <div className="flex items-start gap-3">
      <Avatar className="h-9 w-9 border">
        <AvatarImage src={reply.author.avatarUrl} />
        <AvatarFallback>{reply.author.name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-sm">{reply.author.name}</span>
            <span className="text-xs text-muted-foreground">
                {reply.timestamp ? formatDistanceToNow(reply.timestamp.toDate(), { addSuffix: true }) : 'Just now'}
            </span>
          </div>
           {isAuthor && (
              <AlertDialog>
                  <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                      </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                      <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete your reply.
                          </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDeleteReply}>Delete Reply</AlertDialogAction>
                      </AlertDialogFooter>
                  </AlertDialogContent>
              </AlertDialog>
          )}
        </div>
        <div className="space-y-2 mt-1">
            <p className="text-sm">{reply.comment}</p>
            {reply.podcast && reply.podcast.trackId ? (
              <Link href={`/podcasts/${reply.podcast.trackId}`} className="block max-w-sm">
                <div className="flex items-center gap-3 p-2 rounded-md border bg-muted/50 hover:bg-muted transition-colors">
                    {reply.podcast.artworkUrl && <Image src={reply.podcast.artworkUrl} alt={reply.podcast.podcastName || 'artwork'} width={40} height={40} className="rounded" />}
                    <div>
                    <p className="font-semibold text-xs line-clamp-1">{reply.podcast.episodeTitle}</p>
                    <p className="text-xs text-muted-foreground">{reply.podcast.podcastName}</p>
                    </div>
                </div>
              </Link>
            ) : reply.podcast ? (
                 <div className="flex items-center gap-3 p-2 rounded-md border bg-muted/50 max-w-sm">
                    {reply.podcast.artworkUrl && <Image src={reply.podcast.artworkUrl} alt={reply.podcast.podcastName || 'artwork'} width={40} height={40} className="rounded" />}
                    <div>
                    <p className="font-semibold text-xs line-clamp-1">{reply.podcast.episodeTitle}</p>
                    <p className="text-xs text-muted-foreground">{reply.podcast.podcastName}</p>
                    </div>
                </div>
            ) : null}
        </div>
      </div>
    </div>
  );
}

export function ReplyList({ postId }: { postId: string }) {
    const firestore = useFirestore();

    const repliesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'communityPosts', postId, 'replies'), orderBy('timestamp', 'asc'));
    }, [firestore, postId]);

    const { data: replies, isLoading } = useCollection<CommunityReply>(repliesQuery);

    if (isLoading) {
        return <div className="flex justify-center items-center h-24"><Loader2 className="h-6 w-6 animate-spin" /></div>
    }

    if (!replies || replies.length === 0) {
        return <p className="text-center text-muted-foreground py-8">No replies yet. Be the first!</p>
    }

    return (
        <div className="space-y-6 py-4">
            {replies.map(reply => (
                <ReplyCard key={reply.id} reply={reply} postId={postId} />
            ))}
        </div>
    );
}


export function ReplyForm({ postId }: { postId: string }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [comment, setComment] = useState('');
  const [attachedPodcast, setAttachedPodcast] = useState<PodcastEpisode | null>(null);
  
  if (!user) {
    return null; // Don't show form if not logged in
  }

  const handleAddReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore) {
      toast({ title: 'Please log in to reply.', variant: 'destructive' });
      return;
    }
    if (!comment.trim()) {
      toast({ title: 'Reply cannot be empty.', variant: 'destructive' });
      return;
    }

    const postRef = doc(firestore, 'communityPosts', postId);
    const repliesCollection = collection(firestore, 'communityPosts', postId, 'replies');
    
    const authorName = user.displayName || user.email || 'Anonymous';

    const newReply: Omit<CommunityReply, 'id'> = {
      authorId: user.uid,
      author: {
        name: authorName,
        avatarUrl: user.photoURL || '',
      },
      comment,
      timestamp: serverTimestamp(),
    };

    if (attachedPodcast) {
      newReply.podcast = {
        trackId: attachedPodcast.trackId,
        podcastName: attachedPodcast.podcastName,
        episodeTitle: attachedPodcast.episodeTitle,
        artworkUrl: attachedPodcast.artworkUrl,
      };
    }

    addDocumentNonBlocking(repliesCollection, newReply);
    updateDocumentNonBlocking(postRef, { replyCount: increment(1) });

    setComment('');
    setAttachedPodcast(null);
  };

  return (
    <form onSubmit={handleAddReply} className="flex items-start gap-3 w-full">
      <Avatar className="h-9 w-9 border">
        <AvatarImage src={user.photoURL || undefined} />
        <AvatarFallback>{user.displayName?.charAt(0) || user.email?.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="flex-1 space-y-2">
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Write a reply..."
          rows={2}
        />
        {attachedPodcast && (
          <div className="relative flex items-center gap-3 p-2 rounded-md border bg-muted/50 max-w-sm">
            {attachedPodcast.artworkUrl && <Image src={attachedPodcast.artworkUrl} alt={attachedPodcast.podcastName || 'artwork'} width={32} height={32} className="rounded" />}
            <div>
                <p className="font-semibold text-xs line-clamp-1">{attachedPodcast.episodeTitle}</p>
                <p className="text-xs text-muted-foreground">{attachedPodcast.podcastName}</p>
            </div>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-1 right-1 h-6 w-6"
                onClick={() => setAttachedPodcast(null)}
            >
                <X className="h-4 w-4" />
            </Button>
          </div>
        )}
        <div className="flex justify-between items-center">
          <SearchPodcastDialog onSelectPodcast={setAttachedPodcast}>
            <Button type="button" variant="ghost" size="sm">
                <Podcast className="mr-2 h-4 w-4" />
                Attach Podcast
            </Button>
          </SearchPodcastDialog>
          <Button type="submit" size="sm" disabled={!comment.trim()}>
            <Send className="mr-2 h-4 w-4" />
            Reply
          </Button>
        </div>
      </div>
    </form>
  );
}
