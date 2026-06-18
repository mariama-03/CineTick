const axios = require("axios");

// PayDunya sandbox : https://app.paydunya.com/sandbox-api/v1
// PayDunya prod    : https://app.paydunya.com/api/v1
// Doc complète     : https://paydunya.com/developers
//
// PayDunya requiert 3 clés d'authentification passées en headers :
//   PAYDUNYA-MASTER-KEY  → clé maître (dashboard PayDunya)
//   PAYDUNYA-PRIVATE-KEY → clé privée
//   PAYDUNYA-TOKEN       → token d'accès
const client = axios.create({
  baseURL: process.env.PAYDUNYA_API_URL,
  headers: {
    "PAYDUNYA-MASTER-KEY":  process.env.PAYDUNYA_MASTER_KEY,
    "PAYDUNYA-PRIVATE-KEY": process.env.PAYDUNYA_PRIVATE_KEY,
    "PAYDUNYA-TOKEN":       process.env.PAYDUNYA_TOKEN,
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Initier une transaction PayDunya
// Retourne { urlPaiement, transactionId (token PayDunya) }
exports.initierTransaction = async ({
  montant,
  referenceLocale,
  reservationId,
  description,
  clientEmail,
}) => {
  const response = await client.post("/checkout-invoice/create", {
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
      reference:    referenceLocale,
      customer_email: clientEmail,
    },
  });

  // PayDunya retourne response_code "00" en cas de succès
  if (response.data.response_code !== "00") {
    throw new Error(`PayDunya erreur : ${response.data.response_text}`);
  }

  return {
    urlPaiement:   response.data.payment_url,  // URL de la page de paiement hébergée par PayDunya
    transactionId: response.data.token,        // token PayDunya = identifiant de la transaction
  };
};

// Vérifier le statut d'une transaction directement auprès de PayDunya
// Utilisé en double-vérification après réception du webhook (sécurité renforcée)
// Retourne "completed" | "pending" | "cancelled" selon le statut PayDunya
exports.verifierTransaction = async (transactionId) => {
  const response = await client.get(`/checkout-invoice/confirm/${transactionId}`);
  return response.data.status; // adapter si le nom du champ diffère dans la doc
};
