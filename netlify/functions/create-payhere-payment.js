const crypto = require("crypto");

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== "POST") {
      return {
        statusCode: 405,
        body: JSON.stringify({ error: "Method not allowed" }),
      };
    }

    const body = JSON.parse(event.body || "{}");
    const cart = body.cart || [];
    const customer = body.customer || {};
	const shipping = Number(body.shipping || 0);

    // Recalculate on server, never trust browser totals
    let subtotal = 0;

    for (const item of cart) {
      const price = Number(item.price || 0);
      const quantity = Number(item.quantity || 1);
      subtotal += price * quantity;
    }

    const total = subtotal + shipping;

    const merchantId = process.env.PAYHERE_MERCHANT_ID;
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;
    const siteUrl = process.env.SITE_URL;

    if (!merchantId || !merchantSecret || !siteUrl) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "Missing environment variables" }),
      };
    }

    const orderId = `ASG-${Date.now()}`;
    const currency = "USD"; // Change to LKR if needed

    const hashedSecret = crypto
      .createHash("md5")
      .update(merchantSecret)
      .digest("hex")
      .toUpperCase();

    const hash = crypto
      .createHash("md5")
      .update(
        merchantId +
          orderId +
          total.toFixed(2) +
          currency +
          hashedSecret
      )
      .digest("hex")
      .toUpperCase();

    const payment = {
      sandbox: true, // change to false when going live
      merchant_id: merchantId,
      return_url: `${siteUrl}/checkout-message.html`,
      cancel_url: `${siteUrl}/cancel.html`,
      notify_url: `${siteUrl}/.netlify/functions/payhere-notify`,
      order_id: orderId,
      items: "Cinnamon Order",
      amount: total.toFixed(2),
      currency: currency,
      hash: hash,
      first_name: customer.first_name || "",
      last_name: customer.last_name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
      city: customer.city || "",
      country: customer.country || "Sri Lanka",
    };

    return {
      statusCode: 200,
      body: JSON.stringify({
        payment,
        summary: {
          subtotal: subtotal.toFixed(2),
          shipping: shipping.toFixed(2),
          total: total.toFixed(2),
          orderId,
        },
      }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Failed to create payment",
        details: error.message,
      }),
    };
  }
};