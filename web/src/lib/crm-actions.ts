"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin-access";
import { prisma } from "@/lib/prisma";
import { isContactSource, isServiceType } from "@/lib/commercial";
import { emailDomainAccepts } from "@/lib/email-check";
import { suggestEmail } from "@/lib/email-suggest";
import {
  channelForSource,
  isInteractionChannel,
  isInteractionDirection,
  negotiatedTotal,
} from "@/lib/crm";

export type CrmState = { error: string | null; ok?: string };

const MIGRATION_HINT =
  "exécutez d’abord le script 0020_quote_interactions_negotiation_phpmyadmin.sql.";
const text = (formData: FormData, name: string, max: number) =>
  String(formData.get(name) || "")
    .trim()
    .slice(0, max);

/** Montant saisi en unités entières (ex. « 1 250 » ou « 1250 ») ; vide = null ; invalide = NaN. */
function amount(formData: FormData, name: string) {
  const raw = String(formData.get(name) || "")
    .replace(/[\s  ]/g, "")
    .replace(",", ".");
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && value <= 10_000_000
    ? Math.round(value)
    : Number.NaN;
}

/** Date et heure saisies (input datetime-local, heure de Madagascar GMT+3) ; vide = maintenant. */
function occurredAt(formData: FormData, name: string) {
  const raw = String(formData.get(name) || "");
  if (!raw) return new Date();
  const date = new Date(`${raw}:00+03:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.getTime() > Date.now() + 60_000 ? null : date;
}

async function staffOrError() {
  try {
    return { user: await requireStaff() };
  } catch {
    return { error: "Action réservée à l’équipe d’administration." };
  }
}

/** Ajoute un échange au journal d'une demande (WhatsApp, téléphone, e-mail, rencontre…). */
export async function addQuoteInteractionAction(
  _prev: CrmState,
  formData: FormData,
): Promise<CrmState> {
  const staff = await staffOrError();
  if (!staff.user) return { error: staff.error };
  const quoteId = text(formData, "quoteId", 30);
  const channel = text(formData, "channel", 20);
  const direction = text(formData, "direction", 10);
  const summary = text(formData, "summary", 4000);
  const when = occurredAt(formData, "occurredAt");
  if (!quoteId) return { error: "Demande introuvable." };
  if (!isInteractionChannel(channel)) return { error: "Canal invalide." };
  if (!isInteractionDirection(direction))
    return { error: "Sens de l’échange invalide." };
  if (summary.length < 3)
    return { error: "Résumez l’échange en quelques mots." };
  if (!when)
    return { error: "Date invalide (elle ne peut pas être dans le futur)." };
  try {
    const quote = await prisma.quoteRequest.findUnique({
      where: { id: quoteId },
      select: { id: true, status: true },
    });
    if (!quote) return { error: "Demande introuvable." };
    await prisma.quoteInteraction.create({
      data: {
        quoteId,
        channel,
        direction,
        summary,
        occurredAt: when,
        author: staff.user.name || staff.user.email,
      },
    });
    // Premier échange noté sur une nouvelle demande : elle passe d'elle-même en « Contacté » (aucun e-mail envoyé)
    if (quote.status === "NOUVEAU") {
      await prisma.quoteRequest.update({ where: { id: quoteId }, data: { status: "CONTACTE", contactedAt: when } });
      revalidatePath("/admin/demandes");
    }
  } catch {
    return { error: `Enregistrement impossible : ${MIGRATION_HINT}` };
  }
  revalidatePath(`/admin/demandes/${quoteId}`);
  revalidatePath("/admin/clients");
  return { error: null, ok: "Échange ajouté au journal." };
}

/** Prix proposé, remise et motif ; option : reporter « proposé − remise » comme montant total du devis. */
export async function saveQuoteNegotiationAction(
  _prev: CrmState,
  formData: FormData,
): Promise<CrmState> {
  const staff = await staffOrError();
  if (!staff.user) return { error: staff.error };
  const quoteId = text(formData, "quoteId", 30);
  const proposedAmount = amount(formData, "proposedAmount");
  const discountAmount = amount(formData, "discountAmount");
  const discountReason = text(formData, "discountReason", 191) || null;
  const applyToTotal = formData.get("applyToTotal") === "on";
  if (!quoteId) return { error: "Demande introuvable." };
  if (Number.isNaN(proposedAmount) || Number.isNaN(discountAmount))
    return { error: "Montant invalide : chiffres uniquement." };
  if (discountAmount && proposedAmount === null)
    return { error: "Indiquez le prix proposé avant la remise." };
  if (
    discountAmount &&
    proposedAmount !== null &&
    discountAmount > proposedAmount
  )
    return { error: "La remise dépasse le prix proposé." };
  if (discountAmount && !discountReason)
    return { error: "Précisez le motif de la remise." };
  const finalTotal = negotiatedTotal(proposedAmount, discountAmount);
  if (applyToTotal && finalTotal === null)
    return { error: "Indiquez le prix proposé pour l’appliquer au devis." };
  try {
    const quote = await prisma.quoteRequest.findUnique({
      where: { id: quoteId },
      select: { quoteCurrency: true },
    });
    if (!quote) return { error: "Demande introuvable." };
    await prisma.quoteRequest.update({
      where: { id: quoteId },
      data: {
        proposedAmount,
        discountAmount,
        discountReason,
        ...(applyToTotal && finalTotal !== null
          ? {
              quoteTotalAmount: finalTotal,
              quoteCurrency: quote.quoteCurrency || "EUR",
            }
          : {}),
      },
    });
  } catch {
    return { error: `Enregistrement impossible : ${MIGRATION_HINT}` };
  }
  revalidatePath(`/admin/demandes/${quoteId}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/comptabilite");
  return {
    error: null,
    ok: applyToTotal
      ? "Négociation enregistrée et montant du devis mis à jour."
      : "Négociation enregistrée.",
  };
}

/**
 * Nouveau dossier saisi par l'équipe (client arrivé par WhatsApp, téléphone, e-mail, rencontre ou recommandation).
 * Aucun e-mail n'est envoyé au client. Le premier échange est ajouté au journal.
 */
export async function createManualQuoteAction(
  _prev: CrmState,
  formData: FormData,
): Promise<CrmState> {
  const staff = await staffOrError();
  if (!staff.user) return { error: staff.error };

  const firstName = text(formData, "firstName", 100);
  const lastName = text(formData, "lastName", 100);
  const email = text(formData, "email", 191).toLowerCase();
  const phone = text(formData, "phone", 40);
  const country = text(formData, "country", 100) || null;
  const locale = ["fr", "en", "it"].includes(String(formData.get("locale")))
    ? String(formData.get("locale"))
    : "fr";
  const contactSource = text(formData, "contactSource", 30);
  const sourceDetail = text(formData, "sourceDetail", 191) || null;
  const serviceType = text(formData, "serviceType", 30);
  const circuit = text(formData, "circuit", 400);
  const vehicleCode = text(formData, "vehicleCode", 120) || null;
  const message = text(formData, "message", 4000) || null;
  const status = formData.get("status") === "CONTACTE" ? "CONTACTE" : "NOUVEAU";
  const adults = Math.min(50, Math.max(1, Number(formData.get("adults")) || 1));
  const children = Math.min(
    50,
    Math.max(0, Number(formData.get("children")) || 0),
  );
  const startRaw = text(formData, "startDate", 10);
  const endRaw = text(formData, "endDate", 10);
  const firstContact = occurredAt(formData, "firstContactAt");

  if (!firstName || !lastName)
    return { error: "Prénom et nom sont obligatoires." };
  if (!email && !phone)
    return { error: "Indiquez au moins un e-mail ou un téléphone." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: "Adresse e-mail invalide." };
  if (email && !(await emailDomainAccepts(email))) {
    const s = suggestEmail(email);
    return { error: `Le domaine de ${email} ne peut pas recevoir d'e-mails.${s ? ` Vouliez-vous dire ${s} ?` : ""}` };
  }
  if (!isContactSource(contactSource) || contactSource === "SITE")
    return { error: "Choisissez l’origine du contact." };
  if (!isServiceType(serviceType))
    return { error: "Type de prestation invalide." };
  if (!firstContact)
    return {
      error:
        "Date du premier contact invalide (elle ne peut pas être dans le futur).",
    };
  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(startRaw)
    ? new Date(`${startRaw}T00:00:00Z`)
    : null;
  const endDate = /^\d{4}-\d{2}-\d{2}$/.test(endRaw)
    ? new Date(`${endRaw}T00:00:00Z`)
    : null;
  if (startDate && endDate && endDate < startDate)
    return { error: "La date de fin précède la date de début." };

  // Circuit choisi dans la liste : « slug|titre »
  const [circuitSlug, ...titleParts] = circuit ? circuit.split("|") : [];
  const circuitTitle = titleParts.join("|") || null;
  let vehicleLabel: string | null = null;
  if (vehicleCode) {
    vehicleLabel = await prisma.vehicleType
      .findUnique({ where: { code: vehicleCode }, select: { name: true } })
      .then((v) => v?.name || null)
      .catch(() => null);
  }

  const reference = `AR-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`;
  const author = staff.user.name || staff.user.email;
  let quoteId: string;
  try {
    // Transaction : pas de dossier sans son premier échange (table absente = rien n'est créé)
    quoteId = await prisma.$transaction(async (tx) => {
      const quote = await tx.quoteRequest.create({
        data: {
          reference,
          locale,
          status,
          firstName,
          lastName,
          email, // colonne obligatoire : vide si le client n'a pas donné d'e-mail
          phone,
          country,
          contactSource,
          sourceDetail,
          serviceType,
          circuitSlug: circuitSlug || null,
          circuitTitle,
          vehicleCode,
          vehicleLabel,
          startDate,
          endDate,
          adults,
          children,
          message,
          adminNotes: `Dossier créé dans l’Admin par ${author}.`,
          createdAt: firstContact,
          ...(status === "CONTACTE" ? { contactedAt: firstContact } : {}),
        },
        select: { id: true },
      });
      await tx.quoteInteraction.create({
        data: {
          quoteId: quote.id,
          occurredAt: firstContact,
          channel: channelForSource(contactSource),
          direction: "ENTRANT",
          summary: message || "Premier contact (dossier créé dans l’Admin).",
          author,
        },
      });
      return quote.id;
    });
  } catch (error) {
    console.error("[admin] Création de dossier impossible :", error);
    return { error: `Création impossible : ${MIGRATION_HINT}` };
  }
  revalidatePath("/admin/demandes");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/clients");
  redirect(`/admin/demandes/${quoteId}`);
}
