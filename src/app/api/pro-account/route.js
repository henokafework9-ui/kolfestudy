import { NextResponse } from 'next/server';
import {
  createProfessionalStudentAccount,
  createMonthlySubscription,
  getProfessionalStudentByEmail,
  getLatestProfessionalSubscription,
} from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function noStoreJson(body, init = {}) {
  const headers = new Headers(init.headers);
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  headers.set('Pragma', 'no-cache');
  headers.set('Expires', '0');
  return NextResponse.json(body, { ...init, headers });
}

function hashPassword(value) {
  const str = String(value || '');
  return Array.from(str).reduce((acc, char) => {
    return acc + char.charCodeAt(0).toString(16).padStart(2, '0');
  }, '');
}

function sanitizeAccount(account) {
  if (!account) return null;
  const { password_hash: _passwordHash, ...safeAccount } = account;
  return safeAccount;
}

function evaluateAccountAccess(account, subscription) {
  if (!account) {
    return {
      accessActive: false,
      status: 'deleted',
      message: 'Your account could not be found or has been removed. Please log in or create a new account.',
    };
  }

  if (!account.is_active) {
    const subStatus = String(subscription?.status || '').toLowerCase();
    if (subStatus === 'revoked') {
      return {
        accessActive: false,
        status: 'revoked',
        message: 'Your account access has been revoked by the administrator. Please call 0947257165 for help.',
      };
    }

    return {
      accessActive: false,
      status: 'inactive',
      message: 'Your professional account is inactive or pending approval. Please wait up to 5 hours or call 0947257165.',
    };
  }

  if (!subscription) {
    return {
      accessActive: false,
      status: 'inactive',
      message: 'No active subscription was found for your account. Please wait for approval or call 0947257165.',
    };
  }

  const subStatus = String(subscription.status || '').toLowerCase();
  if (subStatus === 'revoked') {
    return {
      accessActive: false,
      status: 'revoked',
      message: 'Your account access has been revoked by the administrator. Please call 0947257165 for help.',
    };
  }

  if (subStatus !== 'paid' && subStatus !== 'approved') {
    return {
      accessActive: false,
      status: 'inactive',
      message: 'Your professional account is pending approval. Please wait up to 5 hours or call 0947257165.',
    };
  }

  if (subscription.expires_at) {
    const expiry = new Date(subscription.expires_at);
    if (Number.isNaN(expiry.getTime()) || expiry.getTime() < Date.now()) {
      return {
        accessActive: false,
        status: 'expired',
        message: 'Your subscription has expired. Please renew your plan or call 0947257165.',
      };
    }
  }

  return {
    accessActive: true,
    status: 'active',
    message: 'Professional access is active.',
  };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action = 'create', ...payload } = body || {};

    if (action === 'verify') {
      const email = String(payload.email || '').trim().toLowerCase();
      const accountId = payload.accountId;

      if (!email) {
        return noStoreJson({
          success: true,
          accessActive: false,
          status: 'missing',
          message: 'Please log in with your professional account to continue.',
        });
      }

      const account = await getProfessionalStudentByEmail(email);
      if (!account || (accountId != null && String(account.id) !== String(accountId))) {
        return noStoreJson({
          success: true,
          accessActive: false,
          status: 'deleted',
          message: 'Your account could not be found or has been removed. Please log in or create a new account.',
        });
      }

      const subscription = await getLatestProfessionalSubscription(email);
      const access = evaluateAccountAccess(account, subscription);

      if (!access.accessActive) {
        return noStoreJson({
          success: true,
          accessActive: false,
          status: access.status,
          message: access.message,
        });
      }

      return noStoreJson({
        success: true,
        accessActive: true,
        status: 'active',
        account: sanitizeAccount(account),
        subscription,
        message: access.message,
      });
    }

    if (action === 'login') {
      const email = String(payload.email || '').trim().toLowerCase();
      const password = String(payload.password || '');

      if (!email || !password) {
        return noStoreJson({ error: 'Email and password are required.' }, { status: 400 });
      }

      const account = await getProfessionalStudentByEmail(email);
      if (!account) {
        return noStoreJson({ error: 'No professional account was found for this email.' }, { status: 401 });
      }

      const expectedHash = hashPassword(password);
      if (account.password_hash !== expectedHash) {
        return noStoreJson({ error: 'Incorrect password.' }, { status: 401 });
      }

      const subscription = await getLatestProfessionalSubscription(email);
      const access = evaluateAccountAccess(account, subscription);

      if (!access.accessActive) {
        return noStoreJson({
          success: true,
          accessActive: false,
          status: access.status,
          account: sanitizeAccount(account),
          subscription: subscription || null,
          message: access.message,
        }, { status: 200 });
      }

      return noStoreJson({
        success: true,
        accessActive: true,
        status: 'active',
        account: sanitizeAccount(account),
        subscription,
        message: 'Login successful. Professional access is active.',
      }, { status: 200 });
    }

    const {
      fullName,
      email,
      phone,
      schoolName,
      password,
      transactionNumber,
      plan = 'monthly',
    } = payload;

    if (!fullName || !email || !password || !transactionNumber) {
      return noStoreJson({ error: 'Full name, email, password, and transaction number are required.' }, { status: 400 });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const planOptions = {
      monthly: { label: 'Professional Monthly', amount: 30, durationMonths: 1 },
      yearly: { label: 'Professional Yearly', amount: 200, durationMonths: 12 },
    };
    const selectedPlan = planOptions[String(plan).toLowerCase()];

    if (!selectedPlan) {
      return noStoreJson({ error: 'Please select a valid monthly or yearly plan.' }, { status: 400 });
    }

    const existingAccount = await getProfessionalStudentByEmail(normalizedEmail);
    if (existingAccount) {
      return noStoreJson({ error: 'An account with this email already exists. Please log in instead.' }, { status: 409 });
    }

    const passwordHash = hashPassword(password);

    const account = await createProfessionalStudentAccount({
      fullName,
      email: normalizedEmail,
      phone,
      passwordHash,
      schoolName,
      accountType: 'professional',
    });

    const subscription = await createMonthlySubscription({
      studentEmail: normalizedEmail,
      accountId: account?.id,
      plan: selectedPlan.label,
      amount: selectedPlan.amount,
      durationMonths: selectedPlan.durationMonths,
      currency: 'ETB',
      transactionNumber,
      paymentMethod: 'manual',
      status: 'pending',
    });

    return noStoreJson({
      success: true,
      account: sanitizeAccount(account),
      subscription,
      message: `Professional account and ${selectedPlan.label.toLowerCase()} subscription saved to Supabase.`,
    }, { status: 201 });
  } catch (error) {
    console.error('Account creation error:', error);
    return noStoreJson({ error: error.message || 'Failed to create professional account.' }, { status: 500 });
  }
}
