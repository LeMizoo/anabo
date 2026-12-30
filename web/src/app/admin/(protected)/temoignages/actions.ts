'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { requireStaff } from '@/lib/admin-access'
import { flash } from '@/lib/flash'
import { TESTIMONIAL_LIMITS } from '@/lib/testimonial-limits'

const back = (view: string) => redirect(`/admin/temoignages${view ? `?vue=${encodeURIComponent(view)}` : ''}`)
const VIEWS = ['a-valider', 'publies', 'non-publies']

function refreshPublicPages() {
  // Pages des circuits et blocs « Témoignages » du site
  revalidatePath('/[locale]', 'layout')
}

/** Publier, ne pas publier ou remettre « à valider » un témoignage client. */
export async function setTestimonialStatus(formData: FormData) {
  const admin = await requireStaff()
  const id = String(formData.get('id') || '')
  const status = String(formData.get('status') || '')
  const view = VIEWS.includes(String(formData.get('vue'))) ? String(formData.get('vue')) : ''
  if (!/^[a-z0-9]{10,40}$/i.test(id) || !['APPROVED', 'REJECTED', 'PENDING'].includes(status)) back(view)
  await prisma.customerTestimonial.update({
    where: { id },
    data: { status, reviewedAt: status === 'PENDING' ? null : new Date(), reviewedBy: status === 'PENDING' ? null : admin.email },
  })
  refreshPublicPages()
  revalidatePath('/admin/temoignages')
  await flash(status === 'APPROVED' ? 'Témoignage publié sur le site' : status === 'REJECTED' ? 'Témoignage non publié' : 'Témoignage remis « à valider »')
  back(view)
}

/** Corrections mineures (orthographe, nom affiché, pays, note) avant ou après publication. */
export async function updateTestimonial(formData: FormData) {
  await requireStaff()
  const id = String(formData.get('id') || '')
  const view = VIEWS.includes(String(formData.get('vue'))) ? String(formData.get('vue')) : ''
  const authorName = String(formData.get('authorName') || '').replace(/\s+/g, ' ').trim()
  const authorCountry = String(formData.get('authorCountry') || '').replace(/\s+/g, ' ').trim()
  const content = String(formData.get('content') || '').trim()
  const rating = Number(formData.get('rating'))
  const valid =
    /^[a-z0-9]{10,40}$/i.test(id) &&
    authorName.length >= TESTIMONIAL_LIMITS.nameMin && authorName.length <= TESTIMONIAL_LIMITS.nameMax &&
    authorCountry.length <= TESTIMONIAL_LIMITS.countryMax &&
    content.length >= TESTIMONIAL_LIMITS.contentMin && content.length <= TESTIMONIAL_LIMITS.contentMax &&
    Number.isInteger(rating) && rating >= 1 && rating <= 5
  if (!valid) {
    await flash('Correction non enregistrée : vérifiez le nom, le texte (30 caractères au moins) et la note', 'warning')
    back(view)
  }
  await prisma.customerTestimonial.update({ where: { id }, data: { authorName, authorCountry: authorCountry || null, content, rating } })
  refreshPublicPages()
  revalidatePath('/admin/temoignages')
  await flash('Correction enregistrée')
  back(view)
}
