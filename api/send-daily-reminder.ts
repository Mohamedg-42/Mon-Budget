import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

interface MinimalRequest {
  headers: Record<string, string | string[] | undefined>;
}

interface MinimalResponse {
  status: (code: number) => { json: (body: unknown) => void };
}

function getAdminApp() {
  if (getApps().length > 0) return getApps()[0];

  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawJson) {
    throw new Error('Variable FIREBASE_SERVICE_ACCOUNT_JSON manquante.');
  }

  const serviceAccount = JSON.parse(rawJson);
  return initializeApp({
    credential: cert(serviceAccount),
  });
}

function formatMoneySimple(amount: number, currency = 'FCFA'): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${digits} ${currency}`;
}

export default async function handler(req: MinimalRequest, res: MinimalResponse) {
  // Vérification de sécurité Cron Vercel
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Non autorisé' });
  }

  try {
    const app = getAdminApp();
    const db = getFirestore(app);
    const messaging = getMessaging(app);

    const usersSnap = await db.collection('users').listDocuments();
    let totalSent = 0;
    let totalCleaned = 0;

    for (const userRef of usersSnap) {
      const settingsSnap = await userRef.collection('meta').doc('settings').get();
      if (!settingsSnap.exists) continue;
      const settings = settingsSnap.data() as {
        appName?: string;
        currency?: string;
        activePeriodId?: string;
        notificationsEnabled?: boolean;
      };

      if (!settings.notificationsEnabled) continue;

      const devicesSnap = await userRef.collection('devices').get();
      if (devicesSnap.empty) continue;

      const tokens: { id: string; token: string }[] = [];
      devicesSnap.forEach((docSnap) => {
        const data = docSnap.data() as { token?: string };
        if (data.token) tokens.push({ id: docSnap.id, token: data.token });
      });
      if (tokens.length === 0) continue;

      // Calcul du solde disponible de la période active
      let body = 'Pensez à enregistrer vos dépenses du jour.';
      const periodId = settings.activePeriodId;
      const currency = settings.currency || 'FCFA';

      if (periodId) {
        const [periodSnap, expensesSnap, savingsSnap] = await Promise.all([
          userRef.collection('periods').doc(periodId).get(),
          userRef.collection('expenses').where('periodId', '==', periodId).get(),
          userRef.collection('savings').where('periodId', '==', periodId).get(),
        ]);

        if (periodSnap.exists) {
          const period = periodSnap.data() as { budgetTotal?: number };
          const budgetTotal = Number(period.budgetTotal ?? 0);
          let totalExpenses = 0;
          expensesSnap.forEach((d) => {
            totalExpenses += Number((d.data() as { amount?: number }).amount ?? 0);
          });
          let currentSavings = 0;
          savingsSnap.forEach((d) => {
            const m = d.data() as { type?: string; amount?: number };
            const val = Number(m.amount ?? 0);
            currentSavings += m.type === 'withdraw' ? -val : val;
          });
          currentSavings = Math.max(0, currentSavings);
          const balance = budgetTotal - totalExpenses - currentSavings;

          if (balance < 0) {
            body = `Attention : votre budget est dépassé de ${formatMoneySimple(Math.abs(balance), currency)}.`;
          } else if (budgetTotal > 0) {
            body = `Pensez à noter vos dépenses du jour. Solde disponible : ${formatMoneySimple(balance, currency)}.`;
          }
        }
      }

      const response = await messaging.sendEachForMulticast({
        tokens: tokens.map((t) => t.token),
        notification: {
          title: `${settings.appName || 'MON BUDGET'} — Rappel du soir`,
          body,
        },
        data: {
          url: '/',
        },
      });

      totalSent += response.successCount;

      // Nettoyage des jetons expirés
      for (let i = 0; i < response.responses.length; i++) {
        const r = response.responses[i];
        if (
          !r.success &&
          (r.error?.code === 'messaging/registration-token-not-registered' ||
            r.error?.code === 'messaging/invalid-registration-token')
        ) {
          await userRef.collection('devices').doc(tokens[i].id).delete();
          totalCleaned++;
        }
      }
    }

    return res.status(200).json({ ok: true, totalSent, totalCleaned });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Erreur envoi notifications Push',
    });
  }
}
