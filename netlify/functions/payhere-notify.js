const crypto = require("crypto");
const querystring = require("querystring");

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== "POST") {
      return {
        statusCode: 405,
        body: "Method not allowed",
      };
    }

    // PayHere may send x-www-form-urlencoded data
    const data = querystring.parse(event.body);

    const merchantId = process.env.PAYHERE_MERCHANT_ID;
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;

    const {
      merchant_id,
      order_id,
      payhere_amount,
      payhere_currency,
      status_code,
      md5sig,
    } = data;

    const localMd5sig = crypto
      .createHash("md5")
      .update(
        merchant_id +
          order_id +
          payhere_amount +
          payhere_currency +
          status_code +
          crypto.createHash("md5").update(merchantSecret).digest("hex").toUpperCase()
      )
      .digest("hex")
      .toUpperCase();

    if (merchant_id !== merchantId || md5sig !== localMd5sig) {
      return {
        statusCode: 400,
        body: "Invalid signature",
      };
    }

    // status_code === 2 usually means successful payment
    if (Number(status_code) === 2) {
      console.log("Payment successful for order:", order_id);

      // Here you would update DB / order record / send email
    }

    return {
      statusCode: 200,
      body: "OK",
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: "Notification handling failed",
    };
  }
};