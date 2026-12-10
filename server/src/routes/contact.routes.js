const express = require("express");
const router = express.Router();
const { sendContactEmail, resolveHttpsProvider } = require("../utils/emailSender");
const pool = require("../config/db");
const { requireAuth, requireAdmin } = require("../middleware/auth.middleware");

/**
 * POST /api/contact
 * Sends a real contact email to the portfolio owner.
 * Validates input and fetches owner email from the DB.
 */
router.post("/", async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    const cleanName = typeof name === "string" ? name.replace(/[\r\n]+/g, " ").trim() : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanSubject = typeof subject === "string" ? subject.replace(/[\r\n]+/g, " ").trim() : "";
    const cleanMessage = typeof message === "string" ? message.trim() : "";

    // Input validation (min + max bounds to stop payload abuse and header injection)
    const errors = {};

    if (cleanName.length < 2 || cleanName.length > 100) {
      errors.name = "Name must be between 2 and 100 characters";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || cleanEmail.length > 160 || !emailRegex.test(cleanEmail)) {
      errors.email = "A valid email address is required";
    }

    if (cleanSubject.length < 2 || cleanSubject.length > 200) {
      errors.subject = "Subject must be between 2 and 200 characters";
    }

    if (cleanMessage.length < 10 || cleanMessage.length > 4000) {
      errors.message = "Message must be between 10 and 4000 characters";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
    }

    // 1. Immediately save message into database so it is never lost
    await pool.query(
      `INSERT INTO contact_messages (name, email, subject, message)
       VALUES ($1, $2, $3, $4)`,
      [cleanName, cleanEmail, cleanSubject, cleanMessage]
    );

    // 2. The recipient is the real portfolio-admin email. SMTP_EMAIL is the
    // sending mailbox; CONTACT_RECIPIENT_EMAIL permits a separate inbox.
    const { rows } = await pool.query(
      "SELECT email FROM users WHERE role = 'admin' ORDER BY created_at ASC LIMIT 1"
    );
    const recipientEmail = process.env.CONTACT_RECIPIENT_EMAIL?.trim() || rows[0]?.email;

    const emailPayload = {
      senderName: cleanName,
      senderEmail: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      recipientEmail,
    };

    const httpsProvider = resolveHttpsProvider();
    const hasSmtp = Boolean(process.env.SMTP_EMAIL?.trim() && process.env.SMTP_PASSWORD?.trim());
    let emailSent = false;

    if (recipientEmail && httpsProvider) {
      // Fast HTTPS delivery (~300ms). Even if the email provider rejects/fails,
      // the message is already stored safely in contact_messages for the admin inbox.
      try {
        await sendContactEmail(emailPayload);
        emailSent = true;
        console.log(`[Contact] Email accepted for delivery via ${httpsProvider.provider} to ${recipientEmail}.`);
      } catch (mailErr) {
        console.warn(`[Contact] ${httpsProvider.provider} delivery failed (saved to DB):`, mailErr.message);
      }
    } else if (recipientEmail && hasSmtp) {
      // Cloud hosts (including Render free tier) block outbound SMTP ports 25/465/587,
      // which previously caused a 10s hang and HTTP 500. Attempt SMTP in the background
      // so the visitor's request succeeds immediately after DB persistence.
      setImmediate(() => {
        sendContactEmail(emailPayload)
          .then(() => console.log(`[Contact] SMTP email sent to ${recipientEmail}.`))
          .catch((mailErr) =>
            console.warn("[Contact] Background SMTP failed (message saved in DB):", mailErr.message)
          );
      });
    } else {
      console.warn("[Contact] No email provider configured; message saved in DB for admin inbox.");
    }

    // 3. Return success once the message is safely stored in PostgreSQL
    return res.json({
      success: true,
      emailSent,
      message: "Message sent successfully! Thank you for reaching out.",
    });
  } catch (err) {
    console.error("[Contact Error]:", err.message);
    return res.status(500).json({
      success: false,
      message: "Failed to send message. Please try again later or contact directly via email.",
    });
  }
});

/**
 * GET /api/contact/messages
 * Admin endpoint to list all received contact messages from database.
 */
router.get("/messages", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM contact_messages ORDER BY created_at DESC"
    );

    return res.json({
      success: true,
      messages: rows,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/contact/messages/:id
 * Admin endpoint to delete a contact message.
 */
router.delete("/messages/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const messageId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(messageId) || messageId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid message id",
      });
    }
    await pool.query("DELETE FROM contact_messages WHERE id = $1", [messageId]);

    return res.json({
      success: true,
      message: "Message deleted successfully",
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
