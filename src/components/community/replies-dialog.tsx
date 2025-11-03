'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ReplySection } from './reply-section';
import type { CommunityPost } from '@/lib/types';

interface RepliesDialogProps {
  post: CommunityPost;
  children: React.ReactNode;
}

export function RepliesDialog({ post, children }: RepliesDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-xl grid-rows-[auto_1fr_auto] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Replies for "{post.topic}"</DialogTitle>
        </DialogHeader>
        <div className="flex-1 flex flex-col min-h-0">
          <ScrollArea className="flex-1 -mx-6 px-6">
            <ReplySection postId={post.id} />
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
