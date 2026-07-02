'use server';

import { db } from '@/db';
import { merchants, users } from '@/db/schema';
import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';

export async function createMerchant(data: {
  name: string;
  type: 'KIRANA' | 'MEDICAL';
  address: string;
  city: string;
  pincode: string;
  phone: string;
  licenseNumber?: string;
  licenseDocUrl?: string;
}) {
  const { userId } = await auth();
  
  if (!userId) {
    return { ok: false, error: 'Not authenticated' };
  }

  try {
    // Get user details
    const userRecord = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (userRecord.length === 0) {
      return { ok: false, error: 'User not found' };
    }

    const user = userRecord[0];
    
    // Check if user already has a merchant
    if (user.merchantId) {
      return { ok: false, error: 'User already has a merchant account' };
    }

    const merchantId = randomUUID();

    // Create merchant
    await db.insert(merchants).values({
      id: merchantId,
      name: data.name,
      ownerName: user.name || 'Store Owner',
      type: data.type,
      address: data.address,
      city: data.city,
      pincode: data.pincode,
      phone: data.phone,
      whatsapp: data.phone,
      licenseNumber: data.licenseNumber || null,
      licenseDocUrl: data.licenseDocUrl || null,
      kycStatus: 'PENDING',
      createdAt: new Date(),
    });

    // Update user to link to merchant and set role to VENDOR_OWNER
    await db
      .update(users)
      .set({
        merchantId,
        role: 'VENDOR_OWNER',
      })
      .where(eq(users.id, userId));

    return {
      ok: true,
      merchantId,
      message: `Store "${data.name}" created successfully. KYC pending approval.`,
    };
  } catch (error) {
    console.error('Error creating merchant:', error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Failed to create merchant',
    };
  }
}

export async function updateMerchantKyc(data: {
  licenseNumber: string;
  licenseDocUrl: string;
  businessAddress?: string;
}) {
  const { userId } = await auth();

  if (!userId) {
    return { ok: false, error: 'Not authenticated' };
  }

  try {
    const userRecord = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (userRecord.length === 0 || !userRecord[0].merchantId) {
      return { ok: false, error: 'Merchant not found' };
    }

    const merchantId = userRecord[0].merchantId;

    // Update merchant KYC details
    await db
      .update(merchants)
      .set({
        licenseNumber: data.licenseNumber,
        licenseDocUrl: data.licenseDocUrl,
        address: data.businessAddress || undefined,
      })
      .where(eq(merchants.id, merchantId));

    return {
      ok: true,
      message: 'KYC details updated. Awaiting admin approval.',
    };
  } catch (error) {
    console.error('Error updating KYC:', error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Failed to update KYC',
    };
  }
}

export async function getMerchantByUserId(userId: string) {
  try {
    const userRecord = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (userRecord.length === 0 || !userRecord[0].merchantId) {
      return null;
    }

    const merchant = await db
      .select()
      .from(merchants)
      .where(eq(merchants.id, userRecord[0].merchantId))
      .limit(1);

    return merchant[0] || null;
  } catch (error) {
    console.error('Error fetching merchant:', error);
    return null;
  }
}
