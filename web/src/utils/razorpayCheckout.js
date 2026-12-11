import axios from 'axios';

let razorpayScriptPromise = null;

export function loadRazorpayScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.Razorpay) {
    return Promise.resolve(true);
  }
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => {
        razorpayScriptPromise = null;
        reject(new Error('Failed to load Razorpay Checkout script. Please check your internet connection.'));
      };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

/**
 * Initiates Razorpay AutoPay Mandate checkout (or One-Time Order if plan is ONE_TIME)
 * and verifies the HMAC signature on the backend before resolving.
 */
export async function startRazorpayCheckout({
  planKey,
  purpose,
  businessGroupId,
  customerName,
  customerEmail,
  customerPhone
}) {
  await loadRazorpayScript();

  const createRes = await axios.post('/api/payments/create-checkout', {
    planKey,
    purpose,
    businessGroupId,
    customerName,
    customerEmail,
    customerPhone
  });

  const data = createRes.data;
  if (!data || !data.keyId) {
    throw new Error('Could not initialize Razorpay checkout.');
  }

  return new Promise((resolve, reject) => {
    const firstDateLabel = data.firstRecurringAt
      ? new Date(data.firstRecurringAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        })
      : '';

    const description =
      data.checkoutType === 'SUBSCRIPTION_AUTOPAY'
        ? `Today: ₹${data.onboardingFeeInr} Onboarding • ₹${data.monthlyAmountInr}/mo AutoPay starts ${firstDateLabel}`
        : data.planTitle;

    const options = {
      key: data.keyId,
      name: 'ManaCity',
      description: description.slice(0, 240),
      prefill: {
        name: data.prefill?.name || '',
        email: data.prefill?.email || '',
        contact: data.prefill?.contact || ''
      },
      theme: {
        color: '#2563eb'
      },
      modal: {
        ondismiss: () => {
          resolve({ cancelled: true });
        }
      },
      handler: async (rzResponse) => {
        try {
          const verifyRes = await axios.post('/api/payments/verify', {
            transactionId: data.transactionId,
            razorpay_payment_id: rzResponse.razorpay_payment_id,
            razorpay_subscription_id: rzResponse.razorpay_subscription_id || data.razorpaySubscriptionId || null,
            razorpay_order_id: rzResponse.razorpay_order_id || data.razorpayOrderId || null,
            razorpay_signature: rzResponse.razorpay_signature
          });
          resolve({
            verified: true,
            cancelled: false,
            message: verifyRes.data?.message || 'Payment verified!',
            transaction: verifyRes.data?.transaction || null
          });
        } catch (verifyErr) {
          reject(new Error(verifyErr.response?.data?.error || 'Payment verification failed.'));
        }
      }
    };

    if (data.checkoutType === 'SUBSCRIPTION_AUTOPAY') {
      options.subscription_id = data.razorpaySubscriptionId;
    } else {
      options.order_id = data.razorpayOrderId;
      options.amount = data.amountPaise;
      options.currency = 'INR';
    }

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (failEvent) => {
      reject(new Error(failEvent?.error?.description || 'Payment failed or was declined.'));
    });
    rzp.open();
  });
}
