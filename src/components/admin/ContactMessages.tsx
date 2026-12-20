import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const PAGE_SIZE = 20;
export function ContactMessages() {
  const [page, setPage] = useState(0);
  const messages = useQuery({
    queryKey: ['admin-contact-messages', page],
    queryFn: async () => {
      const { data, error, count } = await supabase.from('contact_submissions')
        .select('id,name,phone,email,message,email_status,created_at', { count: 'exact' })
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      if (error) throw error;
      return { rows: data, total: count ?? 0 };
    },
  });
  return <section className="space-y-4">
    <div className="flex flex-wrap justify-between gap-3">
      <div><h2 className="text-xl font-semibold">Contact Messages</h2><p className="text-muted-foreground">Newest first. Messages remain here even if an email alert fails.</p></div>
      <Button variant="outline" onClick={() => messages.refetch()} loading={messages.isFetching}>Refresh Messages</Button>
    </div>
    {messages.isPending ? <p role="status">Loading contact messages…</p> : messages.isError ?
      <p role="alert">Unable to load contact messages. Please refresh and try again.</p> : <>
      <Table paginate={false}>
        <TableHeader><TableRow><TableHead>Received</TableHead><TableHead>Contact details</TableHead><TableHead>Message</TableHead><TableHead>Email alert</TableHead></TableRow></TableHeader>
        <TableBody>{messages.data.rows.length ? messages.data.rows.map(row => <TableRow key={row.id}>
          <TableCell className="whitespace-nowrap">{new Date(row.created_at).toLocaleString()}</TableCell>
          <TableCell><p className="font-medium">{row.name}</p><p>{row.phone}</p><p className="break-all">{row.email}</p></TableCell>
          <TableCell className="min-w-64 max-w-xl whitespace-pre-wrap break-words">{row.message}</TableCell>
          <TableCell>{row.email_status === 'sent' ? 'Accepted for sending' : row.email_status === 'failed' ? 'Failed — message saved' : row.email_status === 'suppressed' ? 'Blocked — message saved' : 'Pending'}</TableCell>
        </TableRow>) : <TableRow><TableCell colSpan={4}>No contact messages yet.</TableCell></TableRow>}</TableBody>
      </Table>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Page {page + 1} · {messages.data.total} messages</p>
        <div className="flex gap-2"><Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous Messages</Button><Button variant="outline" disabled={(page + 1) * PAGE_SIZE >= messages.data.total} onClick={() => setPage(page + 1)}>Next Messages</Button></div>
      </div>
    </>}
  </section>;
}
