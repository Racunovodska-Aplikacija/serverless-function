const { app } = require("@azure/functions");
const sgMail = require("@sendgrid/mail");

app.http("EmailInvoice", {
  methods: ["POST"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    context.log(`Http function processed request for url "${request.url}"`);

    let body;
    try {
      body = await request.json();
    } catch (err) {
      return {
        status: 400,
        body: "Invalid JSON body.",
      };
    }

    const { senderEmail, recipientEmail, invoiceId } = body;
    if (!senderEmail || !recipientEmail || !invoiceId) {
      return {
        status: 400,
        body: "Please provide senderEmail, recipientEmail, and invoiceId.",
      };
    }

    const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
    const FROM_EMAIL = process.env.FROM_EMAIL;
    if (!SENDGRID_API_KEY || !FROM_EMAIL) {
      return {
        status: 500,
        body: "Missing SendGrid API key or sender email in environment variables.",
      };
    }

    sgMail.setApiKey(SENDGRID_API_KEY);

    // Email to recipient
    const recipientMsg = {
      to: recipientEmail,
      from: FROM_EMAIL,
      subject: "Your invoice is ready",
      text: `Invoice ${invoiceId} has been generated.`,
      html: `<p>Invoice <b>${invoiceId}</b> has been generated.</p>`,
    };

    // Email to sender (confirmation)
    const senderMsg = {
      to: senderEmail,
      from: FROM_EMAIL,
      subject: `Invoice ${invoiceId} sent successfully`,
      text: `Invoice ${invoiceId} has been sent to ${recipientEmail}.`,
      html: `<p>Invoice <b>${invoiceId}</b> has been sent to <b>${recipientEmail}</b>.</p>`,
    };

    try {
      // Send both emails
      await Promise.all([sgMail.send(recipientMsg), sgMail.send(senderMsg)]);
      return {
        status: 200,
        body: "Invoice emails sent successfully.",
      };
    } catch (error) {
      context.log("SendGrid error:", error);
      return {
        status: 500,
        body: "Error sending emails: " + error.message,
      };
    }
  },
});
