import * as webpush from 'web-push';
import { Customer } from '@/models/Customer';
import { Shop } from '@/models/Shop';
import { formatINR } from '@/lib/utils';
import type { Language } from '@/types';

let vapidInitialized = false;

export function isWebPushConfigured(): boolean {
  const pub = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').trim();
  const priv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  if (!pub || !priv) return false;
  if (!vapidInitialized) {
    const subject = (process.env.VAPID_SUBJECT || 'mailto:support@kiranakhata.local').trim();
    try {
      webpush.setVapidDetails(subject, pub, priv);
      vapidInitialized = true;
    } catch (err) {
      console.warn('[web-push] Invalid VAPID config:', err);
      return false;
    }
  }
  return true;
}

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
  renotify?: boolean;
}

interface StoredSub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

async function sendToSubscriptions(
  subs: StoredSub[],
  payload: PushPayload
): Promise<string[]> {
  if (!isWebPushConfigured() || !subs.length) return [];
  const deadEndpoints: string[] = [];

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
          },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24 }
        );
      } catch (err: unknown) {
        const statusCode =
          err && typeof err === 'object' && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          deadEndpoints.push(sub.endpoint);
        } else {
          console.warn('[web-push] Send warning:', statusCode || err);
        }
      }
    })
  );

  return deadEndpoints;
}

export async function sendShopPush(
  shopId: string,
  payload: PushPayload
): Promise<boolean> {
  if (!isWebPushConfigured()) return false;
  try {
    const shop = await Shop.findById(shopId).select('pushSubscriptions');
    if (!shop || !shop.pushSubscriptions?.length) return false;
    const dead = await sendToSubscriptions(shop.pushSubscriptions, payload);
    if (dead.length > 0) {
      await Shop.updateOne(
        { _id: shop._id },
        { $pull: { pushSubscriptions: { endpoint: { $in: dead } } } }
      );
    }
    return true;
  } catch (err) {
    console.warn('[web-push] sendShopPush error:', err);
    return false;
  }
}

export async function sendCustomerGroupedItemPush(params: {
  customerId: string;
  shopName: string;
  customerPhone: string;
  addedCount: number;
  totalPending: number;
  language: Language;
}): Promise<void> {
  if (!isWebPushConfigured()) return;
  try {
    const customer = await Customer.findById(params.customerId);
    if (!customer || !customer.pushSubscriptions?.length) return;

    const now = new Date();
    const lastNotify = customer.lastItemNotifyAt ? new Date(customer.lastItemNotifyAt) : null;
    const sameDay =
      lastNotify &&
      lastNotify.toISOString().slice(0, 10) === now.toISOString().slice(0, 10);

    const newCount = sameDay
      ? (customer.pendingNotifyCount || 0) + params.addedCount
      : params.addedCount;

    customer.pendingNotifyCount = newCount;
    customer.lastItemNotifyAt = now;
    await customer.save();

    const bodyByLang: Partial<Record<Language, string>> = {
      te: `${newCount} సరుకులు ఈరోజు జోడించబడ్డాయి • మొత్తం బాకీ: ${formatINR(params.totalPending)}`,
      hi: `आज ${newCount} सामान जोड़े गए • कुल बकाया: ${formatINR(params.totalPending)}`,
    };
    const body =
      bodyByLang[params.language] ||
      `${newCount} ${newCount === 1 ? 'item' : 'items'} added today • Total Pending: ${formatINR(params.totalPending)}`;

    const dead = await sendToSubscriptions(customer.pushSubscriptions, {
      title: params.shopName,
      body,
      url: `/check-balance?phone=${encodeURIComponent(params.customerPhone)}`,
      tag: `kirana-items-${params.customerId}`,
      renotify: false,
    });

    if (dead.length > 0) {
      await Customer.updateOne(
        { _id: customer._id },
        { $pull: { pushSubscriptions: { endpoint: { $in: dead } } } }
      );
    }
  } catch (err) {
    console.warn('[web-push] sendCustomerGroupedItemPush error:', err);
  }
}

export async function sendCustomerSettlementPush(params: {
  customerId: string;
  shopName: string;
  customerPhone: string;
  settledAmount: number;
  language: Language;
}): Promise<void> {
  if (!isWebPushConfigured()) return;
  try {
    const customer = await Customer.findById(params.customerId).select('pushSubscriptions');
    if (!customer || !customer.pushSubscriptions?.length) return;

    const bodyByLang: Partial<Record<Language, string>> = {
      te: `${formatINR(params.settledAmount)} పూర్తి చెల్లింపు అందింది. ధన్యవాదాలు!`,
      hi: `${formatINR(params.settledAmount)} का पूरा भुगतान प्राप्त हुआ। धन्यवाद!`,
    };
    const body =
      bodyByLang[params.language] ||
      `Full payment of ${formatINR(params.settledAmount)} received. Thank you!`;

    const dead = await sendToSubscriptions(customer.pushSubscriptions, {
      title: `${params.shopName} · Paid`,
      body,
      url: `/check-balance?phone=${encodeURIComponent(params.customerPhone)}`,
      tag: `kirana-settled-${params.customerId}`,
      renotify: true,
    });

    if (dead.length > 0) {
      await Customer.updateOne(
        { _id: customer._id },
        { $pull: { pushSubscriptions: { endpoint: { $in: dead } } } }
      );
    }
  } catch (err) {
    console.warn('[web-push] sendCustomerSettlementPush error:', err);
  }
}

export const REMINDER_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000; // 3-day anti-spam cooldown

export async function sendCustomerGentleReminderPush(params: {
  customerId: string;
  shopId: string;
  shopName: string;
  language: Language;
}): Promise<{ ok: boolean; error?: string; cooldownHoursLeft?: number }> {
  if (!isWebPushConfigured()) {
    return { ok: false, error: 'Push alerts are not configured on the server.' };
  }

  const customer = await Customer.findOne({
    _id: params.customerId,
    shopId: params.shopId,
  });
  if (!customer) return { ok: false, error: 'Customer not found.' };
  if (customer.totalPending <= 0) return { ok: false, error: 'No pending balance.' };
  if (!customer.pushSubscriptions?.length) {
    return { ok: false, error: 'Customer has not enabled bill alerts yet.' };
  }

  if (customer.lastReminderSentAt) {
    const elapsed = Date.now() - new Date(customer.lastReminderSentAt).getTime();
    if (elapsed < REMINDER_COOLDOWN_MS) {
      const hoursLeft = Math.ceil((REMINDER_COOLDOWN_MS - elapsed) / (1000 * 60 * 60));
      return {
        ok: false,
        error: `Reminder already sent recently. Please wait ${hoursLeft}h before reminding again.`,
        cooldownHoursLeft: hoursLeft,
      };
    }
  }

  const bodyByLang: Partial<Record<Language, string>> = {
    te: `మీ ${params.shopName} బాకీ: ${formatINR(customer.totalPending)}. దయచేసి వీలైనప్పుడు చెల్లించండి.`,
    hi: `${params.shopName} में आपका बकाया: ${formatINR(customer.totalPending)}। कृपया सुविधा अनुसार भुगतान करें।`,
  };
  const body =
    bodyByLang[params.language] ||
    `Friendly reminder: Your pending balance at ${params.shopName} is ${formatINR(customer.totalPending)}.`;

  const dead = await sendToSubscriptions(customer.pushSubscriptions, {
    title: `${params.shopName} · Reminder`,
    body,
    url: `/check-balance?phone=${encodeURIComponent(customer.phone)}`,
    tag: `kirana-reminder-${params.customerId}`,
    renotify: false,
  });

  if (dead.length > 0) {
    await Customer.updateOne(
      { _id: customer._id },
      { $pull: { pushSubscriptions: { endpoint: { $in: dead } } } }
    );
  }

  customer.lastReminderSentAt = new Date();
  await customer.save();
  return { ok: true };
}
