import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.25.76';
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts';
import { receiveContact, type ContactRecord } from './service.ts';

const schema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(10).max(20).regex(/^[+\d\s()-]+$/),
  email: z.string().trim().email().max(255),
  message: z.string().trim().min(10).max(1000),
}).strict();
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

// Public form: anonymous callers can submit validated messages, never read them
// or select an email recipient. No authentication or private data is returned.
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  let body: unknown;
  try { body = await req.json(); } catch { return reply({ error: 'Invalid request' }, 400); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return reply({ error: 'Please check your contact details and message.' }, 400);
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const result = await receiveContact(parsed.data, {
      save: async input => {
        const { data, error } = await db.from('contact_submissions').insert(input).select().single();
        if (!error) return data as ContactRecord;
        if (error.code !== '23505') throw new Error('Unable to save your message. Please try again.');
        const existing = await db.from('contact_submissions').select().eq('id', input.id).single();
        if (existing.error) throw new Error('Unable to save your message. Please try again.');
        return existing.data as ContactRecord;
      },
      notify: record => sendTemplateEmail('contact-support', 'contact@tabedaar.com', {
        templateData: { name: record.name, phone: record.phone, email: record.email, message: record.message },
        replyTo: record.email,
        idempotencyKey: `contact-support-${record.id}`,
      }),
      setEmailStatus: async (id, email_status) => {
        const { error } = await db.from('contact_submissions').update({ email_status }).eq('id', id);
        if (error) throw new Error('Email status could not be saved');
      },
    });
    return reply(result);
  } catch {
    // Do not log visitors' contact details or return database internals.
    return reply({ error: 'Unable to save your message. Please try again or contact us on WhatsApp.' }, 503);
  }
});
