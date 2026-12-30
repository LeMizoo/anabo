'use client'

import { useState, useTransition } from 'react'
import { createAdminUser } from '@/app/admin/actions'
import { Loader2, UserPlus, CheckCircle2 } from 'lucide-react'
import { PasswordField } from './PasswordField'
import { adminErrorText } from '@/lib/admin-error'

export function AdminUserForm({ drivers = [] }: { drivers?: { id: string; name: string }[] }) {
  const [isPending, startTransition] = useTransition()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('ADMIN')
  const [driverId, setDriverId] = useState('')
  const [success, setSuccess] = useState<{
    email: string
    password: string
    emailSent: boolean
  } | null>(null)
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSuccess(null)
    setError('')

    startTransition(async () => {
      try {
        const result = await createAdminUser({ name, email, role, driverId: role === 'CHAUFFEUR' ? driverId : null })

        if (result.success && result.tempPassword) {
          setSuccess({ email, password: result.tempPassword, emailSent: result.emailSent })
          setName('')
          setEmail('')
        } else {
          setError('La création a échoué. Vérifiez les informations.')
        }
      } catch (err) {
        setError(
          adminErrorText(err, 'Compte non créé : réessayez dans un instant.')
        )
      }
    })
  }

  if (success) {
    return (
      <div className="bg-green-50 p-4 rounded-lg border border-green-200">
        <div className="flex items-center gap-2 text-green-800 font-bold mb-2">
          <CheckCircle2 className="w-5 h-5" />
          Utilisateur créé !
        </div>

        <p className="text-sm text-green-700 mb-2">
          {success.emailSent ? 'L’utilisateur a reçu un email avec ses identifiants. Voici également une sauvegarde :' : 'L’e-mail n’a pas pu partir : transmettez vous-même ces identifiants à l’utilisateur.'}
        </p>

        <div className="bg-white p-3 rounded border text-sm space-y-3 text-gray-800">
          <p><strong>Email :</strong> {success.email}</p>
          <PasswordField
            id="temporary-password"
            label="Mot de passe temporaire"
            value={success.password}
            readOnly
            autoComplete="off"
          />
        </div>

        <button
          type="button"
          onClick={() => setSuccess(null)}
          className="mt-4 text-sm text-green-700 underline hover:text-green-900"
        >
          Créer un autre utilisateur
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="admin-user-name" className="block text-sm font-medium text-gray-700 mb-1">
          Nom complet
        </label>
        <input
          id="admin-user-name"
          required
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          autoComplete="name"
          maxLength={150}
          disabled={isPending}
          className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:ring-accent focus:border-accent outline-none"
        />
      </div>

      <div>
        <label htmlFor="admin-user-email" className="block text-sm font-medium text-gray-700 mb-1">
          Email
        </label>
        <input
          id="admin-user-email"
          required
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          autoComplete="email"
          maxLength={191}
          disabled={isPending}
          className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:ring-accent focus:border-accent outline-none"
        />
      </div>

      <div>
        <label htmlFor="admin-user-role" className="block text-sm font-medium text-gray-700 mb-1">
          Rôle
        </label>
        <select
          id="admin-user-role"
          value={role}
          onChange={e => setRole(e.target.value)}
          disabled={isPending}
          className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:ring-accent focus:border-accent outline-none"
        >
          <option value="ADMIN">Administrateur (gère les demandes)</option>
          <option value="SUPER_ADMIN">Super Administrateur (accès total)</option>
          <option value="CHAUFFEUR">Chauffeur (voit uniquement ses voyages)</option>
        </select>
      </div>

      {role === 'CHAUFFEUR' && (
        <div>
          <label htmlFor="admin-user-driver" className="block text-sm font-medium text-gray-700 mb-1">
            Fiche chauffeur liée
          </label>
          <select
            id="admin-user-driver"
            value={driverId}
            onChange={e => setDriverId(e.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:ring-accent focus:border-accent outline-none"
          >
            <option value="">— Aucune (à relier plus tard) —</option>
            {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <p className="mt-1 text-xs text-gray-500">Le chauffeur verra les voyages affectés à cette fiche (page Chauffeurs).</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-ink hover:bg-ink-soft text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
      >
        {isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <UserPlus className="w-4 h-4" />
        )}
        Créer l&apos;utilisateur
      </button>
    </form>
  )
}