/** Single notice authoring home — migrated from settings.tsx. */

import { useState } from 'react';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { Loader2, Megaphone, Pencil, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { NoticeDialog } from '@/components/notice-dialog';
import { useNotice } from '@/lib/notice-context';
import { InlineNotice, SettingsCard, StatusPill } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

export function NoticesSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { notice, loading, deleteNotice } = useNotice();
  const [showPost, setShowPost] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!access.postNotices) return null;

  const handleDelete = async () => {
    if (!notice || deleting) return;
    setDeleting(true);
    const ok = await deleteNotice(notice.id);
    setDeleting(false);
    if (ok) setMessage('Notice removed successfully.');
  };

  return (
    <SettingsCard
      icon={Megaphone}
      overline="Mess"
      title="Notice board"
      description="Publish a time-limited announcement for everyone in the mess."
      headingId={headingId}
      action={notice ? <StatusPill tone="positive">Active</StatusPill> : <StatusPill>None</StatusPill>}
    >
      <div className="grid gap-3">
        {loading ? (
          <div className="space-y-2 rounded-xl border p-4" aria-busy="true">
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
          </div>
        ) : null}

        {!loading && notice ? (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">Active notice</p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" className="h-7 gap-1.5" onClick={() => setShowEdit(true)}><Pencil className="h-3 w-3" />Edit</Button>
                <Button type="button" variant="outline" size="sm" className="h-7 gap-1.5 text-destructive" onClick={() => void handleDelete()} disabled={deleting}>
                  {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}Remove
                </Button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{notice.content}</p>
            <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">Expires {formatDistanceToNow(parseISO(notice.expiresAt), { addSuffix: true })} ({format(parseISO(notice.expiresAt), 'dd MMM yyyy, hh:mm a')})</p>
          </div>
        ) : null}

        {!loading ? (
          <Button type="button" className="w-full gap-2 sm:w-auto" onClick={() => setShowPost(true)}>
            <Megaphone className="h-4 w-4" />{notice ? 'Post a new notice (replaces active)' : 'Post a notice'}
          </Button>
        ) : null}
        {message ? <InlineNotice tone="success">{message}</InlineNotice> : null}
      </div>

      {showPost ? <NoticeDialog mode="post" open={showPost} onOpenChange={setShowPost} /> : null}
      {showEdit ? <NoticeDialog mode="edit" open={showEdit} onOpenChange={setShowEdit} /> : null}
    </SettingsCard>
  );
}
