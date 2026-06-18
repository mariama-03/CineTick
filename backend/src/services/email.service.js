const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

// Formate une date ISO en français lisible
function formaterDate(iso) {
  return new Date(iso).toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

exports.envoyerConfirmation = async (reservation) => {
  const { user, seance, billets, paiement } = reservation;
  const sieges = billets.map((b) => b.siege?.numero).filter(Boolean).join(", ");
  const ref = `CK-${String(reservation.id).padStart(5, "0")}`;

  await resend.emails.send({
    from:     "CinéTick <onboarding@resend.dev>",
    reply_to: "cinetick.notifications@gmail.com",
    to:       user.email,
    subject:  `✅ Réservation confirmée - ${seance.film.titre}`,
    html: `
      <!DOCTYPE html>
      <html lang="fr">
      <head><meta charset="UTF-8" /></head>
      <body style="margin:0;padding:0;background:#0D0D0D;font-family:Arial,sans-serif;color:#F5F5F5;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center" style="padding:40px 20px;">
              <table width="600" cellpadding="0" cellspacing="0" style="background:#111827;border-radius:12px;border:1px solid #374151;overflow:hidden;">

                <!-- Header -->
                <tr>
                  <td style="height:4px;background:linear-gradient(to right,#F5A623,#E50914,#F5A623);"></td>
                </tr>
                <tr>
                  <td align="center" style="padding:32px 40px 16px;">
                    <h1 style="margin:0;font-size:28px;color:#F5A623;">🎬 CinéTick</h1>
                    <p style="margin:8px 0 0;color:#9CA3AF;font-size:14px;">Votre billet de cinéma</p>
                  </td>
                </tr>

                <!-- Confirmation -->
                <tr>
                  <td align="center" style="padding:16px 40px;">
                    <p style="margin:0;font-size:22px;font-weight:bold;color:#22C55E;">✅ Paiement confirmé !</p>
                    <p style="margin:8px 0 0;color:#9CA3AF;">Bonjour ${user.prenom}, votre réservation est validée.</p>
                  </td>
                </tr>

                <!-- Récapitulatif -->
                <tr>
                  <td style="padding:24px 40px;">
                    <table width="100%" cellpadding="0" cellspacing="0" style="background:#1F2937;border-radius:8px;padding:24px;">
                      <tr>
                        <td style="padding-bottom:16px;border-bottom:1px solid #374151;">
                          <p style="margin:0;font-size:18px;font-weight:bold;color:#F5F5F5;">${seance.film.titre}</p>
                        </td>
                      </tr>
                      <tr><td style="padding:12px 0 4px;"><span style="color:#9CA3AF;font-size:13px;">Référence</span></td></tr>
                      <tr><td><span style="font-family:monospace;color:#F5A623;font-weight:bold;">${ref}</span></td></tr>

                      <tr><td style="padding:12px 0 4px;"><span style="color:#9CA3AF;font-size:13px;">Date &amp; heure</span></td></tr>
                      <tr><td><span style="color:#F5F5F5;">${formaterDate(seance.dateHeure)}</span></td></tr>

                      <tr><td style="padding:12px 0 4px;"><span style="color:#9CA3AF;font-size:13px;">Salle</span></td></tr>
                      <tr><td><span style="color:#F5F5F5;">${seance.salle?.nom || "—"}</span></td></tr>

                      <tr><td style="padding:12px 0 4px;"><span style="color:#9CA3AF;font-size:13px;">Sièges</span></td></tr>
                      <tr><td><span style="color:#F5F5F5;">${sieges || "—"}</span></td></tr>

                      <tr>
                        <td style="padding-top:16px;border-top:1px solid #374151;">
                          <table width="100%">
                            <tr>
                              <td style="font-size:16px;font-weight:bold;color:#F5F5F5;">Montant payé</td>
                              <td align="right" style="font-size:18px;font-weight:bold;color:#F5A623;">
                                ${Number(paiement?.montant || 0).toLocaleString("fr-FR")} FCFA
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- CTA -->
                <tr>
                  <td align="center" style="padding:8px 40px 32px;">
                    <a href="${process.env.FRONTEND_URL}/mes-billets"
                       style="display:inline-block;padding:14px 32px;background:#F5A623;color:#0D0D0D;font-weight:bold;border-radius:8px;text-decoration:none;font-size:15px;">
                      Voir mes billets &amp; QR codes
                    </a>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td align="center" style="padding:16px 40px 32px;border-top:1px solid #374151;">
                    <p style="margin:0;color:#6B7280;font-size:12px;">
                      CinéTick · ESP/UCAD · Dakar<br/>
                      Cet email est envoyé automatiquement, ne pas répondre directement.<br/>
                      Pour toute question : <a href="mailto:cinetick.notifications@gmail.com" style="color:#F5A623;">cinetick.notifications@gmail.com</a>
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  });
};
