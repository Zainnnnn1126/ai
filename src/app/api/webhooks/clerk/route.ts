import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
  
  if (!WEBHOOK_SECRET) {
    console.error('Missing CLERK_WEBHOOK_SECRET');
    return new Response('Missing webhook secret', { status: 500 });
  }

  try {
    const headerPayload = await headers();
    const svix_id = headerPayload.get('svix-id');
    const svix_timestamp = headerPayload.get('svix-timestamp');
    const svix_signature = headerPayload.get('svix-signature');

    if (!svix_id || !svix_timestamp || !svix_signature) {
      return new Response('Missing webhook headers', { status: 400 });
    }

    const body = await req.text();
    const wh = new Webhook(WEBHOOK_SECRET);
    
    let evt: any;
    try {
      evt = wh.verify(body, {
        'svix-id': svix_id,
        'svix-timestamp': svix_timestamp,
        'svix-signature': svix_signature,
      });
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return new Response('Invalid signature', { status: 400 });
    }

    // Handle user.created event
    if (evt.type === 'user.created') {
      const { id, first_name, last_name, email_addresses, phone_numbers } = evt.data;

      const fullName = `${first_name || ''} ${last_name || ''}`.trim() || 'User';
      const email = email_addresses?.[0]?.email_address || null;
      const phone = phone_numbers?.[0]?.phone_number || null;

      try {
        // Check if user already exists
        const existing = await db
          .select()
          .from(users)
          .where(eq(users.id, id));

        if (existing.length === 0) {
          // Create new user
          await db.insert(users).values({
            id,
            name: fullName,
            email,
            phone,
            role: 'VENDOR_CLERK', // Default role for new signups
            accessLevel: 'FULL',
            passkeyEnabled: false,
            createdAt: new Date(),
          });

          console.log(`✓ User created: ${id} (${fullName})`);
        }
      } catch (dbError) {
        console.error('Database error creating user:', dbError);
        return new Response('Database error', { status: 500 });
      }
    }

    // Handle user.updated event
    if (evt.type === 'user.updated') {
      const { id, first_name, last_name, email_addresses, phone_numbers } = evt.data;

      const fullName = `${first_name || ''} ${last_name || ''}`.trim() || 'User';
      const email = email_addresses?.[0]?.email_address || null;
      const phone = phone_numbers?.[0]?.phone_number || null;

      try {
        // Update user details
        await db
          .update(users)
          .set({
            name: fullName,
            email,
            phone,
          })
          .where(eq(users.id, id));

        console.log(`✓ User updated: ${id}`);
      } catch (dbError) {
        console.error('Database error updating user:', dbError);
        return new Response('Database error', { status: 500 });
      }
    }

    // Handle user.deleted event
    if (evt.type === 'user.deleted') {
      const { id } = evt.data;

      try {
        // Don't actually delete for audit reasons - just mark as deleted
        // For now, just log it
        console.log(`✓ User deletion webhook received: ${id}`);
        // In production, you might want to soft-delete or archive the account
      } catch (dbError) {
        console.error('Database error:', dbError);
      }
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (error) {
    console.error('Webhook error:', error);
    return new Response('Webhook processing error', { status: 500 });
  }
}
