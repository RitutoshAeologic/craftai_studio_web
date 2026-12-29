'use client';

import { useState, useRef } from 'react';
import { type CreditPackage } from '@/lib/supabase/db';
import { createClient } from '@/lib/supabase/client';
import { BACKEND_URL } from '@/lib/api/backend-client';

function getApiBase(): string {
  const clean = (BACKEND_URL || 'https://137.23.35.118.sslip.io/api/v1').replace(/\/+$/, '');
  return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;
}

export function useRazorpayCheckout() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingPackageId, setProcessingPackageId] = useState<string | null>(null);
  const processingRef = useRef(false);

  const finishProcessing = () => {
    processingRef.current = false;
    setIsProcessing(false);
    setProcessingPackageId(null);
  };

  const loadCheckoutScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window === 'undefined') return resolve(false);
      if ((window as any).Razorpay) return resolve(true);

      // Remove any stale script tag from an earlier failed load attempt
      const existingScript = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
      if (existingScript) {
        existingScript.remove();
      }

      const timer = setTimeout(() => resolve(Boolean((window as any).Razorpay)), 10000);
      const done = (ok: boolean) => {
        clearTimeout(timer);
        resolve(ok);
      };

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => done(Boolean((window as any).Razorpay));
      script.onerror = () => done(false);
      document.body.appendChild(script);
    });
  };

  const startCheckout = async (
    pack: CreditPackage,
    user: { id: string; email: string; name?: string },
    onSuccess?: (res: any) => void,
    onError?: (err: any) => void
  ) => {
    if (processingRef.current) return;
    const packageId = pack.package_id || pack.id;
    processingRef.current = true;
    setIsProcessing(true);
    setProcessingPackageId(packageId);

    const loaded = await loadCheckoutScript();
    if (!loaded) {
      finishProcessing();
      const msg = 'Razorpay payment gateway failed to load. Please check your internet connection.';
      if (onError) onError(new Error(msg));
      else alert(msg);
      return;
    }

    const supabase = createClient();
    const sessionRes = supabase ? await supabase.auth.getSession() : null;
    let accessToken = sessionRes?.data?.session?.access_token;
    if (!accessToken) {
      finishProcessing();
      const msg = 'Please sign in to purchase credits.';
      if (onError) onError(new Error(msg));
      return;
    }

    const apiBase = getApiBase();

    let orderData: {
      order_id: string;
      amount_paise: number;
      currency: string;
      key_id: string;
      total_credits: number;
    };

    try {
      const doCreateOrder = (token: string) =>
        fetch(`${apiBase}/payments/create-order`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ package_id: packageId }),
        });

      let orderRes = await doCreateOrder(accessToken);
      if (orderRes.status === 401 && supabase) {
        const refreshed = await supabase.auth.refreshSession().catch(() => null);
        const newToken = refreshed?.data?.session?.access_token;
        if (newToken) {
          accessToken = newToken;
          orderRes = await doCreateOrder(newToken);
        }
      }
      if (orderRes.status === 401) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('craftai_session_expired'));
        }
        throw new Error('Your login session expired. Please sign in again to continue.');
      }
      if (!orderRes.ok) {
        const errBody = await orderRes.json().catch(() => ({}));
        throw new Error(errBody?.detail || 'Could not start Razorpay checkout. Please try again.');
      }
      orderData = await orderRes.json();
      if (!orderData?.order_id) {
        throw new Error('Invalid payment order received from server. Please try again.');
      }
    } catch (err: any) {
      finishProcessing();
      if (onError) onError(err);
      else alert(err?.message || 'Checkout initialization failed.');
      return;
    }

    const options = {
      key: orderData.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_Tz9TU5AYYJCplL',
      amount: orderData.amount_paise,
      currency: orderData.currency || 'INR',
      order_id: orderData.order_id,
      name: 'CraftAI Studio',
      description: `${pack.name} — ${orderData.total_credits} Credits`,
      prefill: {
        email: user.email,
        name: user.name || '',
      },
      theme: { color: '#E87DB3' },
      handler: async (response: any) => {
        try {
          const verifyRes = await fetch(`${apiBase}/payments/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              package_id: packageId,
              razorpay_order_id: response.razorpay_order_id || orderData.order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          if (!verifyRes.ok) {
            const errBody = await verifyRes.json().catch(() => ({}));
            throw new Error(errBody?.detail || 'Payment verification failed. Please contact support.');
          }

          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('craftai_wallet_updated'));
          }

          if (onSuccess) {
            onSuccess(response);
          }
        } catch (err: any) {
          console.error('[useRazorpayCheckout] Verify error:', err);
          if (onError) onError(err);
          else alert('Error updating credits: ' + (err.message || 'Payment verification error'));
        } finally {
          finishProcessing();
        }
      },
      modal: {
        ondismiss: () => {
          finishProcessing();
        },
      },
    };

    try {
      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (resp: any) {
        finishProcessing();
        const failMsg = resp.error?.description || 'Payment was declined or cancelled.';
        if (onError) onError(new Error(failMsg));
        else alert(`Payment Failed: ${failMsg}`);
      });
      rzp.open();
    } catch (err) {
      finishProcessing();
      console.error('[useRazorpayCheckout] Failed to open Razorpay modal:', err);
      if (onError) onError(err);
    }
  };

  return { startCheckout, isProcessing, processingPackageId };
}
