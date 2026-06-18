const axios = require("axios");

// PayDunya sandbox : https://app.paydunya.com/sandbox-api/v1
// PayDunya prod    : https://app.paydunya.com/api/v1
// Doc complète     : https://paydunya.com/developers
//
// Les env vars sont lues à l'intérieur de chaque fonction (pas au chargement du module)
// pour éviter que les valeurs soient capturées avant que dotenv.config() ne s'exécute
// (problème courant avec Jest ou les modules chargés tôt dans le démarrage).
function paydunyaHeaders() {
  return {
    "PAYDUNYA-MASTER-KEY":  process.env.PAYDUNYA_MASTER_KEY,
    "PAYDUNYA-PRIVATE-KEY": process.env.PAYDUNYA_PRIVATE_KEY,
    "PAYDUNYA-TOKEN":       process.env.PAYDUNYA_TOKEN,
    "Content-Type": "application/json",
  };
}

exports.initierTransaction = async ({
  montant,
  referenceLocale,
  reservationId,
  description,
  clientEmail,
}) => {
  const response = await axios.post(
    `${process.env.PAYDUNYA_API_URL}/checkout-invoice/create`,
    {
      invoice: {
        total_amount: montant,
        description,
      },
      store: {
        name: "CinéTick",
      },
      actions: {
        cancel_url:   `${process.env.FRONTEND_URL}/paiement/echec`,
        return_url:   `${process.env.FRONTEND_URL}/confirmation/${reservationId}`,
        callback_url: `${process.env.BACKEND_URL}/api/paiements/webhook`,
      },
      custom_data: {
        reference:      referenceLocale,
        customer_email: clientEmail,
      },
    },
    { headers: paydunyaHeaders(), timeout: 15000 }
  );

  if (response.data.response_code !== "00") {
    throw new Error(`PayDunya erreur : ${response.data.response_text}`);
  }

  return {
    urlPaiement:   response.data.payment_url,  // URL de la page de paiement PayDunya
    transactionId: response.data.token,        // token PayDunya = identifiant de la session
  };
};

// Vérification directe du statut d'une transaction auprès de PayDunya
// Utilisable en double-vérification après réception du webhook (sécurité renforcée)
exports.verifierTransaction = async (transactionId) => {
  const response = await axios.get(
    `${process.env.PAYDUNYA_API_URL}/checkout-invoice/confirm/${transactionId}`,
    { headers: paydunyaHeaders(), timeout: 15000 }
  );
  return response.data.status;
};
