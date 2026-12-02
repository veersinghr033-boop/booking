let razorpayScriptPromise: Promise<void> | null = null;

export const loadRazorpayCheckout = (): Promise<void> => {
  if (window.Razorpay) return Promise.resolve();
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve();
        return;
      }

      razorpayScriptPromise = null;
      script.remove();
      reject(new Error('Razorpay checkout failed to initialize'));
    };
    script.onerror = () => {
      razorpayScriptPromise = null;
      script.remove();
      reject(new Error('Unable to load Razorpay checkout'));
    };
    document.head.appendChild(script);
  });

  return razorpayScriptPromise;
};
