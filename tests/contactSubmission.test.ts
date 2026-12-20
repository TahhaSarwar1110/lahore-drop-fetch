import { describe, expect, test } from 'bun:test';
import { receiveContact, type ContactRecord, type ContactDependencies } from '../supabase/functions/submit-contact/service';
import { sendContactSubmission } from '../src/lib/contactSubmission';

const input = { id: 'dbe08e7b-0c28-49aa-ae6c-7082b0b8b8e8', name: 'Test visitor', phone: '03013267622', email: 'visitor@example.com', message: 'Please help me with my shopping request.' };
function fixture() {
  let row: ContactRecord | undefined;
  let sends = 0;
  const deps: ContactDependencies = {
    save: async value => row ??= { ...value, email_status: 'pending' },
    notify: async () => { sends++; return { sent: true }; },
    setEmailStatus: async (_, status) => { row!.email_status = status; },
  };
  return { deps, row: () => row, sends: () => sends };
}
describe('Contact message confirmation', () => {
  test('success is returned only after the message is saved', async () => {
    const f = fixture();
    expect(await receiveContact(input, f.deps)).toEqual({ saved: true, emailSent: true });
    expect(f.row()?.message).toBe(input.message);
  });
  test('a save failure never sends an email or reports success', async () => {
    const f = fixture(); f.deps.save = async () => { throw new Error('offline'); };
    await expect(receiveContact(input, f.deps)).rejects.toThrow('offline');
    expect(f.sends()).toBe(0);
  });
  test('an email failure preserves the saved message and reports it honestly', async () => {
    const f = fixture(); f.deps.notify = async () => { throw new Error('send failed'); };
    expect(await receiveContact(input, f.deps)).toEqual({ saved: true, emailSent: false });
    expect(f.row()?.message).toBe(input.message);
    expect(f.row()?.email_status).toBe('failed');
  });
  test('retrying an accepted message does not send or create it again', async () => {
    const f = fixture(); await receiveContact(input, f.deps); await receiveContact(input, f.deps);
    expect(f.sends()).toBe(1);
  });
  test('reusing an ID with different text cannot replace an existing message', async () => {
    const f = fixture(); await receiveContact(input, f.deps);
    await expect(receiveContact({ ...input, message: 'different message' }, f.deps)).rejects.toThrow('Submission ID');
    expect(f.row()?.message).toBe(input.message);
  });
  test('suppressed recipients are not retried', async () => {
    const f = fixture(); let attempts = 0;
    f.deps.notify = async () => { attempts++; return { sent: false }; };
    await receiveContact(input, f.deps); await receiveContact(input, f.deps);
    expect(attempts).toBe(1); expect(f.row()?.email_status).toBe('suppressed');
  });
  test('client rejects HTTP failures and unconfirmed results', async () => {
    for (const response of [new Response('{}', { status: 503 }), new Response('{"saved":false}', { status: 200 })]) {
      await expect(sendContactSubmission(input, (async () => response) as typeof fetch)).rejects.toThrow('could not be confirmed');
    }
  });
  test('client accepts confirmed persistence even when the email is not sent', async () => {
    expect(await sendContactSubmission(input, (async () => new Response('{"saved":true,"emailSent":false}')) as typeof fetch)).toEqual({ emailSent: false });
  });
});
